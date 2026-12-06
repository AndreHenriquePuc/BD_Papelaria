const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

function temConfigEmail() {
  return Boolean(process.env.BREVO_API_KEY && process.env.EMAIL_USER);
}

async function enviarViaBrevo({ para, nomeCliente, assunto, html }) {
  if (!temConfigEmail()) {
    console.warn("BREVO_API_KEY ou EMAIL_USER não configurados no ambiente.");
    throw new Error("O envio de e-mail não está configurado no servidor");
  }

  const resposta = await fetch(BREVO_API_URL, {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: {
        name: "Papelaria",
        email: process.env.EMAIL_USER,
      },
      to: [
        {
          email: para,
          name: nomeCliente || "Cliente",
        },
      ],
      subject: assunto,
      htmlContent: html,
    }),
  });

  if (!resposta.ok) {
    const erroTexto = await resposta.text();
    throw new Error(`Falha ao enviar e-mail (${resposta.status}): ${erroTexto}`);
  }

  return resposta.json();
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

  const valorFormatado =
    typeof valorTotal === "number"
      ? `R$ ${valorTotal.toFixed(2).replace(".", ",")}`
      : valorTotal || "A confirmar";

  await enviarViaBrevo({
    para,
    nomeCliente,
    assunto: `Confirmação do pedido #${codPedido}`,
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

  await enviarViaBrevo({
    para,
    nomeCliente,
    assunto: `Pedido #${codPedido} pronto para retirada!`,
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