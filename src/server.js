require('dotenv').config();

const app = require('./app');
const db = require('./db/conexao');
const QRCode = require('qrcode');
const { gerarCopiaECola } = require('./pix');

// QR Code de pagamento (Pix) de um pedido, com o valor gravado em Pedido.valor_total
app.get('/api/pix/:codPedido', async (req, res) => {
  const { PIX_CHAVE, PIX_NOME, PIX_CIDADE } = process.env;
  if (!PIX_CHAVE || !PIX_NOME || !PIX_CIDADE) {
    return res.status(503).json({ erro: 'Pix não configurado' });
  }

  const codPedido = parseInt(req.params.codPedido, 10);
  if (!codPedido) {
    return res.status(400).json({ erro: 'Pedido inválido' });
  }

  try {
    const [linhas] = await db.query(
      'SELECT valor_total FROM Pedido WHERE cod_pedido = ?',
      [codPedido]
    );

    if (linhas.length === 0) {
      return res.status(404).json({ erro: 'Pedido não encontrado' });
    }

    const valor = Number(linhas[0].valor_total);
    if (!(valor > 0)) {
      return res.status(409).json({ erro: 'Pedido sem valor a pagar' });
    }

    const copiaECola = gerarCopiaECola({
      chave: PIX_CHAVE,
      nome: PIX_NOME,
      cidade: PIX_CIDADE,
      valor,
      txid: 'PEDIDO' + codPedido
    });

    const qrcode = await QRCode.toDataURL(copiaECola, {
      width: 300,
      margin: 1,
      errorCorrectionLevel: 'M'
    });

    res.json({ codPedido, valor, copiaECola, qrcode });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao gerar o Pix' });
  }
});

const porta = process.env.PORT || 4000;

// Gera QR Code Pix antes de criar o pedido definitivo no banco
app.post('/api/pix/gerar', async (req, res) => {
  const { PIX_CHAVE, PIX_NOME, PIX_CIDADE } = process.env;
  if (!PIX_CHAVE || !PIX_NOME || !PIX_CIDADE) {
    return res.status(503).json({ erro: 'Pix não configurado' });
  }

  const valor = Number(req.body && req.body.valor);
  if (!(valor > 0)) {
    return res.status(400).json({ erro: 'Valor inválido para Pix' });
  }

  try {
    const txid = 'TEMP' + Date.now().toString().slice(-10);
    const copiaECola = gerarCopiaECola({
      chave: PIX_CHAVE,
      nome: PIX_NOME,
      cidade: PIX_CIDADE,
      valor,
      txid
    });

    const qrcode = await QRCode.toDataURL(copiaECola, {
      width: 300,
      margin: 1,
      errorCorrectionLevel: 'M'
    });

    res.json({ valor, copiaECola, qrcode });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao gerar o Pix' });
  }
});

db.getConnection()
  .then((conexao) => {
    console.log('Banco conectado');
    conexao.release();
  })
  .catch((err) => console.error('Erro ao conectar no banco:', err.message));

app.listen(porta, () => {
  console.log('Servidor rodando em http://localhost:' + porta);
});