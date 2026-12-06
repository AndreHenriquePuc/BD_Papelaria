const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

async function enviarEmailConfirmacaoPedido({
  para,
  nomeCliente,
  codPedido,
  valorTotal,
  pagamento,
  qtdArquivos,
  copias,
}) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn('E-mail não configurado no .env; pulando envio.');
    return;
  }

  const formaPagamento =
    pagamento === 'online' ? 'Pix (confirmado)' : 'Pagamento na entrega';

  const valorFormatado = Number(valorTotal).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

  await transporter.sendMail({
    from: `"Papelaria" <${process.env.EMAIL_USER}>`,
    to: para,
    subject: `Pedido #${codPedido} recebido com sucesso!`,
    html: `
      <div style="font-family: Arial, sans-serif; color: #1a1a1a; max-width: 520px; margin: 0 auto; padding: 20px; border: 1px solid #ebe8df; border-radius: 8px;">
        <h2 style="color: #1f8a73; margin-top: 0;">Pedido enviado!</h2>
        <p>Olá, <strong>${nomeCliente}</strong>!</p>
        <p>Recebemos o seu pedido de impressão <strong>#${codPedido}</strong> e ele já foi encaminhado para a papelaria.</p>
        <ul style="background: #f7f5ee; padding: 14px 18px; border-radius: 6px; list-style: none;">
          <li><strong>Número do pedido:</strong> #${codPedido}</li>
          <li><strong>Arquivos:</strong> ${qtdArquivos}</li>
          <li><strong>Cópias por arquivo:</strong> ${copias}</li>
          <li><strong>Forma de pagamento:</strong> ${formaPagamento}</li>
          <li><strong>Valor total:</strong> ${valorFormatado}</li>
        </ul>
        <p style="font-size: 13px; color: #77736a;">Guarde o número do pedido para acompanhar a sua impressão.</p>
      </div>
    `,
  });
}

async function enviarEmailPedidoPronto({ para, nomeCliente, codPedido }) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    throw new Error('O envio de e-mail não está configurado no servidor');
  }

  await transporter.sendMail({
    from: `"Papelaria" <${process.env.EMAIL_USER}>`,
    to: para,
    subject: `Seu pedido #${codPedido} foi concluído!`,
    html: `
      <div style="font-family: Arial, sans-serif; color: #1a1a1a; max-width: 520px; margin: 0 auto; padding: 20px; border: 1px solid #ebe8df; border-radius: 8px;">
        <h2 style="color: #1f8a73; margin-top: 0;">Seu pedido foi concluído!</h2>
        <p>Olá, <strong>${nomeCliente}</strong>!</p>
        <p>Boas notícias: o serviço do seu pedido de impressão <strong>#${codPedido}</strong> foi concluído e o pedido já está pronto para retirada na papelaria.</p>
        <p>Não se esqueça de informar o número do pedido no momento da retirada.</p>
        <p style="font-size: 13px; color: #77736a;">Aguardamos você na papelaria!</p>
      </div>
    `,
  });
}

module.exports = { enviarEmailConfirmacaoPedido, enviarEmailPedidoPronto };