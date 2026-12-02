const fs = require('fs/promises');
const path = require('path');

const ARQUIVO_DETALHES = path.join(__dirname, '..', 'dados', 'detalhes.json');
let fila = Promise.resolve();

async function lerDetalhes() {
  try {
    return JSON.parse(await fs.readFile(ARQUIVO_DETALHES, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return {};
    throw err;
  }
}

function salvarDetalhes(codPedido, detalhes) {
  const tarefa = fila.catch(() => {}).then(async () => {
    const todos = await lerDetalhes();
    todos[codPedido] = detalhes;
    await fs.mkdir(path.dirname(ARQUIVO_DETALHES), { recursive: true });
    await fs.writeFile(ARQUIVO_DETALHES, JSON.stringify(todos, null, 2));
  });
  fila = tarefa;
  return tarefa;
}

module.exports = { lerDetalhes, salvarDetalhes };
