const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const routes = require('./routes');

const app = express();
app.use(express.json({ limit: '300mb' }));

const paginas = [
  'Admin  - Papelaria',
  'Histórico - Papelaria',
  'Home - Papelaria',
  'Impressão - Papelaria'
];

paginas.forEach((pasta) => {
  app.use('/' + encodeURIComponent(pasta), express.static(path.join(__dirname, pasta)));
});

app.get('/', (req, res) => {
  res.redirect('/' + encodeURIComponent('Home - Papelaria') + '/home.html');
});

app.use('/api', routes);

module.exports = app;
