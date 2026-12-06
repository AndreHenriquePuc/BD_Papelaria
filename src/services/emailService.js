const nodemailer = require("nodemailer");

function temConfigEmail() {
  return Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);
}

function criarTransporter() {
  if (!temConfigEmail()) {
    throw new Error("O envio de e-mail não está configurado no servidor");
  }

  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    requireTLS: true,
    connectionTimeout: 10000,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
}

async function enviarEmailConfirmacaoPedido({
  para,
  nomeCliente,
  codPedido,
  arquivo,
  valorTotal,
}) {
  if (!para) {
    return { enviado: false, motivo: "E-mail do cliente não informado" };
  }

  if (!temConfigEmail()) {
    console.warn("E-mail não configurado no ambiente; pulando envio.");
    return { enviado: false, motivo: "E-mail não configurado no servidor" };
  }

  const transporter = criarTransporter();
  const valorFormatado =
    typeof valorTotal === "number"
      ? `R$ ${valorTotal.toFixed(2).replace(".", ",")}`
      : valorTotal || "A confirmar";

  await transporter.sendMail({
    from: `"Papelaria" <${process.env.EMAIL_USER}>`,
    to: para,
    subject: `Confirmação do pedido #${codPedido}`,
    html: `
      <div style="font-family: Arial, sans-serif; color: #1a1a1a; max-width: 520px; margin: 0 auto; padding: 20px; border: 1px solid #ebe8df; border-radius: 8px;">
        <h2 style="color: #1f8a73; margin-top: 0;">Pedido recebido com sucesso!</h2>
        <p>Olá, <strong>${nomeCliente || "Cliente"}</strong>!</p>
        <p>Recebemos o seu pedido de impressão <strong>#${codPedido}</strong>.</p>
        <p><strong>Arquivo:</strong> ${arquivo || "Não informado"}<br>
        <strong>Valor total:</strong> ${valorFormatado}</p>
        <p style="font-size: 13px; color: #77736a;">Acompanhe o status do seu pedido pela papelaria.</p>
      </div>
    `,
  });

  return { enviado: true };
}

async function enviarEmailPedidoPronto({ para, nomeCliente, codPedido, arquivo }) {
  if (!para) {
    return { enviado: false, motivo: "E-mail do cliente não informado" };
  }

  if (!temConfigEmail()) {
    console.warn("E-mail não configurado no ambiente; pulando envio.");
    throw new Error("O envio de e-mail não está configurado no servidor");
  }

  const transporter = criarTransporter();

  await transporter.sendMail({
    from: `"Papelaria" <${process.env.EMAIL_USER}>`,
    to: para,
    subject: `Pedido #${codPedido} pronto para retirada!`,
    html: `
      <div style="font-family: Arial, sans-serif; color: #1a1a1a; max-width: 520px; margin: 0 auto; padding: 20px; border: 1px solid #ebe8df; border-radius: 8px;">
        <h2 style="color: #1f8a73; margin-top: 0;">Seu pedido está pronto!</h2>
        <p>Olá, <strong>${nomeCliente || "Cliente"}</strong>!</p>
        <p>A impressão do seu pedido <strong>#${codPedido}</strong> (${arquivo || "material solicitado"}) já foi concluída e está disponível para retirada no balcão da papelaria.</p>
        <p style="font-size: 13px; color: #77736a;">Apresente o número do pedido no atendimento para retirar seu material.</p>
      </div>
    `,
  });

  return { enviado: true };
}

module.exports = {
  enviarEmailConfirmacaoPedido,
  enviarEmailPedidoPronto,
};