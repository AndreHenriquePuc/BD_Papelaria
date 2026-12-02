const fs = require('fs/promises');
const path = require('path');

const ARQUIVOS_PEDIDOS = path.join(__dirname, '..', 'dados', 'arquivos');

async function salvarArquivosPedido(codPedido, arquivos) {
  const pasta = path.join(ARQUIVOS_PEDIDOS, String(codPedido));
  await fs.mkdir(pasta, { recursive: true });
  const nomesArquivos = [];

  for (let i = 0; i < arquivos.length; i++) {
    const arquivo = arquivos[i];
    const extensao = path.extname(arquivo.nome_documento).slice(0, 10);
    const nomeSeguro = `${i + 1}-${path.basename(arquivo.nome_documento, extensao).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80)}${extensao}`;

    if (arquivo.conteudo_base64) {
      await fs.writeFile(path.join(pasta, nomeSeguro), Buffer.from(arquivo.conteudo_base64, 'base64'));
    }
    nomesArquivos.push(nomeSeguro);
  }

  return nomesArquivos;
}

async function encontrarArquivo(codPedido, indice) {
  const pasta = path.join(ARQUIVOS_PEDIDOS, String(codPedido));
  const arquivos = await fs.readdir(pasta);
  const arquivo = arquivos.find((nome) => nome.startsWith((indice + 1) + '-'));
  return arquivo ? path.join(pasta, arquivo) : null;
}

module.exports = { salvarArquivosPedido, encontrarArquivo };
