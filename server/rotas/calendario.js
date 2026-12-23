// Calendário acadêmico (data/calendario.json).
// Não fica no db.json porque não muda durante a demonstração.
const express = require('express');
const calendario = require('../../data/calendario.json').calendario;

const rotas = express.Router();

// GET /api/calendario → [{ id, titulo, inicio, fim, tipo }, ...]
rotas.get('/', (req, res) => {
  res.json(calendario);
});

module.exports = rotas;
