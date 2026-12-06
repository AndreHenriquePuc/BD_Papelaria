const form = document.getElementById("filters");
const busca = document.getElementById("busca");
const status = document.getElementById("status");
const dataInicio = document.getElementById("dataInicio");
const dataFim = document.getElementById("dataFim");
const btnLimpar = document.getElementById("limpar");
const btnOrdenar = document.getElementById("ordenar");
const tbody = document.querySelector("#tabela tbody");
const contador = document.getElementById("contador");
const resumo = document.getElementById("resumo");
const vazio = document.getElementById("vazio");

const PAGINA_LOGIN = "../Admin  - Papelaria/admin.html";

const NOMES_STATUS = {
  pendente: "Pendente",
  recebido: "Confirmado",
  producao: "Em produção",
  concluido: "Concluído"
};


const token = sessionStorage.getItem("adminToken");
if (!token) {
  window.location.href = PAGINA_LOGIN;
}

let maisRecentesPrimeiro = true;

function criarCelula(texto, pequeno) {
  const td = document.createElement("td");
  td.append(texto);
  if (pequeno) {
    const small = document.createElement("small");
    small.textContent = pequeno;
    td.appendChild(small);
  }
  return td;
}

function descreverArquivo(a) {
  const partes = [];
  if (a.paginas) {
    partes.push(a.paginas + (a.paginas === 1 ? " página" : " páginas"));
  }
  if (a.tamanho_arquivo_mb) {
    partes.push(Number(a.tamanho_arquivo_mb).toFixed(1).replace(".", ",") + " MB");
  }
  return partes.join(" · ");
}

function criarLinha(i) {
  const data = new Date(i.data_hora);
  const tr = document.createElement("tr");
  tr.dataset.status = i.status;
  tr.dataset.date = data.toISOString();

  
  
  const tdPedido = document.createElement("td");
  const strong = document.createElement("strong");
  strong.textContent = "#" + i.cod_pedido;
  tdPedido.appendChild(strong);
  if (i.categoria) {
    const small = document.createElement("small");
    small.textContent = i.categoria;
    tdPedido.appendChild(small);
  }
  tr.appendChild(tdPedido);

  
  tr.appendChild(criarCelula(
    data.toLocaleDateString("pt-BR"),
    data.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
  ));

 
  tr.appendChild(criarCelula(
    i.nome_cliente || "Sem nome",
    [i.email_cliente, i.telefone_cliente].filter(Boolean).join(" · ")
  ));

  
  const tdArquivo = document.createElement("td");
  i.arquivos.forEach((a, indice) => {
    const bloco = document.createElement("div");
    const link = document.createElement("a");
    link.href = `/api/impressoes/${i.cod_pedido}/arquivo/${indice}`;
    link.textContent = a.nome_documento;
    link.download = "";
    link.setAttribute("download", a.nome_documento);
    bloco.appendChild(link);

    const detalhes = descreverArquivo(a);
    if (detalhes) {
      const small = document.createElement("small");
      small.textContent = detalhes;
      bloco.appendChild(small);
    }
    tdArquivo.appendChild(bloco);

    const downloadLink = link;
    downloadLink.addEventListener("click", async (event) => {
      event.preventEventDefault?.();
      event.preventDefault();
      try {
        const resposta = await fetch(downloadLink.href, {
          headers: { Authorization: "Bearer " + token }
        });
        if (!resposta.ok) throw new Error("Não foi possível baixar o arquivo");
        const blob = await resposta.blob();
        const url = URL.createObjectURL(blob);
        const temp = document.createElement("a");
        temp.href = url;
        temp.download = a.nome_documento;
        document.body.appendChild(temp);
        temp.click();
        temp.remove();
        URL.revokeObjectURL(url);
      } catch (err) {
        alert(err.message);
      }
    });
  });
  tr.appendChild(tdArquivo);

  
  tr.appendChild(criarCelula(
    i.tamanho_papel + " · " + i.orientacao + " · " + (i.colorida ? "Colorido" : "Preto e branco"),
    "Margem: " + i.margem_mm + " mm · Escala: " + i.escala + "%"
  ));

  
  tr.appendChild(criarCelula(
    i.copias + (i.copias === 1 ? " cópia" : " cópias"),
    i.arquivos.length > 1 ? "de cada arquivo" : ""
 ));

  
  const tdValor = document.createElement("td");
  tdValor.className = "valor-pedido";
  tdValor.textContent = Number(i.valor_total || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
  tr.appendChild(tdValor);

  
  const tdStatus = document.createElement("td");
  const controle = document.createElement("label");
  controle.className = "pagamento-controle";

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = i.status === "recebido";
  checkbox.setAttribute("aria-label", `Confirmar pagamento do pedido ${i.cod_pedido}`);

  const textoStatus = document.createElement("span");
  textoStatus.className = "pagamento-texto " + (checkbox.checked ? "confirmado" : "pendente");
  textoStatus.textContent = checkbox.checked ? "Confirmado" : "Pendente";

  checkbox.addEventListener("change", async () => {
    checkbox.disabled = true;
    controle.classList.add("carregando");
    try {
      const resposta = await fetch(`/api/impressoes/${i.cod_pedido}/pagamento`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token
        },
        body: JSON.stringify({ confirmado: checkbox.checked })
      });
      if (!resposta.ok) throw new Error("Não foi possível atualizar o pagamento");

      const dados = await resposta.json();
      const confirmado = dados.status === "recebido";
      tr.dataset.status = dados.status;
      textoStatus.className = "pagamento-texto " + (confirmado ? "confirmado" : "pendente");
      textoStatus.textContent = confirmado ? "Confirmado" : "Pendente";
    } catch (err) {
      checkbox.checked = !checkbox.checked;
      textoStatus.className = "pagamento-texto " + (checkbox.checked ? "confirmado" : "pendente");
      textoStatus.textContent = checkbox.checked ? "Confirmado" : "Pendente";
      alert(err.message);
    } finally {
      checkbox.disabled = false;
      controle.classList.remove("carregando");
    }
  });

  controle.appendChild(checkbox);
  controle.appendChild(textoStatus);
  tdStatus.appendChild(controle);
  tr.appendChild(tdStatus);

  const tdAvaliacao = document.createElement("td");
  if (i.avaliacao_nota == null) {
    const aguardando = document.createElement("strong");
    aguardando.textContent = "Sem avaliação";
    tdAvaliacao.appendChild(aguardando);
    const detalhe = document.createElement("small");
    detalhe.textContent = "Aguardando feedback";
    tdAvaliacao.appendChild(detalhe);
  } else {
    tdAvaliacao.className = "avaliacao-pedido";
    const nota = document.createElement("strong");
    nota.textContent = `${i.avaliacao_nota}/10`;
    tdAvaliacao.appendChild(nota);
    if (i.avaliacao_comentario) {
      const comentario = document.createElement("small");
      comentario.textContent = i.avaliacao_comentario;
      tdAvaliacao.appendChild(comentario);
    }
  }
  tr.appendChild(tdAvaliacao);

  const tdEntrega = document.createElement("td");
  tdEntrega.className = "entrega-acoes";

  if (i.entrega) {
    const validada = document.createElement("strong");
    validada.className = "entrega-validada";
    validada.textContent = "Entregue #" + i.entrega.cod_entrega;
    tdEntrega.appendChild(validada);

    const pessoa = document.createElement("small");
    pessoa.textContent = i.entrega.recebido_por;
    tdEntrega.appendChild(pessoa);

    const dataEntrega = document.createElement("small");
    dataEntrega.textContent = new Date(i.entrega.data_hora).toLocaleString("pt-BR");
    tdEntrega.appendChild(dataEntrega);
  } else {
    const botaoEntrega = document.createElement("button");
    botaoEntrega.type = "button";
    botaoEntrega.className = "entrega-botao";
    botaoEntrega.textContent = "Validar entrega";
    botaoEntrega.addEventListener("click", () => abrirEntrega(i.cod_pedido));
    tdEntrega.appendChild(botaoEntrega);
  }

  if (i.notificacao_conclusao_enviada) {
    const notificacao = document.createElement("strong");
    notificacao.className = "entrega-validada notificacao-enviada";
    notificacao.textContent = "Notificação enviada ✓";
    tdEntrega.appendChild(notificacao);

    if (i.notificacao_conclusao_data) {
      const dataNotificacao = document.createElement("small");
      dataNotificacao.textContent = new Date(i.notificacao_conclusao_data).toLocaleString("pt-BR");
      tdEntrega.appendChild(dataNotificacao);
    }
  } else {
    const botaoPronto = document.createElement("button");
    botaoPronto.type = "button";
    botaoPronto.className = "pronto-botao";
    botaoPronto.textContent = "Informar conclusão do pedido";

    if (!i.email_cliente) {
      botaoPronto.disabled = true;
      botaoPronto.title = "Este pedido não possui e-mail cadastrado";
    } else {
      botaoPronto.addEventListener("click", () => {
        abrirConfirmacaoConclusao(i.cod_pedido, i.nome_cliente, botaoPronto);
      });
    }

    tdEntrega.appendChild(botaoPronto);
  }

  tr.appendChild(tdEntrega);

  return tr;
}

async function carregarHistorico() {
  const resposta = await fetch("/api/impressoes", {
    headers: { Authorization: "Bearer " + token }
  });

  if (resposta.status === 401) {
    sessionStorage.removeItem("adminToken");
    window.location.href = PAGINA_LOGIN;
    return;
  }

  const impressoes = await resposta.json();
  tbody.innerHTML = "";
  impressoes.forEach((i) => tbody.appendChild(criarLinha(i)));

  ordenar();
  filtrar();
}

function filtrar() {
  const termo = busca.value.trim().toLowerCase();
  const statusSel = status.value;
  const inicio = dataInicio.value ? new Date(dataInicio.value + "T00:00") : null;
  const fim = dataFim.value ? new Date(dataFim.value + "T23:59") : null;

  const linhas = [...tbody.querySelectorAll("tr")];
  let visiveis = 0;

  linhas.forEach((linha) => {
    const texto = linha.textContent.toLowerCase();
    const data = new Date(linha.dataset.date);

    const okBusca = !termo || texto.includes(termo.replace("#", ""));
    const okStatus = !statusSel || linha.dataset.status === statusSel;
    const okInicio = !inicio || data >= inicio;
    const okFim = !fim || data <= fim;

    const mostrar = okBusca && okStatus && okInicio && okFim;
    linha.hidden = !mostrar;
    if (mostrar) visiveis++;
  });

  contador.textContent = visiveis;
  resumo.textContent = visiveis
    ? `Mostrando 1 a ${visiveis} de ${visiveis} pedidos`
    : "Nenhum pedido para mostrar";
  vazio.hidden = visiveis > 0;
}

function ordenar() {
  const linhas = [...tbody.querySelectorAll("tr")];

  linhas.sort((a, b) => {
    const diff = new Date(a.dataset.date) - new Date(b.dataset.date);
    return maisRecentesPrimeiro ? -diff : diff;
  });

  linhas.forEach((linha) => tbody.appendChild(linha));

  btnOrdenar.textContent = maisRecentesPrimeiro
    ? "Mais recentes primeiro ⇅"
    : "Mais antigos primeiro ⇅";
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  filtrar();
});

busca.addEventListener("input", filtrar);
status.addEventListener("change", filtrar);

btnLimpar.addEventListener("click", () => {
  busca.value = "";
  status.value = "";
  dataInicio.value = "";
  dataFim.value = "";
  filtrar();
});

btnOrdenar.addEventListener("click", () => {
  maisRecentesPrimeiro = !maisRecentesPrimeiro;
  ordenar();
});

dataInicio.value = "";
dataFim.value = "";
carregarHistorico();

const entregaDialog = document.getElementById("entrega-dialog");
const entregaForm = document.getElementById("entrega-form");
const entregaFechar = document.getElementById("entrega-fechar");
const entregaCancelar = document.getElementById("entrega-cancelar");
const entregaConfirmar = document.getElementById("entrega-confirmar");
const entregaCodigo = document.getElementById("entrega-codigo");
const entregaPedido = document.getElementById("entrega-pedido");
const entregaData = document.getElementById("entrega-data");
const entregaRecebido = document.getElementById("entrega-recebido");
const entregaErro = document.getElementById("entrega-erro");
let pedidoEntregaAtual = null;

function fecharEntrega() {
  entregaForm.reset();
  entregaErro.textContent = "";
  pedidoEntregaAtual = null;
  entregaDialog.close();
}

async function abrirEntrega(codPedido) {
  pedidoEntregaAtual = codPedido;
  entregaForm.reset();
  entregaErro.textContent = "";

  try {
    const resposta = await fetch(`/api/impressoes/${codPedido}/entrega/novo`, {
      headers: { Authorization: "Bearer " + token }
    });
    const dados = await resposta.json();
    if (!resposta.ok) throw new Error(dados.erro || "Não foi possível iniciar a entrega");

    entregaCodigo.textContent = "#" + dados.cod_entrega;
    entregaPedido.textContent = "#" + dados.cod_pedido;
    entregaData.textContent = new Date(dados.data_hora).toLocaleString("pt-BR");
    entregaDialog.showModal();
    entregaRecebido.focus();
  } catch (err) {
    pedidoEntregaAtual = null;
    alert(err.message);
  }
}

entregaFechar.addEventListener("click", fecharEntrega);
entregaCancelar.addEventListener("click", fecharEntrega);

entregaDialog.addEventListener("click", (event) => {
  if (event.target === entregaDialog) fecharEntrega();
});

entregaForm.addEventListener("submit", async (event) => {
  event.preventEventDefault?.();
  event.preventDefault();
  if (!pedidoEntregaAtual) return;

  const recebidoPor = entregaRecebido.value.trim();
  if (!recebidoPor) {
    entregaErro.textContent = "Informe o nome da pessoa que recebeu a entrega.";
    entregaRecebido.focus();
    return;
  }

  entregaConfirmar.disabled = true;
  entregaErro.textContent = "";

  try {
    const resposta = await fetch(`/api/impressoes/${pedidoEntregaAtual}/entrega`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token
      },
      body: JSON.stringify({ recebido_por: recebidoPor })
    });
    const dados = await resposta.json();
    if (!resposta.ok) throw new Error(dados.erro || "Não foi possível validar a entrega");

    fecharEntrega();
    await carregarHistorico();
  } catch (err) {
    entregaErro.textContent = err.message;
  } finally {
    entregaConfirmar.disabled = false;
  }
});

const conclusaoDialog = document.getElementById("conclusao-dialog");
const conclusaoForm = document.getElementById("conclusao-form");
const conclusaoFechar = document.getElementById("conclusao-fechar");
const conclusaoCancelar = document.getElementById("conclusao-cancelar");
const conclusaoConfirmar = document.getElementById("conclusao-confirmar");
const conclusaoMensagem = document.getElementById("conclusao-mensagem");
const conclusaoMensagemPadrao = document.getElementById("conclusao-mensagem-padrao");
let pedidoConclusaoAtual = null;

function fecharConclusao() {
  conclusaoDialog.close();
  pedidoConclusaoAtual = null;
}

function abrirConfirmacaoConclusao(codPedido, nomeCliente, botao) {
  pedidoConclusaoAtual = codPedido;
  conclusaoMensagem.textContent = `Deseja realmente confirmar a conclusão do pedido #${codPedido}${nomeCliente ? ` do cliente ${nomeCliente}` : ""}?`;
  conclusaoMensagemPadrao.value = `Olá, ${nomeCliente || "cliente"}!\n\nBoas notícias: o serviço do seu pedido de impressão #${codPedido} foi concluído e o pedido já está pronto para retirada na papelaria.\n\nNão se esqueça de informar o número do pedido no momento da retirada.\n\nAguardamos você na papelaria!`;
  conclusaoDialog.showModal();
}

conclusaoFechar.addEventListener("click", fecharConclusao);
conclusaoCancelar.addEventListener("click", fecharConclusao);

conclusaoDialog.addEventListener("click", (event) => {
  if (event.target === conclusaoDialog) fecharConclusao();
});

conclusaoForm.addEventListener("submit", async (event) => {
  event.preventEventDefault?.();
  event.preventDefault();
  if (!pedidoConclusaoAtual) return;

  conclusaoConfirmar.disabled = true;

  try {
    const resposta = await fetch(`/api/impressoes/${pedidoConclusaoAtual}/pronto`, {
      method: "POST",
      headers: { Authorization: "Bearer " + token }
    });
    const dados = await resposta.json();
    if (!resposta.ok) throw new Error(dados.erro || "Não foi possível enviar o e-mail");

    fecharConclusao();
    await carregarHistorico();
  } catch (err) {
    alert(err.message);
    conclusaoConfirmar.disabled = false;
  }
});