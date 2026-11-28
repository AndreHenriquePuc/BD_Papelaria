require('dotenv').config();
const express = require('express');
const path = require('path');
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
    nome_cliente, email_cliente, nome_documento, paginas, tamanho_arquivo_mb,
    copias, tamanho_papel, orientacao, colorida, margem_mm, escala, valor_total
  } = req.body;

  if (!nome_documento || !paginas) {
    return res.status(400).json({ erro: 'Dados incompletos' });
  }

  // Tudo que não tem coluna própria vai em Pedido.descricao (máx. 255 caracteres)
  const dados = {
    cli: String(nome_cliente || '').slice(0, 40),
    em: String(email_cliente || '').slice(0, 50),
    arq: String(nome_documento).slice(0, 50),
    pg: Number(paginas),
    mb: tamanho_arquivo_mb ? Number(tamanho_arquivo_mb) : null,
    pp: String(tamanho_papel || 'A4').slice(0, 10),
    or: String(orientacao || 'Retrato').slice(0, 10),
    mg: margem_mm ?? 10,
    es: escala || 100
  };

  let descricao = JSON.stringify(dados);
  while (descricao.length > 255 && dados.arq.length > 0) {
    dados.arq = dados.arq.slice(0, -5);
    descricao = JSON.stringify(dados);
  }

  const quantidade = copias || 1;
  const conexao = await db.getConnection();

  try {
    await conexao.beginTransaction();

    // As chaves não são automáticas: calcula o próximo número
    const [linhasPedido] = await conexao.query(
      'SELECT COALESCE(MAX(cod_pedido), 0) + 1 AS proximo FROM Pedido FOR UPDATE'
    );
    const codPedido = Number(linhasPedido[0].proximo);

    await conexao.query(
      `INSERT INTO Pedido
         (cod_pedido, data_hora, status_pagamento, valor_total, descricao, fk_Papelaria_CNPJ)
       VALUES (?, NOW(), 'recebido', ?, ?, ?)`,
      [codPedido, valor_total || 0, descricao, process.env.PAPELARIA_CNPJ]
    );

    const [linhasItem] = await conexao.query(
      'SELECT COALESCE(MAX(cod_item), 0) + 1 AS proximo FROM Item_Pedido FOR UPDATE'
    );
    const codItem = Number(linhasItem[0].proximo);

    await conexao.query(
      `INSERT INTO Item_Pedido
         (cod_item, quantidade, preco_unitario, fk_Pedido_cod_pedido, fk_Catalogo_Servico_Id_Servico)
       VALUES (?, ?, ?, ?, ?)`,
      [codItem, quantidade, 0, codPedido, colorida ? SERVICO_COLORIDO : SERVICO_PB]
    );

    await conexao.commit();
    res.status(201).json({ cod_pedido: codPedido });
  } catch (err) {
    await conexao.rollback();
    console.error(err);
    res.status(500).json({ erro: 'Erro ao salvar impressão' });
  } finally {
    conexao.release();
  }
});

// Histórico (somente admin)
app.get('/api/impressoes', verificarAdmin, async (req, res) => {
  try {
    const [linhas] = await db.query(
      `SELECT p.cod_pedido, p.data_hora, p.status_pagamento, p.descricao,
              ip.quantidade, ip.fk_Catalogo_Servico_Id_Servico
       FROM Pedido p
       JOIN Item_Pedido ip ON ip.fk_Pedido_cod_pedido = p.cod_pedido
       WHERE ip.fk_Catalogo_Servico_Id_Servico IN (?, ?)
       ORDER BY p.data_hora DESC`,
      [SERVICO_PB, SERVICO_COLORIDO]
    );

    const impressoes = linhas.map((l) => {
      let d = {};
      try {
        d = JSON.parse(l.descricao);
      } catch (e) {
        d = {};
      }

      return {
        cod_pedido: l.cod_pedido,
        data_hora: l.data_hora,
        status: l.status_pagamento,
        nome_cliente: d.cli || null,
        email_cliente: d.em || null,
        nome_documento: d.arq || '(sem nome)',
        paginas: d.pg || 0,
        tamanho_arquivo_mb: d.mb || null,
        copias: l.quantidade,
        tamanho_papel: d.pp || 'A4',
        orientacao: d.or || 'Retrato',
        colorida: l.fk_Catalogo_Servico_Id_Servico === SERVICO_COLORIDO,
        margem_mm: d.mg ?? 10,
        escala: d.es || 100
      };
    });

    res.json(impressoes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao buscar histórico' });
  }
});

app.listen(process.env.PORT || 3000, () => {
  console.log('Servidor rodando na porta ' + (process.env.PORT || 3000));
});