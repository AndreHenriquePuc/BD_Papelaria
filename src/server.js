require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs/promises');
const db = require('./db/conexao');
const { conferirSenha, criarSessao, verificarAdmin } = require('./seguranca');

const app = express();
app.use(express.json());

// Atenção: o nome da pasta Admin tem DOIS espaços antes do hífen
const paginas = [
  'Admin  - Papelaria',
  'Histórico - Papelaria',
  'Home - Papelaria',
  'Impressão - Papelaria'
];

paginas.forEach((pasta) => {
  app.use('/' + encodeURIComponent(pasta), express.static(path.join(__dirname, pasta)));
});

app.get('/', (req, res) => {
  res.redirect('/' + encodeURIComponent('Home - Papelaria') + '/home.html');
});

// Serviços do Catalogo_Servico usados nas impressões
const SERVICO_PB = 1;
const SERVICO_COLORIDO = 2;

// ---- Detalhes do pedido (e-mail, páginas, papel...) ----
// Ficam em src/dados/detalhes.json, ligados ao número do pedido
const ARQUIVO_DETALHES = path.join(__dirname, 'dados', 'detalhes.json');
let fila = Promise.resolve();

async function lerDetalhes() {
  try {
    return JSON.parse(await fs.readFile(ARQUIVO_DETALHES, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return {};
    throw err;
  }
}

// Grava um pedido por vez, para duas gravações não se atropelarem
function salvarDetalhes(codPedido, detalhes) {
  const tarefa = fila.catch(() => {}).then(async () => {
    const todos = await lerDetalhes();
    todos[codPedido] = detalhes;
    await fs.mkdir(path.dirname(ARQUIVO_DETALHES), { recursive: true });
    await fs.writeFile(ARQUIVO_DETALHES, JSON.stringify(todos, null, 2));
  });
  fila = tarefa;
  return tarefa;
}

// Telefone com DDD (10 ou 11 dígitos) no formato (31) 99999-9999
function formatarTelefone(valor) {
  const d = String(valor || '').replace(/\D/g, '');
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return null;
}

// Login do admin (usuário e hash da senha vêm do .env)
app.post('/api/login', (req, res) => {
  const { usuario, senha } = req.body;

  const usuarioOk = usuario === process.env.ADMIN_USUARIO;
  const senhaOk = usuarioOk && conferirSenha(senha || '', process.env.ADMIN_SENHA_HASH);

  if (!senhaOk) {
    return res.status(401).json({ erro: 'Usuário ou senha inválidos' });
  }

  res.json({ token: criarSessao({ Id_Funcionario: null, usuario }) });
});

// Registrar impressão
app.post('/api/impressoes', async (req, res) => {
  const {
    nome_cliente, email_cliente, telefone_cliente, nome_documento, paginas,
    tamanho_arquivo_mb, copias, tamanho_papel, orientacao, colorida,
    margem_mm, escala, valor_total
  } = req.body;

  const nome = String(nome_cliente || '').trim().slice(0, 100);
  const telefone = formatarTelefone(telefone_cliente);

  if (!nome_documento || !paginas || !nome || !telefone) {
    return res.status(400).json({ erro: 'Dados incompletos' });
  }

  const conexao = await db.getConnection();
  let codPedido;

  try {
    await conexao.beginTransaction();

    // Cliente: reaproveita quem já tem o mesmo nome e telefone; senão cadastra
    const [existentes] = await conexao.query(
      `SELECT c.cod_cliente
         FROM Cliente c
         JOIN Telefone t ON t.fk_Cliente_cod_cliente = c.cod_cliente
        WHERE t.Telefone = ? AND c.nome = ?
        LIMIT 1`,
      [telefone, nome]
    );

    let codCliente;
    if (existentes.length > 0) {
      codCliente = existentes[0].cod_cliente;
    } else {
      const [linhasCliente] = await conexao.query(
        'SELECT COALESCE(MAX(cod_cliente), 0) + 1 AS proximo FROM Cliente FOR UPDATE'
      );
      codCliente = Number(linhasCliente[0].proximo);

      await conexao.query(
        'INSERT INTO Cliente (cod_cliente, nome) VALUES (?, ?)',
        [codCliente, nome]
      );
      await conexao.query(
        'INSERT INTO Telefone (Telefone, fk_Cliente_cod_cliente) VALUES (?, ?)',
        [telefone, codCliente]
      );
    }

    // As chaves não são automáticas: calcula o próximo número
    const [linhasPedido] = await conexao.query(
      'SELECT COALESCE(MAX(cod_pedido), 0) + 1 AS proximo FROM Pedido FOR UPDATE'
    );
    codPedido = Number(linhasPedido[0].proximo);

    // A descrição do pedido guarda apenas o nome do arquivo (.pdf, .png...)
    await conexao.query(
      `INSERT INTO Pedido
         (cod_pedido, data_hora, status_pagamento, valor_total, descricao,
          fk_Papelaria_CNPJ, fk_Cliente_cod_cliente)
       VALUES (?, NOW(), 'recebido', ?, ?, ?, ?)`,
      [
        codPedido,
        valor_total || 0,
        String(nome_documento).slice(0, 255),
        process.env.PAPELARIA_CNPJ,
        codCliente
      ]
    );

    const [linhasItem] = await conexao.query(
      'SELECT COALESCE(MAX(cod_item), 0) + 1 AS proximo FROM Item_Pedido FOR UPDATE'
    );
    const codItem = Number(linhasItem[0].proximo);

    await conexao.query(
      `INSERT INTO Item_Pedido
         (cod_item, quantidade, preco_unitario, fk_Pedido_cod_pedido, fk_Catalogo_Servico_Id_Servico)
       VALUES (?, ?, ?, ?, ?)`,
      [codItem, copias || 1, 0, codPedido, colorida ? SERVICO_COLORIDO : SERVICO_PB]
    );

    await conexao.commit();
  } catch (err) {
    await conexao.rollback();
    console.error(err);
    return res.status(500).json({ erro: 'Erro ao salvar impressão' });
  } finally {
    conexao.release();
  }

  // Só depois de o pedido estar no banco, guarda os demais detalhes
  try {
    await salvarDetalhes(codPedido, {
      nome_cliente: nome,
      email_cliente: String(email_cliente || '').slice(0, 100),
      paginas: Number(paginas),
      tamanho_arquivo_mb: tamanho_arquivo_mb ? Number(tamanho_arquivo_mb) : null,
      tamanho_papel: String(tamanho_papel || 'A4').slice(0, 20),
      orientacao: String(orientacao || 'Retrato').slice(0, 20),
      margem_mm: margem_mm ?? 10,
      escala: escala || 100
    });
  } catch (err) {
    console.error('Erro ao salvar os detalhes do pedido ' + codPedido + ':', err);
  }

  res.status(201).json({ cod_pedido: codPedido });
});

// Histórico (somente admin)
app.get('/api/impressoes', verificarAdmin, async (req, res) => {
  try {
    const [linhas] = await db.query(
      `SELECT p.cod_pedido, p.data_hora, p.status_pagamento, p.descricao,
              ip.quantidade, ip.fk_Catalogo_Servico_Id_Servico,
              c.nome AS cliente_nome,
              (SELECT GROUP_CONCAT(t.Telefone SEPARATOR ', ')
                 FROM Telefone t
                WHERE t.fk_Cliente_cod_cliente = p.fk_Cliente_cod_cliente) AS telefones
       FROM Pedido p
       JOIN Item_Pedido ip ON ip.fk_Pedido_cod_pedido = p.cod_pedido
       LEFT JOIN Cliente c ON c.cod_cliente = p.fk_Cliente_cod_cliente
       WHERE ip.fk_Catalogo_Servico_Id_Servico IN (?, ?)
       ORDER BY p.data_hora DESC`,
      [SERVICO_PB, SERVICO_COLORIDO]
    );

    const detalhes = await lerDetalhes().catch((err) => {
      console.error('Erro ao ler os detalhes dos pedidos:', err);
      return {};
    });

    const impressoes = linhas.map((l) => {
      const info = detalhes[l.cod_pedido] || {};

      return {
        cod_pedido: l.cod_pedido,
        data_hora: l.data_hora,
        status: l.status_pagamento,
        nome_cliente: info.nome_cliente || l.cliente_nome || null,
        email_cliente: info.email_cliente || null,
        telefone_cliente: l.telefones || null,
        nome_documento: l.descricao,
        paginas: info.paginas || 0,
        tamanho_arquivo_mb: info.tamanho_arquivo_mb || null,
        copias: l.quantidade,
        tamanho_papel: info.tamanho_papel || 'A4',
        orientacao: info.orientacao || 'Retrato',
        colorida: l.fk_Catalogo_Servico_Id_Servico === SERVICO_COLORIDO,
        margem_mm: info.margem_mm ?? 10,
        escala: info.escala || 100
      };
    });

    res.json(impressoes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao buscar histórico' });
  }
});

const porta = process.env.PORT || 3000;

db.getConnection()
  .then((c) => {
    console.log('Banco conectado');
    c.release();
  })
  .catch((err) => console.error('Erro ao conectar no banco:', err.message));

app.listen(porta, () => {
  console.log('Servidor rodando em http://localhost:' + porta);
});