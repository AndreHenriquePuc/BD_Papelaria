(() => {
  'use strict';

  const PAPERS = {
    A4:     { label: 'A4',     w: 210, h: 297 },
    Carta:  { label: 'Carta',  w: 216, h: 279 },
    Oficio: { label: 'Ofício', w: 216, h: 330 },
    A3:     { label: 'A3',     w: 297, h: 420 },
  };
  const MAX_BYTES = 20 * 1024 * 1024;
  const MAX_FILES = 10;
  const VPX = 2;
  const STORAGE_KEY = 'impressao-prefs-v1';

  // Tipos aceitos: extensão -> tipo de arquivo
  const TIPOS = {
    pdf: 'pdf',
    png: 'imagem', jpg: 'imagem', jpeg: 'imagem', webp: 'imagem', gif: 'imagem',
    doc: 'documento', docx: 'documento', odt: 'documento', txt: 'documento',
  };

  const state = {
    paper: 'A4',
    orientation: 'portrait',
    margin: 10,
    scale: 100,
    color: 'color',
    accent: '#1f8a73',
    copies: 1,
    files: [],      // { id, file, tipo, paginas, preview, urlObjeto }
    selected: null, // id do arquivo mostrado na pré-visualização
    categoria: null, // serviço escolhido: { id, nome }
  };

  let proximoId = 1;
  let ocupado = false;
  let pedidoAvaliadoId = null;

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const el = {
    fileInput: $('#file-input'),
    dropzone: $('#dropzone'),
    dzEmpty: $('#dropzone-empty'),
    dzLoading: $('#dropzone-loading'),
    fileList: $('#file-list'),
    fileError: $('#file-error'),

    margin: $('#margin'),
    marginOut: $('#margin-out'),
    scale: $('#scale'),
    scaleOut: $('#scale-out'),
    copies: $('#copies'),
    copiesMinus: $('#copies-minus'),
    copiesPlus: $('#copies-plus'),
    orientationLabel: $('#orientation-label'),
    swatches: $$('.swatch'),
    customColor: $('#custom-color'),
    customWrap: $('.swatch-custom'),

    stage: $('#stage'),
    frame: $('#sheet-frame'),
    sheet: $('#sheet'),
    safe: $('#safe'),
    safeContent: $('#safe-content'),
    docSample: $('#doc-sample'),
    docPdf: $('#doc-pdf'),

    sumPaper: $('#sum-paper'),
    sumOrientation: $('#sum-orientation'),
    sumMargin: $('#sum-margin'),
    sumColor: $('#sum-color'),
    sumScale: $('#sum-scale'),
    sumCopies: $('#sum-copies'),
    sumFiles: $('#sum-files'),
    sumPrice: $('#sum-price'),

    btnPrint: $('#btn-print'),
    printAlert: $('#print-alert'),

    dialog: $('#pedido-dialog'),
    pedidoForm: $('#pedido-form'),
    pedidoNome: $('#pedido-nome'),
    pedidoEmail: $('#pedido-email'),
    pedidoTelefone: $('#pedido-telefone'),
    pedidoCpf: $('#pedido-cpf'),
    pedidoLogradouro: $('#pedido-logradouro'),
    pedidoNumero: $('#pedido-numero'),
    pedidoBairro: $('#pedido-bairro'),
    pedidoCidade: $('#pedido-cidade'),
    pedidoEstado: $('#pedido-estado'),

    pedidoErro: $('#pedido-erro'),
    pedidoServicos: $('#pedido-servicos'),
    listaServicos: $('#pedido-lista-servicos'),
    servicosErro: $('#pedido-servicos-erro'),
    btnServicosCancelar: $('#pedido-servicos-cancelar'),
    servicoEscolhido: $('#pedido-servico-escolhido'),
    btnVoltar: $('#pedido-voltar'),
    btnCancelar: $('#pedido-cancelar'),
    btnEnviar: $('#pedido-enviar'),
    pedidoSucesso: $('#pedido-sucesso'),
    pedidoSucessoTexto: $('#pedido-sucesso-texto'),
    pedidoAvaliacao: $('#pedido-avaliacao'),
    pedidoAvaliacaoNota: $('#pedido-avaliacao-nota'),
    pedidoAvaliacaoComentario: $('#pedido-avaliacao-comentario'),
    pedidoAvaliacaoErro: $('#pedido-avaliacao-erro'),
    btnAvaliacaoEnviar: $('#pedido-avaliacao-enviar'),
    btnFechar: $('#pedido-fechar'),
  };

  const pdfjs = window.pdfjsLib || null;
  if (pdfjs) {
    pdfjs.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }

  function loadPrefs() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!saved) return;
      if (PAPERS[saved.paper]) state.paper = saved.paper;
      if (['portrait', 'landscape'].includes(saved.orientation)) state.orientation = saved.orientation;
      if (Number.isFinite(saved.margin)) state.margin = clamp(saved.margin, 0, 25);
      if (Number.isFinite(saved.scale)) state.scale = clamp(saved.scale, 50, 150);
      if (['color', 'gray'].includes(saved.color)) state.color = saved.color;
      if (/^#[0-9a-f]{6}$/i.test(saved.accent)) state.accent = saved.accent;
    } catch (_) { }
  }

  function savePrefs() {
    try {
      const { paper, orientation, margin, scale, color, accent } = state;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ paper, orientation, margin, scale, color, accent }));
    } catch (_) { }
  }

  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

  function getDims() {
    const p = PAPERS[state.paper];
    return state.orientation === 'portrait' ? { w: p.w, h: p.h } : { w: p.h, h: p.w };
  }

  function formatBytes(bytes) {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
  }

  function setRangeFill(input) {
    const min = Number(input.min), max = Number(input.max), v = Number(input.value);
    input.style.setProperty('--fill', `${((v - min) / (max - min)) * 100}%`);
  }

  function syncControls() {
    ['paper', 'orientation', 'color'].forEach((name) => {
      $$(`input[name="${name}"]`).forEach((input) => {
        input.checked = input.value === state[name];
        input.closest('.option').classList.toggle('is-selected', input.checked);
      });
    });

    el.margin.value = state.margin;
    el.scale.value = state.scale;
    el.copies.value = state.copies;
    setRangeFill(el.margin);
    setRangeFill(el.scale);

    let matched = false;
    el.swatches.forEach((sw) => {
      const on = sw.dataset.color.toLowerCase() === state.accent.toLowerCase();
      sw.classList.toggle('is-selected', on);
      sw.setAttribute('aria-checked', String(on));
      sw.setAttribute('role', 'radio');
      if (on) matched = true;
    });
    el.customWrap.classList.toggle('is-selected', !matched);
    el.customColor.value = state.accent;
  }

  function calcularPreco() {
    const paginas = state.files.reduce((total, f) => total + Math.max(1, Number(f.paginas) || 1), 0);
    const precoPagina = state.color === 'color' ? 2 : 0.5;
    return Math.round(paginas * state.copies * precoPagina * 100) / 100;
  }

  function renderTexts() {
    const orientationText = state.orientation === 'portrait' ? 'Retrato' : 'Paisagem';
    const marginText = state.margin === 0 ? 'Sem margens' : `${state.margin} mm`;
    const total = state.files.length;

    el.orientationLabel.textContent = orientationText;
    el.marginOut.textContent = `${state.margin} mm`;
    el.scaleOut.textContent = `${state.scale}%`;

    el.sumPaper.textContent = PAPERS[state.paper].label;
    el.sumOrientation.textContent = orientationText;
    el.sumMargin.textContent = marginText;
    el.sumColor.textContent = state.color === 'color' ? 'Colorido' : 'Preto e branco';
    el.sumScale.textContent = `${state.scale}%`;
    el.sumCopies.textContent = state.copies;
    el.sumFiles.textContent = total ? `${total} ${total === 1 ? 'arquivo' : 'arquivos'}` : '—';

    const valor = calcularPreco();
    el.sumPrice.textContent = valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function renderPreview() {
    const { w, h } = getDims();
    const vw = w * VPX;
    const vh = h * VPX;

    const pad = 44;
    const availW = Math.max(40, el.stage.clientWidth - pad);
    const availH = Math.max(40, el.stage.clientHeight - pad);
    const k = Math.min(availW / vw, availH / vh);

    el.frame.style.width = `${vw * k}px`;
    el.frame.style.height = `${vh * k}px`;
    el.sheet.style.width = `${vw}px`;
    el.sheet.style.height = `${vh}px`;
    el.sheet.style.transform = `scale(${k})`;

    el.safe.style.inset = `${state.margin * VPX}px`;
    el.safe.classList.toggle('is-zero', state.margin === 0);

    el.safeContent.style.transform = `scale(${state.scale / 100})`;
    el.sheet.classList.toggle('is-gray', state.color === 'gray');
    el.docSample.style.setProperty('--doc-accent', state.accent);
  }

  function update({ save = true } = {}) {
    syncControls();
    renderTexts();
    renderPreview();
    if (save) savePrefs();
  }

  // ---------- Arquivos ----------

  function setFileError(msg) { el.fileError.textContent = msg || ''; }

  function showDropzone(mode) {
    el.dzEmpty.hidden = mode !== 'empty';
    el.dzLoading.hidden = mode !== 'loading';
  }

  function extensao(nome) {
    return (String(nome).split('.').pop() || '').toLowerCase();
  }

  function tipoDoArquivo(nome) {
    return TIPOS[extensao(nome)] || null;
  }

  // Imagem simples para tipos que o navegador não consegue mostrar
  function previaIndisponivel(ext) {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">' +
      '<rect width="600" height="800" fill="#ffffff"/>' +
      '<text x="300" y="390" font-family="Arial, sans-serif" font-size="64" font-weight="700" fill="#1f8a73" text-anchor="middle">' +
      ext.toUpperCase() + '</text>' +
      '<text x="300" y="450" font-family="Arial, sans-serif" font-size="28" fill="#77736a" text-anchor="middle">Prévia indisponível</text>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  async function lerPdf(file) {
    const data = new Uint8Array(await file.arrayBuffer());
    const pdf = await pdfjs.getDocument({ data }).promise;

    try {
      const page = await pdf.getPage(1);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: Math.min(3, 900 / base.width) });

      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;

      return { paginas: pdf.numPages, preview: canvas.toDataURL('image/png') };
    } finally {
      pdf.destroy();
    }
  }

  async function prepararArquivo(file, tipo) {
    const id = proximoId++;

    if (tipo === 'pdf') {
      const { paginas, preview } = await lerPdf(file);
      return { id, file, tipo, paginas, preview, urlObjeto: null };
    }

    if (tipo === 'imagem') {
      const url = URL.createObjectURL(file);
      try {
        const img = new Image();
        img.src = url;
        await img.decode();
      } catch (err) {
        URL.revokeObjectURL(url);
        throw err;
      }
      return { id, file, tipo, paginas: 1, preview: url, urlObjeto: url };
    }

    // Documentos (doc, docx, odt, txt): sem prévia e sem contagem de páginas
    return { id, file, tipo, paginas: null, preview: previaIndisponivel(extensao(file.name)), urlObjeto: null };
  }

  async function adicionarArquivos(lista) {
    if (ocupado) return;

    setFileError('');
    el.printAlert.textContent = '';

    const arquivos = Array.from(lista || []);
    if (arquivos.length === 0) return;

    ocupado = true;
    showDropzone('loading');
    const erros = [];

    for (const file of arquivos) {
      if (state.files.length >= MAX_FILES) {
        erros.push(`O limite é de ${MAX_FILES} arquivos por pedido.`);
        break;
      }

      const tipo = tipoDoArquivo(file.name);
      if (!tipo) {
        erros.push(`${file.name}: tipo de arquivo não aceito.`);
        continue;
      }
      if (file.size === 0) {
        erros.push(`${file.name}: o arquivo está vazio.`);
        continue;
      }
      if (file.size > MAX_BYTES) {
        erros.push(`${file.name}: tem ${formatBytes(file.size)} e o limite é 20 MB.`);
        continue;
      }
      if (state.files.some((f) => f.file.name === file.name && f.file.size === file.size)) {
        erros.push(`${file.name}: já foi adicionado.`);
        continue;
      }
      if (tipo === 'pdf' && !pdfjs) {
        erros.push(`${file.name}: o leitor de PDF não carregou. Recarregue a página.`);
        continue;
      }

      try {
        state.files.push(await prepararArquivo(file, tipo));
      } catch (err) {
        console.error(err);
        const protegido = err && err.name === 'PasswordException';
        erros.push(`${file.name}: ` + (protegido
          ? 'o PDF é protegido por senha.'
          : 'não foi possível abrir o arquivo.'));
      }
    }

    if (!state.selected && state.files.length > 0) state.selected = state.files[0].id;

    ocupado = false;
    showDropzone('empty');
    renderFiles();
    mostrarPreview();
    renderTexts();
    setFileError(erros.join(' '));
  }

  function descreverArquivo(f) {
    const partes = [];
    if (f.paginas) {
      partes.push(`${f.paginas} ${f.paginas === 1 ? 'página' : 'páginas'}`);
    } else {
      partes.push('nº de páginas não informado');
    }
    partes.push(formatBytes(f.file.size));
    return partes.join(' · ');
  }

  function selecionarArquivo(id) {
    state.selected = id;
    renderFiles();
    mostrarPreview();
  }

  function renderFiles() {
    el.fileList.innerHTML = '';

    state.files.forEach((f) => {
      const li = document.createElement('li');
      li.className = 'arquivo-item' + (f.id === state.selected ? ' is-selected' : '');
      li.tabIndex = 0;

      const tipo = document.createElement('span');
      tipo.className = 'arquivo-item__tipo';
      tipo.textContent = extensao(f.file.name).toUpperCase().slice(0, 4);

      const info = document.createElement('div');
      info.className = 'arquivo-item__info';

      const nome = document.createElement('p');
      nome.className = 'arquivo-item__nome';
      nome.textContent = f.file.name;
      nome.title = f.file.name;

      const meta = document.createElement('p');
      meta.className = 'arquivo-item__meta';
      meta.textContent = descreverArquivo(f);

      info.append(nome, meta);

      const remover = document.createElement('button');
      remover.type = 'button';
      remover.className = 'arquivo-item__remover';
      remover.setAttribute('aria-label', 'Remover ' + f.file.name);
      remover.textContent = '×';
      remover.addEventListener('click', (e) => {
        e.stopPropagation();
        removerArquivo(f.id);
      });

      li.addEventListener('click', () => selecionarArquivo(f.id));
      li.addEventListener('keydown', (e) => {
        if (e.target !== li) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selecionarArquivo(f.id);
        }
      });

      li.append(tipo, info, remover);
      el.fileList.appendChild(li);
    });
  }

  function mostrarPreview() {
    const f = state.files.find((x) => x.id === state.selected);

    if (f) {
      el.docPdf.src = f.preview;
      el.docPdf.alt = 'Prévia de ' + f.file.name;
      el.docPdf.hidden = false;
      el.docSample.hidden = true;
    } else {
      el.docPdf.removeAttribute('src');
      el.docPdf.hidden = true;
      el.docSample.hidden = false;
    }
  }

  function removerArquivo(id) {
    const f = state.files.find((x) => x.id === id);
    if (f && f.urlObjeto) URL.revokeObjectURL(f.urlObjeto);

    state.files = state.files.filter((x) => x.id !== id);
    if (state.selected === id) {
      state.selected = state.files.length ? state.files[0].id : null;
    }

    setFileError('');
    renderFiles();
    mostrarPreview();
    renderTexts();
  }

  function limparArquivos() {
    state.files.forEach((f) => {
      if (f.urlObjeto) URL.revokeObjectURL(f.urlObjeto);
    });
    state.files = [];
    state.selected = null;
    state.copies = 1;

    setFileError('');
    renderFiles();
    mostrarPreview();
    update({ save: false });
  }

  function definirCopias(valor) {
    const n = Math.round(Number(valor));
    state.copies = Number.isFinite(n) ? clamp(n, 1, 99) : 1;
    update({ save: false });
  }

  // ---------- Pedido ----------

  function mostrarVista(vista) {
    el.pedidoServicos.hidden = vista !== 'servicos';
    el.pedidoForm.hidden = vista !== 'dados';
    document.getElementById('pedido-pagamento').hidden = vista !== 'pagamento';
    document.getElementById('pedido-pix-etapa').hidden = vista !== 'pix';
    el.pedidoSucesso.hidden = vista !== 'sucesso';
  }

  function finalizarTelaSucesso(codPedido, pagamento) {
    const qtd = state.files.length;
    const copias = state.copies;
    el.pedidoSucessoTexto.textContent =
      `Seu pedido de ${state.categoria.nome} (#${codPedido}) foi enviado à papelaria: ` +
      `${qtd} ${qtd === 1 ? 'arquivo' : 'arquivos'}, ` +
      `${copias} ${copias === 1 ? 'cópia' : 'cópias'} de cada. ` +
      'Guarde esse número para acompanhar a sua impressão.';

    if (pagamento === 'online') {
      el.pedidoSucessoTexto.textContent += ' Pagamento Pix confirmado.';
    } else {
      el.pedidoSucessoTexto.textContent += ' O pagamento será feito na entrega.';
    }

    pedidoAvaliadoId = codPedido;
    el.pedidoAvaliacao.reset();
    el.pedidoAvaliacaoNota.disabled = false;
    el.pedidoAvaliacaoComentario.disabled = false;
    el.btnAvaliacaoEnviar.disabled = false;
    el.btnAvaliacaoEnviar.textContent = 'Enviar avaliação';
    el.pedidoAvaliacaoErro.style.color = '';
    el.pedidoAvaliacaoErro.textContent = '';

    mostrarVista('sucesso');
    el.btnFechar.focus();
  }

  async function registrarImpressao(nome, email, telefone, cpf, logradouro, numero, bairro, cidade, estado, pagamento) {
    const arquivos = await Promise.all(state.files.map(async (f) => ({
      nome_documento: f.file.name,
      paginas: f.paginas,
      tamanho_arquivo_mb: Number((f.file.size / (1024 * 1024)).toFixed(2)),
      conteudo_base64: await lerArquivoComoBase64(f.file)
    })));

    const resposta = await fetch('/api/impressoes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome_cliente: nome,
        email_cliente: email,
        telefone_cliente: telefone,
        cpf,
        logradouro,
        numero,
        bairro,
        cidade,
        estado,
        pagamento,
        valor_total: calcularPreco(),
        id_categoria: state.categoria.id,
        arquivos,
        copias: state.copies,
        tamanho_papel: PAPERS[state.paper].label,
        orientacao: state.orientation === 'portrait' ? 'Retrato' : 'Paisagem',
        colorida: state.color === 'color',
        margem_mm: state.margin,
        escala: state.scale
      })
    });

    if (!resposta.ok) {
      const corpo = await resposta.json().catch(() => ({}));
      throw new Error(corpo.erro || 'O servidor respondeu com status ' + resposta.status);
    }

    const dados = await resposta.json();
    return dados.cod_pedido;
  }

  async function carregarServicos() {
    el.servicosErro.textContent = '';
    el.listaServicos.innerHTML = '';

    try {
      const resposta = await fetch('/api/servicos');
      if (!resposta.ok) throw new Error('status ' + resposta.status);
      const servicos = await resposta.json();

      if (servicos.length === 0) {
        el.servicosErro.textContent = 'Nenhum serviço disponível no momento.';
        return;
      }

      servicos.forEach((s) => {
        const li = document.createElement('li');
        const botao = document.createElement('button');
        botao.type = 'button';
        botao.className = 'pedido-dialog__servico';
        botao.textContent = s.nome_categoria;
        if (s.descricao) botao.title = s.descricao;
        botao.addEventListener('click', () => escolherServico(s));
        li.appendChild(botao);
        el.listaServicos.appendChild(li);
      });
    } catch (err) {
      console.error('Erro ao buscar os serviços:', err);
      el.servicosErro.textContent = 'Não foi possível carregar os serviços. Tente novamente.';
    }
  }

  function escolherServico(servico) {
    state.categoria = { id: servico.id_categoria, nome: servico.nome_categoria };
    el.servicoEscolhido.textContent = 'Serviço: ' + servico.nome_categoria;
    el.pedidoErro.textContent = '';
    mostrarVista('dados');
    el.pedidoNome.focus();
  }

  function abrirPedido() {
    el.printAlert.textContent = '';
    if (ocupado) return;

    if (state.files.length === 0) {
      el.printAlert.textContent = 'Selecione pelo menos um arquivo antes de imprimir.';
      el.dropzone.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.dropzone.focus({ preventScroll: true });
      return;
    }

    state.categoria = null;
    el.pedidoErro.textContent = '';
    mostrarVista('servicos');
    el.dialog.showModal();
    carregarServicos();
  }

  function continuarParaPagamento(e) {
    e.preventDefault();
    el.pedidoErro.textContent = '';

    if (!state.categoria) {
      mostrarVista('servicos');
      return;
    }

    const nome = el.pedidoNome.value.trim();
    const email = el.pedidoEmail.value.trim();
    const telefone = el.pedidoTelefone.value.trim();
    const cpf = el.pedidoCpf.value.trim();
    const logradouro = el.pedidoLogradouro.value.trim();
    const numero = el.pedidoNumero.value.trim();
    const bairro = el.pedidoBairro.value.trim();
    const cidade = el.pedidoCidade.value.trim();
    const estado = el.pedidoEstado.value.trim();

    const avisar = (mensagem, campo) => {
      el.pedidoErro.textContent = mensagem;
      campo.focus();
    };

    if (nome.length < 2) return avisar('Informe o seu nome.', el.pedidoNome);
    if (!email || !el.pedidoEmail.checkValidity()) return avisar('Informe um e-mail válido.', el.pedidoEmail);
    if (telefone.replace(/\D/g, '').length < 10) return avisar('Informe um telefone válido, com DDD.', el.pedidoTelefone);
    if (cpf.replace(/\D/g, '').length !== 11) return avisar('Informe um CPF válido, com 11 dígitos.', el.pedidoCpf);
    if (!logradouro) return avisar('Informe o logradouro.', el.pedidoLogradouro);
    if (!/^\d+$/.test(numero)) return avisar('Informe o número do endereço, só com dígitos.', el.pedidoNumero);
    if (!bairro) return avisar('Informe o bairro.', el.pedidoBairro);
    if (!cidade) return avisar('Informe a cidade.', el.pedidoCidade);
    if (!/^[A-Z]{2}$/.test(estado)) return avisar('Informe a sigla do estado, com 2 letras.', el.pedidoEstado);

    document.getElementById('pedido-pagamento-erro').textContent = '';
    mostrarVista('pagamento');
  }

  async function abrirEtapaPix() {
    const erroPagamento = document.getElementById('pedido-pagamento-erro');
    const botaoConfirmar = document.getElementById('pedido-pagamento-confirmar');
    const status = document.getElementById('pedido-pix-status');
    const img = document.getElementById('pedido-pix-img');
    const valorEl = document.getElementById('pedido-pix-valor');
    const codigoEl = document.getElementById('pedido-pix-codigo');
    const copiarBtn = document.getElementById('pedido-pix-copiar');
    const pixErro = document.getElementById('pedido-pix-erro');
    const confirmarPixBtn = document.getElementById('pedido-pix-confirmar');

    erroPagamento.textContent = '';
    pixErro.textContent = '';
    status.textContent = 'Gerando o QR Code…';
    status.style.color = '#77736a';
    status.hidden = false;
    img.hidden = true;
    valorEl.hidden = true;
    codigoEl.hidden = true;
    copiarBtn.hidden = true;
    confirmarPixBtn.disabled = true;

    mostrarVista('pix');

    botaoConfirmar.disabled = true;
    botaoConfirmar.textContent = 'Gerando Pix…';

    try {
      const resposta = await fetch('/api/pix/gerar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ valor: calcularPreco() })
      });
      const pix = await resposta.json().catch(() => ({}));
      if (!resposta.ok) throw new Error(pix.erro || 'status ' + resposta.status);

      status.hidden = true;
      img.src = pix.qrcode;
      img.hidden = false;
      valorEl.textContent = Number(pix.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
      valorEl.hidden = false;
      codigoEl.value = pix.copiaECola;
      codigoEl.hidden = false;
      copiarBtn.textContent = 'Copiar código Pix';
      copiarBtn.hidden = false;
      confirmarPixBtn.disabled = false;
    } catch (err) {
      console.error('Erro ao gerar o Pix:', err);
      status.textContent = 'Não foi possível gerar o QR Code: ' + err.message;
      status.style.color = '#c0392b';
      status.hidden = false;
    } finally {
      botaoConfirmar.disabled = false;
      botaoConfirmar.textContent = 'Confirmar pedido';
    }
  }

  async function enviarPedidoParaBanco(pagamento, botao, erroEl) {
    botao.disabled = true;
    const textoOriginal = botao.textContent;
    botao.textContent = 'Enviando…';
    erroEl.textContent = '';

    try {
      const codPedido = await registrarImpressao(
        el.pedidoNome.value.trim(),
        el.pedidoEmail.value.trim(),
        el.pedidoTelefone.value.trim(),
        el.pedidoCpf.value.trim(),
        el.pedidoLogradouro.value.trim(),
        el.pedidoNumero.value.trim(),
        el.pedidoBairro.value.trim(),
        el.pedidoCidade.value.trim(),
        el.pedidoEstado.value.trim(),
        pagamento
      );

      botao.disabled = false;
      botao.textContent = textoOriginal;
      finalizarTelaSucesso(codPedido, pagamento);
    } catch (err) {
      console.error('Erro ao enviar o pedido:', err);
      erroEl.textContent = 'Não foi possível confirmar o pedido: ' + err.message;
      botao.disabled = false;
      botao.textContent = textoOriginal;
    }
  }

  async function confirmarPedido() {
    const erro = document.getElementById('pedido-pagamento-erro');
    const botao = document.getElementById('pedido-pagamento-confirmar');
    erro.textContent = '';

    const escolhida = document.querySelector('input[name="pagamento"]:checked');
    if (!escolhida) {
      erro.textContent = 'Escolha a forma de pagamento.';
      return;
    }

    if (escolhida.value === 'online') {
      await abrirEtapaPix();
      return;
    }

    await enviarPedidoParaBanco('entrega', botao, erro);
  }

  async function confirmarPagamentoPix() {
    const botao = document.getElementById('pedido-pix-confirmar');
    const erro = document.getElementById('pedido-pix-erro');
    await enviarPedidoParaBanco('online', botao, erro);
  }

  async function enviarAvaliacao(e) {
    e.preventDefault();
    el.pedidoAvaliacaoErro.textContent = '';

    if (!pedidoAvaliadoId) {
      el.pedidoAvaliacaoErro.textContent = 'Pedido inválido para avaliação.';
      return;
    }

    const nota = Number(el.pedidoAvaliacaoNota.value);
    if (!Number.isInteger(nota) || nota < 0 || nota > 10) {
      el.pedidoAvaliacaoErro.textContent = 'Selecione uma nota entre 0 e 10.';
      el.pedidoAvaliacaoNota.focus();
      return;
    }

    el.btnAvaliacaoEnviar.disabled = true;
    el.btnAvaliacaoEnviar.textContent = 'Enviando…';

    try {
      const resposta = await fetch(`/api/impressoes/${pedidoAvaliadoId}/avaliacao`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nota,
          comentario: el.pedidoAvaliacaoComentario.value.trim()
        })
      });
      if (!resposta.ok) {
        const dados = await resposta.json().catch(() => ({}));
        throw new Error(dados.erro || 'Não foi possível salvar a avaliação');
      }

      el.pedidoAvaliacaoErro.style.color = '#1f8a73';
      el.pedidoAvaliacaoErro.textContent = 'Avaliação enviada. Obrigado pelo seu feedback!';
      el.pedidoAvaliacaoNota.disabled = true;
      el.pedidoAvaliacaoComentario.disabled = true;
      el.btnAvaliacaoEnviar.textContent = 'Avaliação enviada';
    } catch (err) {
      el.pedidoAvaliacaoErro.style.color = '#c0392b';
      el.pedidoAvaliacaoErro.textContent = err.message;
      el.btnAvaliacaoEnviar.disabled = false;
      el.btnAvaliacaoEnviar.textContent = 'Enviar avaliação';
    }
  }

  function bindEvents() {
    ['paper', 'orientation', 'color'].forEach((name) => {
      $$(`input[name="${name}"]`).forEach((input) => {
        input.addEventListener('change', () => {
          if (!input.checked) return;
          state[name] = input.value;
          el.sheet.classList.add('is-animated');
          update();
        });
      });
    });

    el.margin.addEventListener('input', () => {
      state.margin = Number(el.margin.value);
      update();
    });
    el.scale.addEventListener('input', () => {
      state.scale = Number(el.scale.value);
      update();
    });

    el.copiesMinus.addEventListener('click', () => definirCopias(state.copies - 1));
    el.copiesPlus.addEventListener('click', () => definirCopias(state.copies + 1));
    el.copies.addEventListener('change', () => definirCopias(el.copies.value));

    el.swatches.forEach((sw) => {
      sw.addEventListener('click', () => {
        state.accent = sw.dataset.color;
        update();
      });
    });
    el.customColor.addEventListener('input', () => {
      state.accent = el.customColor.value;
      update();
    });

    el.dropzone.addEventListener('click', () => {
      if (!ocupado) el.fileInput.click();
    });
    el.dropzone.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target === el.dropzone) {
        e.preventDefault();
        if (!ocupado) el.fileInput.click();
      }
    });
    el.fileInput.addEventListener('change', () => {
      const lista = Array.from(el.fileInput.files || []);
      el.fileInput.value = '';
      adicionarArquivos(lista);
    });

    ['dragenter', 'dragover'].forEach((type) => {
      el.dropzone.addEventListener(type, (e) => {
        e.preventDefault();
        el.dropzone.classList.add('is-dragover');
      });
    });
    ['dragleave', 'dragend', 'drop'].forEach((type) => {
      el.dropzone.addEventListener(type, (e) => {
        if (type === 'dragleave' && el.dropzone.contains(e.relatedTarget)) return;
        el.dropzone.classList.remove('is-dragover');
      });
    });
    el.dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      adicionarArquivos(e.dataTransfer && e.dataTransfer.files);
    });

    window.addEventListener('dragover', (e) => e.preventDefault());
    window.addEventListener('drop', (e) => e.preventDefault());

    // Máscara do telefone: (31) 99999-9999
    el.pedidoTelefone.addEventListener('input', () => {
      const d = el.pedidoTelefone.value.replace(/\D/g, '').slice(0, 11);
      let t = d;
      if (d.length > 10) t = `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
      else if (d.length > 6) t = `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
      else if (d.length > 2) t = `(${d.slice(0, 2)}) ${d.slice(2)}`;
      else if (d.length > 0) t = `(${d}`;
      el.pedidoTelefone.value = t;
    });

    // Máscara do CPF: 999.999.999-99
    el.pedidoCpf.addEventListener('input', () => {
      const d = el.pedidoCpf.value.replace(/\D/g, '').slice(0, 11);
      let cpf = d;
      if (d.length > 9) cpf = `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
      else if (d.length > 6) cpf = `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
      else if (d.length > 3) cpf = `${d.slice(0, 3)}.${d.slice(3)}`;
      el.pedidoCpf.value = cpf;
    });

    el.pedidoEstado.addEventListener('input', () => {
      el.pedidoEstado.value = el.pedidoEstado.value.replace(/[^a-zA-Z]/g, '').slice(0, 2).toUpperCase();
    });

    el.btnPrint.addEventListener('click', abrirPedido);
    el.pedidoForm.addEventListener('submit', continuarParaPagamento);
    document.getElementById('pedido-pagamento-confirmar').addEventListener('click', confirmarPedido);
    document.getElementById('pedido-pagamento-voltar').addEventListener('click', () => mostrarVista('dados'));
    document.getElementById('pedido-pagamento-cancelar').addEventListener('click', () => el.dialog.close());

    document.getElementById('pedido-pix-confirmar').addEventListener('click', confirmarPagamentoPix);
    document.getElementById('pedido-pix-voltar').addEventListener('click', () => mostrarVista('pagamento'));
    document.getElementById('pedido-pix-cancelar').addEventListener('click', () => el.dialog.close());
    document.getElementById('pedido-pix-copiar').addEventListener('click', async () => {
      const codigoEl = document.getElementById('pedido-pix-codigo');
      const copiarBtn = document.getElementById('pedido-pix-copiar');
      try {
        await navigator.clipboard.writeText(codigoEl.value);
        copiarBtn.textContent = 'Código copiado!';
      } catch (_) {
        codigoEl.select();
        copiarBtn.textContent = 'Selecionado: copie com Ctrl+C';
      }
    });
    el.pedidoAvaliacao.addEventListener('submit', enviarAvaliacao);
    el.btnCancelar.addEventListener('click', () => el.dialog.close());
    el.btnServicosCancelar.addEventListener('click', () => el.dialog.close());
    el.btnVoltar.addEventListener('click', () => mostrarVista('servicos'));
    el.btnFechar.addEventListener('click', () => el.dialog.close());

    // Depois de um pedido enviado, limpa os arquivos para não enviar o mesmo pedido duas vezes
    el.dialog.addEventListener('close', () => {
      if (!el.pedidoSucesso.hidden) {
        el.pedidoNome.value = '';
        el.pedidoEmail.value = '';
        el.pedidoTelefone.value = '';
        el.pedidoCpf.value = '';
        el.pedidoLogradouro.value = '';
        el.pedidoNumero.value = '';
        el.pedidoBairro.value = '';
        el.pedidoCidade.value = '';
        el.pedidoEstado.value = '';
        el.pedidoAvaliacao.reset();
        pedidoAvaliadoId = null;
        limparArquivos();
      }
    });

    if ('ResizeObserver' in window) {
      new ResizeObserver(() => renderPreview()).observe(el.stage);
    } else {
      window.addEventListener('resize', renderPreview);
    }
  }

  function lerArquivoComoBase64(file) {
    return new Promise((resolve, reject) => {
      const leitor = new FileReader();
      leitor.onload = () => resolve(String(leitor.result).split(',')[1] || '');
      leitor.onerror = () => reject(leitor.error);
      leitor.readAsDataURL(file);
    });
  }

  loadPrefs();
  bindEvents();
  update({ save: false });
  renderFiles();
  mostrarPreview();
})();