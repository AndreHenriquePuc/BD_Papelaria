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

// Só entra quem fez login no servidor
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

  
  // Pedido (número e serviço escolhido)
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

  // Data
  tr.appendChild(criarCelula(
    data.toLocaleDateString("pt-BR"),
    data.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
  ));

  // Cliente
  tr.appendChild(criarCelula(
    i.nome_cliente || "Sem nome",
    [i.email_cliente, i.telefone_cliente].filter(Boolean).join(" · ")
  ));

  // Arquivos com download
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

  // Configuração
  tr.appendChild(criarCelula(
    i.tamanho_papel + " · " + i.orientacao + " · " + (i.colorida ? "Colorido" : "Preto e branco"),
    "Margem: " + i.margem_mm + " mm · Escala: " + i.escala + "%"
  ));

  // Quantidade
  tr.appendChild(criarCelula(
    i.copias + (i.copias === 1 ? " cópia" : " cópias"),
    i.arquivos.length > 1 ? "de cada arquivo" : ""
 ));

  // Valor destacado
  const tdValor = document.createElement("td");
  tdValor.className = "valor-pedido";
  tdValor.textContent = Number(i.valor_total || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
  tr.appendChild(tdValor);

  // Status do pagamento com caixa de confirmação simples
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