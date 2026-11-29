(() => {
  'use strict';

  const PAPERS = {
    A4:     { label: 'A4',     w: 210, h: 297 },
    Carta:  { label: 'Carta',  w: 216, h: 279 },
    Oficio: { label: 'Ofício', w: 216, h: 330 },
    A3:     { label: 'A3',     w: 297, h: 420 },
  };
  const MAX_BYTES = 20 * 1024 * 1024;
  const VPX = 2;
  const PRINT_DPI = 200;
  const STORAGE_KEY = 'impressao-prefs-v1';

  const state = {
    paper: 'A4',
    orientation: 'portrait',
    margin: 10,
    scale: 100,
    color: 'color',
    accent: '#1f8a73',
    file: null,
    pdf: null,
  };

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const el = {
    fileInput: $('#file-input'),
    dropzone: $('#dropzone'),
    dzEmpty: $('#dropzone-empty'),
    dzLoading: $('#dropzone-loading'),
    dzFile: $('#dropzone-file'),
    fileName: $('#file-name'),
    fileMeta: $('#file-meta'),
    fileError: $('#file-error'),
    btnChange: $('#btn-change'),
    btnRemove: $('#btn-remove'),

    margin: $('#margin'),
    marginOut: $('#margin-out'),
    scale: $('#scale'),
    scaleOut: $('#scale-out'),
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

    btnPrint: $('#btn-print'),
    btnPrintLabel: $('#btn-print-label'),
    printAlert: $('#print-alert'),
    printArea: $('#print-area'),
    pageStyle: $('#page-style'),

    dialog: $('#pedido-dialog'),
    pedidoForm: $('#pedido-form'),
    pedidoNome: $('#pedido-nome'),
    pedidoEmail: $('#pedido-email'),
    pedidoTelefone: $('#pedido-telefone'),
    pedidoErro: $('#pedido-erro'),
    btnCancelar: $('#pedido-cancelar'),
    btnEnviar: $('#pedido-enviar'),
    pedidoSucesso: $('#pedido-sucesso'),
    pedidoSucessoTexto: $('#pedido-sucesso-texto'),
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

  function renderTexts() {
    const orientationText = state.orientation === 'portrait' ? 'Retrato' : 'Paisagem';
    const marginText = state.margin === 0 ? 'Sem margens' : `${state.margin} mm`;

    el.orientationLabel.textContent = orientationText;
    el.marginOut.textContent = `${state.margin} mm`;
    el.scaleOut.textContent = `${state.scale}%`;

    el.sumPaper.textContent = PAPERS[state.paper].label;
    el.sumOrientation.textContent = orientationText;
    el.sumMargin.textContent = marginText;
    el.sumColor.textContent = state.color === 'color' ? 'Colorido' : 'Preto e branco';
    el.sumScale.textContent = `${state.scale}%`;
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

  let loadToken = 0;

  function showDropzone(mode) {
    el.dzEmpty.hidden = mode !== 'empty';
    el.dzLoading.hidden = mode !== 'loading';
    el.dzFile.hidden = mode !== 'file';
    el.dropzone.classList.toggle('has-file', mode === 'file');
  }

  function setFileError(msg) { el.fileError.textContent = msg || ''; }

  async function handleFile(file) {
    setFileError('');
    el.printAlert.textContent = '';
    if (!file) return;

    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (!isPdf) {
      setFileError('Esse arquivo não é um PDF. Escolha um arquivo .pdf.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setFileError(`O arquivo tem ${formatBytes(file.size)}. O limite é 20 MB.`);
      return;
    }
    if (!pdfjs) {
      setFileError('Não foi possível carregar o leitor de PDF. Verifique sua conexão e recarregue a página.');
      return;
    }

    const token = ++loadToken;
    showDropzone('loading');

    try {
      const data = new Uint8Array(await file.arrayBuffer());
      const pdf = await pdfjs.getDocument({ data }).promise;
      if (token !== loadToken) { pdf.destroy(); return; }

      if (state.pdf) state.pdf.destroy();
      state.pdf = pdf;
      state.file = file;

      await renderFirstPage(pdf, token);
      if (token !== loadToken) return;

      el.fileName.textContent = file.name;
      el.fileName.title = file.name;
      const pages = pdf.numPages;
      el.fileMeta.textContent = `${pages} ${pages === 1 ? 'página' : 'páginas'} · ${formatBytes(file.size)}`;
      showDropzone('file');
    } catch (err) {
      if (token !== loadToken) return;
      console.error(err);
      const isPassword = err && err.name === 'PasswordException';
      setFileError(isPassword
        ? 'Esse PDF é protegido por senha. Remova a proteção e tente de novo.'
        : 'Não conseguimos abrir esse PDF. Ele pode estar corrompido.');
      clearFile();
    }
  }

  async function renderFirstPage(pdf, token) {
    const page = await pdf.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: Math.min(3, 900 / base.width) });

    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    if (token !== loadToken) return;

    el.docPdf.src = canvas.toDataURL('image/png');
    el.docPdf.hidden = false;
    el.docSample.hidden = true;
  }

  function clearFile() {
    loadToken++;
    if (state.pdf) state.pdf.destroy();
    state.pdf = null;
    state.file = null;
    el.docPdf.removeAttribute('src');
    el.docPdf.hidden = true;
    el.docSample.hidden = false;
    showDropzone('empty');
  }

  // Envia o pedido ao servidor e devolve o número do pedido
   async function registrarImpressao(nome, email, telefone) {
    const resposta = await fetch('/api/impressoes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome_cliente: nome,
        email_cliente: email,
        telefone_cliente: telefone,
        nome_documento: state.file.name,
        paginas: state.pdf.numPages,
        tamanho_arquivo_mb: Number((state.file.size / (1024 * 1024)).toFixed(2)),
        copias: 1,
        tamanho_papel: PAPERS[state.paper].label,
        orientacao: state.orientation === 'portrait' ? 'Retrato' : 'Paisagem',
        colorida: state.color === 'color',
        margem_mm: state.margin,
        escala: state.scale
      })
    });

    if (!resposta.ok) {
      throw new Error('O servidor respondeu com status ' + resposta.status);
    }

    const dados = await resposta.json();
    return dados.cod_pedido;
  }

  // Clique em "Imprimir agora": abre a tela de nome e e-mail
  function abrirPedido() {
    el.printAlert.textContent = '';

    if (!state.pdf) {
      el.printAlert.textContent = 'Selecione um PDF antes de imprimir.';
      el.dropzone.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.dropzone.focus({ preventScroll: true });
      return;
    }

    el.pedidoErro.textContent = '';
    el.pedidoForm.hidden = false;
    el.pedidoSucesso.hidden = true;
    el.dialog.showModal();
    el.pedidoNome.focus();
  }

  // Envio do formulário de nome e e-mail
  async function enviarPedido(e) {
    e.preventDefault();
    el.pedidoErro.textContent = '';

    const nome = el.pedidoNome.value.trim();
    const email = el.pedidoEmail.value.trim();
    const telefone = el.pedidoTelefone.value.trim();

    if (nome.length < 2) {
      el.pedidoErro.textContent = 'Informe o seu nome.';
      el.pedidoNome.focus();
      return;
    }
    if (!email || !el.pedidoEmail.checkValidity()) {
      el.pedidoErro.textContent = 'Informe um e-mail válido.';
      el.pedidoEmail.focus();
      return;
    }
    if (telefone.replace(/\D/g, '').length < 10) {
      el.pedidoErro.textContent = 'Informe um telefone válido, com DDD.';
      el.pedidoTelefone.focus();
      return;
    }

    el.btnEnviar.disabled = true;
    el.btnEnviar.textContent = 'Enviando…';

    try {
      const codPedido = await registrarImpressao(nome, email, telefone);

      el.pedidoSucessoTexto.textContent =
        `Seu pedido #${codPedido} foi enviado à papelaria. Guarde esse número para acompanhar a sua impressão.`;
      el.pedidoForm.hidden = true;
      el.pedidoSucesso.hidden = false;
      el.btnFechar.focus();
    } catch (err) {
      console.error('Erro ao enviar o pedido:', err);
      el.pedidoErro.textContent = 'Não foi possível enviar o pedido à papelaria. Tente novamente.';
    } finally {
      el.btnEnviar.disabled = false;
      el.btnEnviar.textContent = 'Enviar pedido';
    }
  }

  // Impressão pelo navegador (não é mais chamada ao clicar em "Imprimir agora").
  // Para voltar a abrir a janela de impressão do navegador, chame imprimirNoNavegador().
  async function imprimirNoNavegador() {
    if (!state.pdf) return;

    const pdf = state.pdf;
    const { w, h } = getDims();
    const m = state.margin;
    const boxW = w - 2 * m;
    const boxH = h - 2 * m - 0.5;
    const s = state.scale / 100;
    const targetPx = (boxW / 25.4) * PRINT_DPI * Math.max(1, s);

    el.btnPrint.disabled = true;
    el.btnPrintLabel.textContent = 'Preparando…';

    try {
      el.pageStyle.textContent = `@page { size: ${w}mm ${h}mm; margin: ${m}mm; }`;
      el.printArea.innerHTML = '';
      el.printArea.classList.toggle('is-gray', state.color === 'gray');

      const imgs = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        el.btnPrintLabel.textContent = `Preparando ${i}/${pdf.numPages}…`;

        const page = await pdf.getPage(i);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(4, targetPx / base.width) });

        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;

        const box = document.createElement('div');
        box.className = 'print-page';
        box.style.width = `${boxW}mm`;
        box.style.height = `${boxH}mm`;

        const img = new Image();
        img.alt = '';
        img.src = canvas.toDataURL('image/jpeg', 0.92);
        img.style.transform = `scale(${s})`;

        box.appendChild(img);
        el.printArea.appendChild(box);
        imgs.push(img);
        page.cleanup();
      }

      await Promise.all(imgs.map((img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve())));
      window.print();
    } catch (err) {
      console.error(err);
      el.printAlert.textContent = 'Algo deu errado ao preparar a impressão. Tente novamente.';
    } finally {
      el.btnPrint.disabled = false;
      el.btnPrintLabel.textContent = 'Imprimir agora';
    }
  }

  window.addEventListener('afterprint', () => {
    el.printArea.innerHTML = '';
  });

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
      if (!state.file) el.fileInput.click();
    });
    el.dropzone.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target === el.dropzone) {
        e.preventDefault();
        el.fileInput.click();
      }
    });
    el.fileInput.addEventListener('change', () => {
      const file = el.fileInput.files && el.fileInput.files[0];
      el.fileInput.value = '';
      handleFile(file);
    });

    el.btnChange.addEventListener('click', (e) => {
      e.stopPropagation();
      el.fileInput.click();
    });
    el.btnRemove.addEventListener('click', (e) => {
      e.stopPropagation();
      setFileError('');
      clearFile();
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
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      handleFile(file);
    });

    window.addEventListener('dragover', (e) => e.preventDefault());
    window.addEventListener('drop', (e) => e.preventDefault());

    el.pedidoTelefone.addEventListener('input', () => {
      const d = el.pedidoTelefone.value.replace(/\D/g, '').slice(0, 11);
      let t = d;
      if (d.length > 10) t = `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
      else if (d.length > 6) t = `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
      else if (d.length > 2) t = `(${d.slice(0, 2)}) ${d.slice(2)}`;
      else if (d.length > 0) t = `(${d}`;
      el.pedidoTelefone.value = t;
    });

    el.btnPrint.addEventListener('click', abrirPedido);
    el.pedidoForm.addEventListener('submit', enviarPedido);
    el.btnCancelar.addEventListener('click', () => el.dialog.close());
    el.btnFechar.addEventListener('click', () => el.dialog.close());

    // Depois de um pedido enviado, limpa o arquivo para não enviar o mesmo pedido duas vezes
    el.dialog.addEventListener('close', () => {
      if (!el.pedidoSucesso.hidden) {
        el.pedidoNome.value = '';
        el.pedidoEmail.value = '';
        el.pedidoTelefone.value = '';
        clearFile();
      }
    });

    if ('ResizeObserver' in window) {
      new ResizeObserver(() => renderPreview()).observe(el.stage);
    } else {
      window.addEventListener('resize', renderPreview);
    }
  }

  loadPrefs();
  bindEvents();
  update({ save: false });
})();