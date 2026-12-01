require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs/promises');
const db = require('./db/conexao');
const { conferirSenha, criarSessao, verificarAdmin } = require('./seguranca');

const app = express();
app.use(express.json({ limit: '300mb' }));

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

const MAX_ARQUIVOS = 10;

// ---- Detalhes do pedido (e-mail, arquivos, papel...) ----
// Ficam em src/dados/detalhes.json, ligados ao número do pedido
const ARQUIVO_DETALHES = path.join(__dirname, 'dados', 'detalhes.json');
const ARQUIVOS_PEDIDOS = path.join(__dirname, 'dados', 'arquivos');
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

// Serviços (categorias) que a papelaria oferece
app.get('/api/servicos', async (req, res) => {
  try {
    const [linhas] = await db.query(
      `SELECT c.id_categoria, c.nome_categoria, c.descricao
         FROM Categoria_Servico c
        WHERE EXISTS (SELECT 1 FROM Classifica cl
                       WHERE cl.fk_Categoria_Servico_id_categoria = c.id_categoria)
        ORDER BY c.id_categoria`
    );
    res.json(linhas);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao buscar os serviços' });
  }
});

// Registrar impressão (um pedido pode ter vários arquivos)
app.post('/api/impressoes', async (req, res) => {
  const {
    nome_cliente, email_cliente, telefone_cliente, cpf, logradouro, numero,
    bairro, cidade, estado, id_categoria, arquivos, copias,
    tamanho_papel, orientacao, colorida, margem_mm, escala, valor_total
  } = req.body;

  const nome = String(nome_cliente || '').trim().slice(0, 100);
  const telefone = formatarTelefone(telefone_cliente);
  const cpfLimpo = String(cpf || '').replace(/\D/g, '').slice(0, 11);
  const cpfFormatado = cpfLimpo.length === 11
    ? `${cpfLimpo.slice(0, 3)}.${cpfLimpo.slice(3, 6)}.${cpfLimpo.slice(6, 9)}-${cpfLimpo.slice(9)}`
    : '';
  const enderecoLogradouro = String(logradouro || '').trim().slice(0, 100);
  const enderecoNumero = parseInt(numero, 10);
  const enderecoBairro = String(bairro || '').trim().slice(0, 60);
  const enderecoCidade = String(cidade || '').trim().slice(0, 60);
  const enderecoEstado = String(estado || '').trim().toUpperCase().slice(0, 2);
  const idCategoria = parseInt(id_categoria, 10);

  const listaArquivos = (Array.isArray(arquivos) ? arquivos : [])
    .slice(0, MAX_ARQUIVOS)
    .filter((a) => a && a.nome_documento)
    .map((a) => ({
      nome_documento: String(a.nome_documento).slice(0, 255),
      paginas: a.paginas ? Number(a.paginas) : null,
      tamanho_arquivo_mb: a.tamanho_arquivo_mb ? Number(a.tamanho_arquivo_mb) : null,
      conteudo_base64: typeof a.conteudo_base64 === 'string' ? a.conteudo_base64 : ''
    }));

  if (listaArquivos.length === 0 || !nome || !telefone || !idCategoria) {
    return res.status(400).json({ erro: 'Dados incompletos' });
  }

  if (
    cpfLimpo.length !== 11 || !enderecoLogradouro || !enderecoNumero || !enderecoBairro ||
    !enderecoCidade || !/^[A-Z]{2}$/.test(enderecoEstado)
  ) {
    return res.status(400).json({ erro: 'Dados pessoais ou endereço incompletos' });
  }

  // Serviço do catálogo que corresponde à categoria escolhida e à cor
  let servico;
  try {
    const [servicos] = await db.query(
      `SELECT s.Id_Servico, s.nome
         FROM Catalogo_Servico s
         JOIN Classifica cl ON cl.fk_Catalogo_Servico_Id_Servico = s.Id_Servico
        WHERE cl.fk_Categoria_Servico_id_categoria = ?
        ORDER BY s.Id_Servico`,
      [idCategoria]
    );
    const ehColorido = (s) => /color/i.test(s.nome);
    servico = servicos.find((s) => ehColorido(s) === Boolean(colorida)) || servicos[0];
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: 'Erro ao buscar o serviço' });
  }

  if (!servico) {
    return res.status(400).json({ erro: 'Serviço inválido' });
  }

  const quantidade = Math.min(99, Math.max(1, parseInt(copias, 10) || 1));
  const precoUnitario = Boolean(colorida) ? 2.00 : 0.50;

  const totalPaginas = listaArquivos.reduce((total, arquivo) => {
    return total + Math.max(1, Number(arquivo.paginas) || 1);
  }, 0);
  const valorCalculado = Number((totalPaginas * quantidade * precoUnitario).toFixed(2));

  // A descrição do pedido guarda apenas os nomes dos arquivos
  const descricao = listaArquivos.map((a) => a.nome_documento).join(', ').slice(0, 255);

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
      await conexao.query(
        `UPDATE Cliente
            SET CPF = ?, logradouro = ?, numero = ?, bairro = ?, cidade = ?, estado = ?
          WHERE cod_cliente = ?`,
        [cpfFormatado, enderecoLogradouro, enderecoNumero, enderecoBairro, enderecoCidade, enderecoEstado, codCliente]
      );
    } else {
      const [linhasCliente] = await conexao.query(
        'SELECT COALESCE(MAX(cod_cliente), 0) + 1 AS proximo FROM Cliente FOR UPDATE'
      );
      codCliente = Number(linhasCliente[0].proximo);

      await conexao.query(
        `INSERT INTO Cliente
           (cod_cliente, CPF, nome, logradouro, bairro, cidade, numero, estado)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [codCliente, cpfFormatado, nome, enderecoLogradouro, enderecoBairro, enderecoCidade, enderecoNumero, enderecoEstado]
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

    await conexao.query(
      `INSERT INTO Pedido
         (cod_pedido, data_hora, status_pagamento, valor_total, descricao,
          fk_Papelaria_CNPJ, fk_Cliente_cod_cliente)
       VALUES (?, NOW(), 'pendente', ?, ?, ?, ?)`,
      [codPedido, valorCalculado, descricao, process.env.PAPELARIA_CNPJ, codCliente]
    );

    // Uma linha de Item_Pedido para cada arquivo, ligada ao serviço escolhido
    const [linhasItem] = await conexao.query(
      'SELECT COALESCE(MAX(cod_item), 0) + 1 AS proximo FROM Item_Pedido FOR UPDATE'
    );
    let codItem = Number(linhasItem[0].proximo);

    for (let i = 0; i < listaArquivos.length; i++) {
      await conexao.query(
        `INSERT INTO Item_Pedido
           (cod_item, quantidade, preco_unitario, fk_Pedido_cod_pedido, fk_Catalogo_Servico_Id_Servico)
         VALUES (?, ?, ?, ?, ?)`,
        [codItem, quantidade, precoUnitario, codPedido, servico.Id_Servico]
      );
      codItem++;
    }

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
      telefone_cliente: telefone,
      cpf: cpfFormatado,
      logradouro: enderecoLogradouro,
      numero: enderecoNumero,
      bairro: enderecoBairro,
      cidade: enderecoCidade,
      estado: enderecoEstado,
      arquivos: listaArquivos,
      tamanho_papel: String(tamanho_papel || 'A4').slice(0, 20),
      orientacao: String(orientacao || 'Retrato').slice(0, 20),
      margem_mm: margem_mm ?? 10,
      escala: escala || 100
    });
  } catch (err) {
    console.error('Erro ao salvar os detalhes do pedido ' + codPedido + ':', err);
  }

  let nomesArquivos = [];
  try {
    nomesArquivos = await salvarArquivosPedido(codPedido, listaArquivos);
  } catch (err) {
    console.error('Erro ao salvar arquivos do pedido ' + codPedido + ':', err);
  }

  res.status(201).json({ cod_pedido: codPedido });
});

// Salvar os arquivos enviados em disco e oferecer download protegido na área administrativa.
async function salvarArquivosPedido(codPedido, arquivos) {
  const pasta = path.join(ARQUIVOS_PEDIDOS, String(codPedido));
  await fs.mkdir(pasta, { recursive: true });
  const nomesArquivos = [];

  for (let i = 0; i < arquivos.length; i++) {
    const arquivo = arquivos[i];
    const extensao = path.extname(arquivo.nome_documento).slice(0, 10);
    const nomeSeguro = `${i + 1}-${path.basename(arquivo.nome_documento, extensao).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80)}${extensao}`;

    if (arquivo.conteudo_base64) {
      await fs.writeFile(path.join(pasta, nomeSeguro), Buffer.from(arquivo.conteudo_base64, 'base64'));
    }
    nomesArquivos.push(nomeSeguro);
  }

  return nomesArquivos;
}

// Histórico (somente admin): um registro por pedido
app.get('/api/impressoes', verificarAdmin, async (req, res) => {
  try {
    const [linhas] = await db.query(
      `SELECT p.cod_pedido, p.data_hora, p.status_pagamento, p.descricao, p.valor_total,
              (SELECT MAX(ip.quantidade) FROM Item_Pedido ip
                WHERE ip.fk_Pedido_cod_pedido = p.cod_pedido) AS quantidade,
              (SELECT s.nome FROM Item_Pedido ip
                 JOIN Catalogo_Servico s ON s.Id_Servico = ip.fk_Catalogo_Servico_Id_Servico
                WHERE ip.fk_Pedido_cod_pedido = p.cod_pedido
                ORDER BY ip.cod_item LIMIT 1) AS servico_nome,
              (SELECT cs.nome_categoria FROM Item_Pedido ip
                 JOIN Classifica cl ON cl.fk_Catalogo_Servico_Id_Servico = ip.fk_Catalogo_Servico_Id_Servico
                 JOIN Categoria_Servico cs ON cs.id_categoria = cl.fk_Categoria_Servico_id_categoria
                WHERE ip.fk_Pedido_cod_pedido = p.cod_pedido
                ORDER BY ip.cod_item LIMIT 1) AS categoria,
              c.nome AS cliente_nome,
              c.CPF AS cliente_cpf,
              c.logradouro AS cliente_logradouro,
              c.numero AS cliente_numero,
              c.bairro AS cliente_bairro,
              c.cidade AS cliente_cidade,
              c.estado AS cliente_estado,
              (SELECT GROUP_CONCAT(t.Telefone SEPARATOR ', ')
                 FROM Telefone t
                WHERE t.fk_Cliente_cod_cliente = p.fk_Cliente_cod_cliente) AS telefones,
              (SELECT a.nota FROM Avaliacao a
                WHERE a.fk_Pedido_cod_pedido = p.cod_pedido
                ORDER BY a.cod_avaliacao DESC LIMIT 1) AS avaliacao_nota,
              (SELECT a.comentario FROM Avaliacao a
                WHERE a.fk_Pedido_cod_pedido = p.cod_pedido
                ORDER BY a.cod_avaliacao DESC LIMIT 1) AS avaliacao_comentario,
              (SELECT e.cod_entrega FROM Entrega e
                WHERE e.fk_Pedido_cod_pedido = p.cod_pedido
                ORDER BY e.cod_entrega DESC LIMIT 1) AS entrega_codigo,
              (SELECT e.data_hora FROM Entrega e
                WHERE e.fk_Pedido_cod_pedido = p.cod_pedido
                ORDER BY e.cod_entrega DESC LIMIT 1) AS entrega_data,
              (SELECT e.recebido_por FROM Entrega e
                WHERE e.fk_Pedido_cod_pedido = p.cod_pedido
                ORDER BY e.cod_entrega DESC LIMIT 1) AS entrega_recebido_por
         FROM Pedido p
         LEFT JOIN Cliente c ON c.cod_cliente = p.fk_Cliente_cod_cliente
        WHERE EXISTS (SELECT 1 FROM Item_Pedido ip
                        JOIN Classifica cl ON cl.fk_Catalogo_Servico_Id_Servico = ip.fk_Catalogo_Servico_Id_Servico
                       WHERE ip.fk_Pedido_cod_pedido = p.cod_pedido)
        ORDER BY p.data_hora DESC`
    );

    const detalhes = await lerDetalhes().catch((err) => {
      console.error('Erro ao ler os detalhes dos pedidos:', err);
      return {};
    });

    const impressoes = linhas.map((l) => {
      const info = detalhes[l.cod_pedido] || {};

      // Pedidos antigos (um arquivo só) não têm a lista "arquivos"
      const arquivos = Array.isArray(info.arquivos) && info.arquivos.length
        ? info.arquivos
        : [{
            nome_documento: l.descricao,
            paginas: info.paginas,
            tamanho_arquivo_mb: info.tamanho_arquivo_mb
          }];

      return {
        cod_pedido: l.cod_pedido,
        data_hora: l.data_hora,
        status: l.status_pagamento,
        categoria: l.categoria || null,
        nome_cliente: info.nome_cliente || l.cliente_nome || null,
        email_cliente: info.email_cliente || null,
        telefone_cliente: l.telefones || null,
        cpf_cliente: l.cliente_cpf || info.cpf || null,
        logradouro: l.cliente_logradouro || info.logradouro || null,
        numero: l.cliente_numero || info.numero || null,
        bairro: l.cliente_bairro || info.bairro || null,
        cidade: l.cliente_cidade || info.cidade || null,
        estado: l.cliente_estado || info.estado || null,
        arquivos: arquivos.map((a) => ({
          nome_documento: a.nome_documento,
          paginas: a.paginas || null,
          tamanho_arquivo_mb: a.tamanho_arquivo_mb || null
        })),
        copias: l.quantidade,
        tamanho_papel: info.tamanho_papel || 'A4',
        orientacao: info.orientacao || 'Retrato',
        colorida: /color/i.test(l.servico_nome || ''),
        margem_mm: info.margem_mm ?? 10,
        escala: info.escala || 100,
        valor_total: Number(l.valor_total) || 0,
        avaliacao_nota: l.avaliacao_nota == null ? null : Number(l.avaliacao_nota),
        avaliacao_comentario: l.avaliacao_comentario || null,
        entrega: l.entrega_codigo == null ? null : {
          cod_entrega: Number(l.entrega_codigo),
          data_hora: l.entrega_data,
          recebido_por: l.entrega_recebido_por
        }
      };
    });

    res.json(impressoes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao buscar histórico' });
  }
});

// Confirma ou desfaz a confirmação do pagamento
app.patch('/api/impressoes/:codPedido/pagamento', verificarAdmin, async (req, res) => {
  const codPedido = parseInt(req.params.codPedido, 10);
  if (!Number.isInteger(codPedido) || codPedido < 1) {
    return res.status(400).json({ erro: 'Pedido inválido' });
  }

  const confirmado = req.body.confirmado === true;
  try {
    await db.query(
      'UPDATE Pedido SET status_pagamento = ? WHERE cod_pedido = ?',
      [confirmado ? 'recebido' : 'pendente', codPedido]
    );
    res.json({ cod_pedido: codPedido, status: confirmado ? 'recebido' : 'pendente' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao atualizar pagamento' });
  }
});

// Download de um arquivo do pedido pela área administrativa
app.get('/api/impressoes/:codPedido/arquivo/:indice', verificarAdmin, async (req, res) => {
  const codPedido = parseInt(req.params.codPedido, 10);
  const indice = parseInt(req.params.indice, 10);
  if (!Number.isInteger(codPedido) || !Number.isInteger(indice) || indice < 0) {
    return res.status(400).json({ erro: 'Arquivo inválido' });
  }

  try {
    const pasta = path.join(ARQUIVOS_PEDIDOS, String(codPedido));
    const arquivos = await fs.readdir(pasta);
    const arquivo = arquivos.find((nome) => nome.startsWith((indice + 1) + '-'));
    if (!arquivo) return res.status(404).json({ erro: 'Arquivo não encontrado' });

    res.download(path.join(pasta, arquivo));
  } catch (err) {
    if (err.code === 'ENOENT') return res.status(404).json({ erro: 'Arquivo não encontrado' });
    console.error(err);
    res.status(500).json({ erro: 'Erro ao baixar arquivo' });
  }
});

// Avaliação feita pelo cliente depois do pedido
app.post('/api/impressoes/:codPedido/avaliacao', async (req, res) => {
  const codPedido = parseInt(req.params.codPedido, 10);
  const nota = Number(req.body.nota);
  const comentario = String(req.body.comentario || '').trim().slice(0, 255);

  if (!Number.isInteger(codPedido) || codPedido < 1) {
    return res.status(400).json({ erro: 'Pedido inválido' });
  }
  if (!Number.isInteger(nota) || nota < 0 || nota > 10) {
    return res.status(400).json({ erro: 'A nota deve ser um número inteiro entre 0 e 10' });
  }

  try {
    const [pedidos] = await db.query(
      'SELECT cod_pedido FROM Pedido WHERE cod_pedido = ?',
      [codPedido]
    );
    if (pedidos.length === 0) {
      return res.status(404).json({ erro: 'Pedido não encontrado' });
    }

    const [existentes] = await db.query(
      'SELECT cod_avaliacao FROM Avaliacao WHERE fk_Pedido_cod_pedido = ? LIMIT 1',
      [codPedido]
    );

    let codAvaliacao;
    if (existentes.length > 0) {
      codAvaliacao = existentes[0].cod_avaliacao;
      await db.query(
        `UPDATE Avaliacao
            SET nota = ?, comentario = ?
          WHERE fk_Pedido_cod_pedido = ?`,
        [nota, comentario, codPedido]
      );
    } else {
      const [linhasAvaliacao] = await db.query(
        'SELECT COALESCE(MAX(cod_avaliacao), 0) + 1 AS proximo FROM Avaliacao FOR UPDATE'
      );
      codAvaliacao = Number(linhasAvaliacao[0].proximo);
      await db.query(
        `INSERT INTO Avaliacao
           (cod_avaliacao, nota, comentario, fk_Pedido_cod_pedido)
         VALUES (?, ?, ?, ?)`,
        [codAvaliacao, nota, comentario, codPedido]
      );
    }

    res.status(201).json({
      cod_avaliacao: codAvaliacao,
      cod_pedido: codPedido,
      nota,
      comentario
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao salvar avaliação' });
  }
});

// Gera os dados de identificação de uma entrega antes da confirmação
app.get('/api/impressoes/:codPedido/entrega/novo', verificarAdmin, async (req, res) => {
  const codPedido = parseInt(req.params.codPedido, 10);
  if (!Number.isInteger(codPedido) || codPedido < 1) {
    return res.status(400).json({ erro: 'Pedido inválido' });
  }

  try {
    const [pedidos] = await db.query(
      'SELECT cod_pedido FROM Pedido WHERE cod_pedido = ?',
      [codPedido]
    );
    if (pedidos.length === 0) {
      return res.status(404).json({ erro: 'Pedido não encontrado' });
    }

    const [existentes] = await db.query(
      'SELECT cod_entrega FROM Entrega WHERE fk_Pedido_cod_pedido = ? LIMIT 1',
      [codPedido]
    );
    if (existentes.length) {
      return res.status(409).json({
        erro: 'Este pedido já possui uma entrega validada',
        entrega: existentes[0]
      });
    }

    const [linhas] = await db.query(
      'SELECT COALESCE(MAX(cod_entrega), 0) + 1 AS proximo FROM Entrega'
    );

    res.json({
      cod_entrega: Number(linhas[0].proximo),
      data_hora: new Date().toISOString(),
      cod_pedido: codPedido
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao gerar os dados da entrega' });
  }
});

// Valida a entrega e registra os dados na tabela Entrega
app.post('/api/impressoes/:codPedido/entrega', verificarAdmin, async (req, res) => {
  const codPedido = parseInt(req.params.codPedido, 10);
  const recebidoPor = String(req.body.recebido_por || '').trim().slice(0, 100);

  if (!Number.isInteger(codPedido) || codPedido < 1) {
    return res.status(400).json({ erro: 'Pedido inválido' });
  }
  if (!recebidoPor) {
    return res.status(400).json({ erro: 'Informe o nome da pessoa que recebeu a entrega' });
  }

  const conexao = await db.getConnection();
  try {
    await conexao.beginTransaction();

    const [pedidos] = await conexao.query(
      'SELECT cod_pedido FROM Pedido WHERE cod_pedido = ?',
      [codPedido]
    );
    if (pedidos.length === 0) {
      await conexao.rollback();
      return res.status(404).json({ erro: 'Pedido não encontrado' });
    }

    const [existentes] = await conexao.query(
      'SELECT cod_entrega FROM Entrega WHERE fk_Pedido_cod_pedido = ? LIMIT 1',
      [codPedido]
    );
    if (existentes.length) {
      await conexao.rollback();
      return res.status(409).json({ erro: 'Este pedido já possui uma entrega validada' });
    }

    const [linhas] = await conexao.query(
      'SELECT COALESCE(MAX(cod_entrega), 0) + 1 AS proximo FROM Entrega FOR UPDATE'
    );
    const codEntrega = Number(linhas[0].proximo);

    await conexao.query(
      `INSERT INTO Entrega
         (cod_entrega, data_hora, recebido_por, fk_Pedido_cod_pedido)
       VALUES (?, NOW(), ?, ?)`,
      [codEntrega, recebidoPor, codPedido]
    );

    const [entrega] = await conexao.query(
      `SELECT cod_entrega, data_hora, recebido_por, fk_Pedido_cod_pedido
         FROM Entrega WHERE cod_entrega = ?`,
      [codEntrega]
    );

    await conexao.commit();
    res.status(201).json(entrega[0]);
  } catch (err) {
    await conexao.rollback();
    console.error(err);
    res.status(500).json({ erro: 'Erro ao validar entrega' });
  } finally {
    conexao.release();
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