const express = require('express');
const authRoutes = require('./authRoutes');
const servicosRoutes = require('./servicosRoutes');
const impressoesRoutes = require('./impressoesRoutes');

const router = express.Router();

router.use(authRoutes);
router.use(servicosRoutes);
router.use(impressoesRoutes);

module.exports = router;
