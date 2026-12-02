const express = require('express');
const servicosController = require('../controllers/servicosController');

const router = express.Router();

router.get('/servicos', servicosController.listar);

module.exports = router;
