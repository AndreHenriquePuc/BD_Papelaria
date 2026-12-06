const express = require('express');
const impressoesController = require('../controllers/impressoesController');
const { verificarAdmin } = require('../seguranca');

const router = express.Router();

router.post('/impressoes', impressoesController.criar);
router.get('/impressoes', verificarAdmin, impressoesController.listar);
router.patch('/impressoes/:codPedido/pagamento', verificarAdmin, impressoesController.atualizarPagamento);
router.get('/impressoes/:codPedido/arquivo/:indice', verificarAdmin, impressoesController.baixarArquivo);
router.post('/impressoes/:codPedido/avaliacao', impressoesController.avaliar);
router.get('/impressoes/:codPedido/entrega/novo', verificarAdmin, impressoesController.iniciarEntrega);
router.post('/impressoes/:codPedido/entrega', verificarAdmin, impressoesController.validarEntrega);
router.post('/impressoes/:codPedido/pronto', verificarAdmin, impressoesController.avisarPedidoPronto);

module.exports = router;
