// ==========================================================
// Números do painel da coordenação que não dá para calcular
// a partir das reservas (ex.: conflitos evitados no mês).
// ==========================================================
const express = require('express');
const db = require('../db');

const rotas = express.Router();

// GET /api/estatisticas → { conflitosEvitadosNoMes: 12 }
rotas.get('/', (req, res) => {
  res.json(db.ler().estatisticas || {});
});

module.exports = rotas;
