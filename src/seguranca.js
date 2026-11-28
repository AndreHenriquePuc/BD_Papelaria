const crypto = require('crypto');

const sessoes = new Map();

function gerarHash(senha) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(senha, salt, 64).toString('hex');
  return salt + ':' + hash;
}

function conferirSenha(senha, armazenado) {
  const [salt, hash] = armazenado.split(':');
  const hashTeste = crypto.scryptSync(senha, salt, 64);
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), hashTeste);
}

function criarSessao(admin) {
  const token = crypto.randomBytes(32).toString('hex');
  sessoes.set(token, {
    id: admin.Id_Funcionario,
    usuario: admin.usuario,
    expira: Date.now() + 2 * 60 * 60 * 1000
  });
  return token;
}

function verificarAdmin(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  const sessao = sessoes.get(token);

  if (!sessao || sessao.expira < Date.now()) {
    sessoes.delete(token);
    return res.status(401).json({ erro: 'Não autorizado' });
  }

  req.admin = sessao;
  next();
}

module.exports = { gerarHash, conferirSenha, criarSessao, verificarAdmin };