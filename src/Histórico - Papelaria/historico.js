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

let maisRecentesPrimeiro = true;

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
  dataInicio.value = "2026-10-01";
  dataFim.value = "2026-10-23";
  filtrar();
});

btnOrdenar.addEventListener("click", () => {
  maisRecentesPrimeiro = !maisRecentesPrimeiro;
  ordenar();
});

ordenar();
filtrar();
