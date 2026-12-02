const db = require('../db/conexao');

exports.listar = async (req, res) => {
  try {
    const [linhas] = await db.query(
      `SELECT c.id_categoria, c.nome_categoria, c.descricao
         FROM Categoria_Servico c
        WHERE EXISTS (SELECT 1 FROM Classifica cl
                       WHERE cl.fk_Categoria_Servico_id_categoria = c.id_categoria)
        ORDER BY c.id_categoria`
    );
    res.json(linhas);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao buscar os serviços' });
  }
};
