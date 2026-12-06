const db = require('../db/conexao');
const { lerDetalhes, salvarDetalhes } = require('../services/detalhesService');
const { salvarArquivosPedido, encontrarArquivo } = require('../services/arquivosService');
const { enviarEmailConfirmacaoPedido, enviarEmailPedidoPronto } = require('../services/emailService');
const { formatarTelefone } = require('../utils/formatadores');


const MAX_ARQUIVOS = 10;

exports.criar = async (req, res) => {
  const b = req.body;
  const nome = String(b.nome_cliente || '').trim().slice(0, 100);
  const emailCliente = String(b.email_cliente || '').trim().slice(0, 100);
  const pagamento = b.pagamento === 'online' ? 'online' : 'entrega';
  const telefone = formatarTelefone(b.telefone_cliente);
  const cpfLimpo = String(b.cpf || '').replace(/\D/g, '').slice(0, 11);
  const cpfFormatado = cpfLimpo.length === 11 ? `${cpfLimpo.slice(0, 3)}.${cpfLimpo.slice(3, 6)}.${cpfLimpo.slice(6, 9)}-${cpfLimpo.slice(9)}` : '';
  const logradouro = String(b.logradouro || '').trim().slice(0, 100);
  const numero = parseInt(b.numero, 10);
  const bairro = String(b.bairro || '').trim().slice(0, 60);
  const cidade = String(b.cidade || '').trim().slice(0, 60);
  const estado = String(b.estado || '').trim().toUpperCase().slice(0, 2);
  const idCategoria = parseInt(b.id_categoria, 10);
  const listaArquivos = (Array.isArray(b.arquivos) ? b.arquivos : []).slice(0, MAX_ARQUIVOS).filter((a) => a && a.nome_documento).map((a) => ({
    nome_documento: String(a.nome_documento).slice(0, 255),
    paginas: a.paginas ? Number(a.paginas) : null,
    tamanho_arquivo_mb: a.tamanho_arquivo_mb ? Number(a.tamanho_arquivo_mb) : null,
    conteudo_base64: typeof a.conteudo_base64 === 'string' ? a.conteudo_base64 : ''
  }));

  if (!listaArquivos.length || !nome || !telefone || !idCategoria) return res.status(400).json({ erro: 'Dados incompletos' });
  if (cpfLimpo.length !== 11 || !logradouro || !numero || !bairro || !cidade || !/^[A-Z]{2}$/.test(estado)) return res.status(400).json({ erro: 'Dados pessoais ou endereço incompletos' });

  let servico;
  try {
    const [servicos] = await db.query(`SELECT s.Id_Servico, s.nome FROM Catalogo_Servico s JOIN Classifica cl ON cl.fk_Catalogo_Servico_Id_Servico = s.Id_Servico WHERE cl.fk_Categoria_Servico_id_categoria = ? ORDER BY s.Id_Servico`, [idCategoria]);
    servico = servicos.find((s) => /color/i.test(s.nome) === Boolean(b.colorida)) || servicos[0];
  } catch (err) { console.error(err); return res.status(500).json({ erro: 'Erro ao buscar o serviço' }); }
  if (!servico) return res.status(400).json({ erro: 'Serviço inválido' });

  const quantidade = Math.min(99, Math.max(1, parseInt(b.copias, 10) || 1));
  const precoUnitario = Boolean(b.colorida) ? 2 : 0.5;
  const totalPaginas = listaArquivos.reduce((total, a) => total + Math.max(1, Number(a.paginas) || 1), 0);
  const valorCalculado = Number((totalPaginas * quantidade * precoUnitario).toFixed(2));
  const descricao = listaArquivos.map((a) => a.nome_documento).join(', ').slice(0, 255);

  const conexao = await db.getConnection();
  let codPedido;
  try {
    await conexao.beginTransaction();
    const [existentes] = await conexao.query(`SELECT c.cod_cliente FROM Cliente c JOIN Telefone t ON t.fk_Cliente_cod_cliente = c.cod_cliente WHERE t.Telefone = ? AND c.nome = ? LIMIT 1`, [telefone, nome]);
    let codCliente;
    if (existentes.length) {
      codCliente = existentes[0].cod_cliente;
      await conexao.query(`UPDATE Cliente SET CPF = ?, logradouro = ?, numero = ?, bairro = ?, cidade = ?, estado = ? WHERE cod_cliente = ?`, [cpfFormatado, logradouro, numero, bairro, cidade, estado, codCliente]);
    } else {
      const [linhasCliente] = await conexao.query('SELECT COALESCE(MAX(cod_cliente), 0) + 1 AS proximo FROM Cliente FOR UPDATE');
      codCliente = Number(linhasCliente[0].proximo);
      await conexao.query(`INSERT INTO Cliente (cod_cliente, CPF, nome, logradouro, bairro, cidade, numero, estado) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [codCliente, cpfFormatado, nome, logradouro, bairro, cidade, numero, estado]);
      await conexao.query('INSERT INTO Telefone (Telefone, fk_Cliente_cod_cliente) VALUES (?, ?)', [telefone, codCliente]);
    }

    const statusPagamento = pagamento === 'online' ? 'recebido' : 'pendente';

    const [linhasPedido] = await conexao.query('SELECT COALESCE(MAX(cod_pedido), 0) + 1 AS proximo FROM Pedido FOR UPDATE');
    codPedido = Number(linhasPedido[0].proximo);
    await conexao.query(
      `INSERT INTO Pedido (cod_pedido, data_hora, status_pagamento, valor_total, descricao, fk_Papelaria_CNPJ, fk_Cliente_cod_cliente) VALUES (?, NOW(), ?, ?, ?, ?, ?)`,
      [codPedido, statusPagamento, valorCalculado, descricao, process.env.PAPELARIA_CNPJ, codCliente]
    );

    const [linhasItem] = await conexao.query('SELECT COALESCE(MAX(cod_item), 0) + 1 AS proximo FROM Item_Pedido FOR UPDATE');
    let codItem = Number(linhasItem[0].proximo);
    for (let i = 0; i < listaArquivos.length; i++) {
      await conexao.query(`INSERT INTO Item_Pedido (cod_item, quantidade, preco_unitario, fk_Pedido_cod_pedido, fk_Catalogo_Servico_Id_Servico) VALUES (?, ?, ?, ?, ?)`, [codItem++, quantidade, precoUnitario, codPedido, servico.Id_Servico]);
    }
    await conexao.commit();
  } catch (err) { await conexao.rollback(); console.error(err); return res.status(500).json({ erro: 'Erro ao salvar impressão' }); }
  finally { conexao.release(); }

  await salvarDetalhes(codPedido, { nome_cliente: nome, email_cliente: emailCliente, telefone_cliente: telefone, cpf: cpfFormatado, logradouro, numero, bairro, cidade, estado, arquivos: listaArquivos, tamanho_papel: String(b.tamanho_papel || 'A4').slice(0, 20), orientacao: String(b.orientacao || 'Retrato').slice(0, 20), margem_mm: b.margem_mm ?? 10, escala: b.escala || 100 }).catch((err) => console.error(err));
  await salvarArquivosPedido(codPedido, listaArquivos).catch((err) => console.error('Erro ao salvar arquivos:', err));

  if (emailCliente) {
    try {
      await enviarEmailConfirmacaoPedido({
        para: emailCliente,
        nomeCliente: nome,
        codPedido,
        valorTotal: valorCalculado,
        pagamento,
        qtdArquivos: listaArquivos.length,
        copias: quantidade,
      });
    } catch (errEmail) {
      console.error('Pedido salvo, mas falha ao enviar e-mail:', errEmail.message);
    }
  }

  res.status(201).json({ cod_pedido: codPedido });
};

exports.listar = async (req, res) => {
  try {
    const [linhas] = await db.query(`SELECT p.cod_pedido, p.data_hora, p.status_pagamento, p.descricao, p.valor_total,
      (SELECT MAX(ip.quantidade) FROM Item_Pedido ip WHERE ip.fk_Pedido_cod_pedido=p.cod_pedido) quantidade,
      (SELECT s.nome FROM Item_Pedido ip JOIN Catalogo_Servico s ON s.Id_Servico=ip.fk_Catalogo_Servico_Id_Servico WHERE ip.fk_Pedido_cod_pedido=p.cod_pedido ORDER BY ip.cod_item LIMIT 1) servico_nome,
      (SELECT cs.nome_categoria FROM Item_Pedido ip JOIN Classifica cl ON cl.fk_Catalogo_Servico_Id_Servico=ip.fk_Catalogo_Servico_Id_Servico JOIN Categoria_Servico cs ON cs.id_categoria=cl.fk_Categoria_Servico_id_categoria WHERE ip.fk_Pedido_cod_pedido=p.cod_pedido ORDER BY ip.cod_item LIMIT 1) categoria,
      c.nome cliente_nome,c.CPF cliente_cpf,c.logradouro cliente_logradouro,c.numero cliente_numero,c.bairro cliente_bairro,c.cidade cliente_cidade,c.estado cliente_estado,
      (SELECT GROUP_CONCAT(t.Telefone SEPARATOR ', ') FROM Telefone t WHERE t.fk_Cliente_cod_cliente=p.fk_Cliente_cod_cliente) telefones,
      (SELECT a.nota FROM Avaliacao a WHERE a.fk_Pedido_cod_pedido=p.cod_pedido ORDER BY a.cod_avaliacao DESC LIMIT 1) avaliacao_nota,
      (SELECT a.comentario FROM Avaliacao a WHERE a.fk_Pedido_cod_pedido=p.cod_pedido ORDER BY a.cod_avaliacao DESC LIMIT 1) avaliacao_comentario,
      (SELECT e.cod_entrega FROM Entrega e WHERE e.fk_Pedido_cod_pedido=p.cod_pedido ORDER BY e.cod_entrega DESC LIMIT 1) entrega_codigo,
      (SELECT e.data_hora FROM Entrega e WHERE e.fk_Pedido_cod_pedido=p.cod_pedido ORDER BY e.cod_entrega DESC LIMIT 1) entrega_data,
      (SELECT e.recebido_por FROM Entrega e WHERE e.fk_Pedido_cod_pedido=p.cod_pedido ORDER BY e.cod_entrega DESC LIMIT 1) entrega_recebido_por
      FROM Pedido p LEFT JOIN Cliente c ON c.cod_cliente=p.fk_Cliente_cod_cliente
      WHERE EXISTS (SELECT 1 FROM Item_Pedido ip JOIN Classifica cl ON cl.fk_Catalogo_Servico_Id_Servico=ip.fk_Catalogo_Servico_Id_Servico WHERE ip.fk_Pedido_cod_pedido=p.cod_pedido)
      ORDER BY p.data_hora DESC`);
    const detalhes = await lerDetalhes().catch(() => ({}));
    res.json(linhas.map((l) => {
      const info = detalhes[l.cod_pedido] || {};
      const arquivos = Array.isArray(info.arquivos) && info.arquivos.length ? info.arquivos : [{ nome_documento:l.descricao,paginas:info.paginas,tamanho_arquivo_mb:info.tamanho_arquivo_mb }];
      return { cod_pedido:l.cod_pedido,data_hora:l.data_hora,status:l.status_pagamento,categoria:l.categoria||null,nome_cliente:info.nome_cliente||l.cliente_nome||null,email_cliente:info.email_cliente||null,telefone_cliente:l.telefones||null,cpf_cliente:l.cliente_cpf||info.cpf||null,logradouro:l.cliente_logradouro||info.logradouro||null,numero:l.cliente_numero||info.numero||null,bairro:l.cliente_bairro||info.bairro||null,cidade:l.cliente_cidade||info.cidade||null,estado:l.cliente_estado||info.estado||null,arquivos:arquivos.map((a)=>({nome_documento:a.nome_documento,paginas:a.paginas||null,tamanho_arquivo_mb:a.tamanho_arquivo_mb||null})),copias:l.quantidade,tamanho_papel:info.tamanho_papel||'A4',orientacao:info.orientacao||'Retrato',colorida:/color/i.test(l.servico_nome||''),margem_mm:info.margem_mm??10,escala:info.escala||100,valor_total:Number(l.valor_total)||0,avaliacao_nota:l.avaliacao_nota==null?null:Number(l.avaliacao_nota),avaliacao_comentario:l.avaliacao_comentario||null,notificacao_conclusao_enviada:info.notificacao_conclusao_enviada===true,notificacao_conclusao_data:info.notificacao_conclusao_data||null,entrega:l.entrega_codigo==null?null:{cod_entrega:Number(l.entrega_codigo),data_hora:l.entrega_data,recebido_por:l.entrega_recebido_por} };
    }));
  } catch (err) { console.error(err); res.status(500).json({ erro:'Erro ao buscar histórico' }); }
};

exports.atualizarPagamento = async (req,res) => { const codPedido=parseInt(req.params.codPedido,10); if(!Number.isInteger(codPedido)||codPedido<1)return res.status(400).json({erro:'Pedido inválido'}); try{const confirmado=req.body.confirmado===true;await db.query('UPDATE Pedido SET status_pagamento=? WHERE cod_pedido=?',[confirmado?'recebido':'pendente',codPedido]);res.json({cod_pedido:codPedido,status:confirmado?'recebido':'pendente'});}catch(err){console.error(err);res.status(500).json({erro:'Erro ao atualizar pagamento'});} };
exports.baixarArquivo = async (req,res) => { const codPedido=parseInt(req.params.codPedido,10),indice=parseInt(req.params.indice,10); if(!Number.isInteger(codPedido)||!Number.isInteger(indice)||indice<0)return res.status(400).json({erro:'Arquivo inválido'}); try{const arquivo=await encontrarArquivo(codPedido,indice);if(!arquivo)return res.status(404).json({erro:'Arquivo não encontrado'});res.download(arquivo);}catch(err){if(err.code==='ENOENT')return res.status(404).json({erro:'Arquivo não encontrado'});console.error(err);res.status(500).json({erro:'Erro ao baixar arquivo'});} };
exports.avaliar = async (req,res) => { const codPedido=parseInt(req.params.codPedido,10),nota=Number(req.body.nota),comentario=String(req.body.comentario||'').trim().slice(0,255); if(!Number.isInteger(codPedido)||codPedido<1)return res.status(400).json({erro:'Pedido inválido'});if(!Number.isInteger(nota)||nota<0||nota>10)return res.status(400).json({erro:'A nota deve ser um número inteiro entre 0 e 10'});try{const [pedidos]=await db.query('SELECT cod_pedido FROM Pedido WHERE cod_pedido=?',[codPedido]);if(!pedidos.length)return res.status(404).json({erro:'Pedido não encontrado'});const [existentes]=await db.query('SELECT cod_avaliacao FROM Avaliacao WHERE fk_Pedido_cod_pedido=? LIMIT 1',[codPedido]);let codAvaliacao;if(existentes.length){codAvaliacao=existentes[0].cod_avaliacao;await db.query('UPDATE Avaliacao SET nota=?,comentario=? WHERE fk_Pedido_cod_pedido=?',[nota,comentario,codPedido]);}else{const [linhas]=await db.query('SELECT COALESCE(MAX(cod_avaliacao),0)+1 AS proximo FROM Avaliacao FOR UPDATE');codAvaliacao=Number(linhas[0].proximo);await db.query('INSERT INTO Avaliacao (cod_avaliacao,nota,comentario,fk_Pedido_cod_pedido) VALUES (?,?,?,?)',[codAvaliacao,nota,comentario,codPedido]);}res.status(201).json({cod_avaliacao:codAvaliacao,cod_pedido:codPedido,nota,comentario});}catch(err){console.error(err);res.status(500).json({erro:'Erro ao salvar avaliação'});} };
exports.iniciarEntrega = async (req,res) => { const codPedido=parseInt(req.params.codPedido,10);if(!Number.isInteger(codPedido)||codPedido<1)return res.status(400).json({erro:'Pedido inválido'});try{const [pedidos]=await db.query('SELECT cod_pedido FROM Pedido WHERE cod_pedido=?',[codPedido]);if(!pedidos.length)return res.status(404).json({erro:'Pedido não encontrado'});const [existentes]=await db.query('SELECT cod_entrega FROM Entrega WHERE fk_Pedido_cod_pedido=? LIMIT 1',[codPedido]);if(existentes.length)return res.status(409).json({erro:'Este pedido já possui uma entrega validada',entrega:existentes[0]});const [linhas]=await db.query('SELECT COALESCE(MAX(cod_entrega),0)+1 AS proximo FROM Entrega');res.json({cod_entrega:Number(linhas[0].proximo),data_hora:new Date().toISOString(),cod_pedido:codPedido});}catch(err){console.error(err);res.status(500).json({erro:'Erro ao gerar os dados da entrega'});} };
exports.validarEntrega = async (req,res) => { const codPedido=parseInt(req.params.codPedido,10),recebidoPor=String(req.body.recebido_por||'').trim().slice(0,100);if(!Number.isInteger(codPedido)||codPedido<1)return res.status(400).json({erro:'Pedido inválido'});if(!recebidoPor)return res.status(400).json({erro:'Informe o nome da pessoa que recebeu a entrega'});const conexao=await db.getConnection();try{await conexao.beginTransaction();const [pedidos]=await conexao.query('SELECT cod_pedido FROM Pedido WHERE cod_pedido=?',[codPedido]);if(!pedidos.length){await conexao.rollback();return res.status(404).json({erro:'Pedido não encontrado'});}const [existentes]=await conexao.query('SELECT cod_entrega FROM Entrega WHERE fk_Pedido_cod_pedido=? LIMIT 1',[codPedido]);if(existentes.length){await conexao.rollback();return res.status(409).json({erro:'Este pedido já possui uma entrega validada'});}const [linhas]=await conexao.query('SELECT COALESCE(MAX(cod_entrega),0)+1 AS proximo FROM Entrega FOR UPDATE');const codEntrega=Number(linhas[0].proximo);await conexao.query('INSERT INTO Entrega (cod_entrega,data_hora,recebido_por,fk_Pedido_cod_pedido) VALUES (?,NOW(),?,?)',[codEntrega,recebidoPor,codPedido]);const [entrega]=await conexao.query('SELECT cod_entrega,data_hora,recebido_por,fk_Pedido_cod_pedido FROM Entrega WHERE cod_entrega=?',[codEntrega]);await conexao.commit();res.status(201).json(entrega[0]);}catch(err){await conexao.rollback();console.error(err);res.status(500).json({erro:'Erro ao validar entrega'});}finally{conexao.release();} };
exports.avisarPedidoPronto = async (req, res) => {
  const codPedido = parseInt(req.params.codPedido, 10);
  if (!Number.isInteger(codPedido) || codPedido < 1) {
    return res.status(400).json({ erro: 'Pedido inválido' });
  }

  try {
    const [pedidos] = await db.query(`
      SELECT p.cod_pedido, c.nome AS nome_cliente
      FROM Pedido p
      LEFT JOIN Cliente c ON c.cod_cliente = p.fk_Cliente_cod_cliente
      WHERE p.cod_pedido = ?
      LIMIT 1
    `, [codPedido]);

    if (!pedidos.length) {
      return res.status(404).json({ erro: 'Pedido não encontrado' });
    }

    const detalhes = await lerDetalhes().catch(() => ({}));
    const info = detalhes[codPedido] || {};

    if (info.notificacao_conclusao_enviada === true) {
      return res.status(409).json({ erro: 'A notificação de conclusão já foi enviada para este pedido' });
    }

    const emailCliente = String(info.email_cliente || '').trim();

    if (!emailCliente) {
      return res.status(400).json({ erro: 'Este pedido não possui um e-mail cadastrado' });
    }

    await enviarEmailPedidoPronto({
      para: emailCliente,
      nomeCliente: info.nome_cliente || pedidos[0].nome_cliente || 'cliente',
      codPedido,
    });

    await salvarDetalhes(codPedido, {
      ...info,
      notificacao_conclusao_enviada: true,
      notificacao_conclusao_data: new Date().toISOString(),
    });

    res.json({ enviado: true, cod_pedido: codPedido, email_cliente: emailCliente });
  } catch (err) {
    console.error('Erro ao enviar e-mail de pedido pronto:', err);
    res.status(500).json({ erro: err.message || 'Erro ao enviar o e-mail' });
  }
};