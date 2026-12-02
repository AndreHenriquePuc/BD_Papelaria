const { conferirSenha, criarSessao } = require('../seguranca');

exports.login = (req, res) => {
  const { usuario, senha } = req.body;
  const usuarioOk = usuario === process.env.ADMIN_USUARIO;
  const senhaOk = usuarioOk && conferirSenha(senha || '', process.env.ADMIN_SENHA_HASH);

  if (!senhaOk) {
    return res.status(401).json({ erro: 'Usuário ou senha inválidos' });
  }

  res.json({ token: criarSessao({ Id_Funcionario: null, usuario }) });
};
