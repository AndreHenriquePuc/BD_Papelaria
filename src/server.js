require('dotenv').config();

const app = require('./app');
const db = require('./db/conexao');

const porta = process.env.PORT || 3000;

db.getConnection()
  .then((conexao) => {
    console.log('Banco conectado');
    conexao.release();
  })
  .catch((err) => console.error('Erro ao conectar no banco:', err.message));

app.listen(porta, () => {
  console.log('Servidor rodando em http://localhost:' + porta);
});