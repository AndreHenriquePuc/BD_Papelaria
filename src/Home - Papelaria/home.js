// Prévia interativa: cada clique no chip troca orientação e cor da folha
const sheet = document.getElementById('sheet');
const chipText = document.getElementById('chipText');
const chip = document.getElementById('chip');

const estados = [
  { landscape: false, bw: false, texto: 'A4 · Retrato · Colorido' },
  { landscape: true,  bw: false, texto: 'A4 · Paisagem · Colorido' },
  { landscape: true,  bw: true,  texto: 'A4 · Paisagem · Preto e branco' },
  { landscape: false, bw: true,  texto: 'A4 · Retrato · Preto e branco' },
];
let atual = 0;

chip.addEventListener('click', () => {
  atual = (atual + 1) % estados.length;
  const e = estados[atual];
  sheet.classList.toggle('landscape', e.landscape);
  sheet.classList.toggle('bw', e.bw);
  chipText.textContent = e.texto;
});

// Botões "Configurar minha impressão": aviso simples (funcionalidade não incluída)
document.querySelectorAll('.btn').forEach(btn => {
  btn.addEventListener('click', ev => {
    ev.preventDefault();
    alert('Aqui começaria o envio do PDF. Esta etapa ainda não foi implementada.');
  });
});
