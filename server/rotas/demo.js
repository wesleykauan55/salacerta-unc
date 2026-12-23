// ==========================================================
// Rotas da demonstração: relógio fixo e "Restaurar demonstração".
// ==========================================================
const express = require('express');
const db = require('../db');
const { agora } = require('../relogio');

const rotas = express.Router();

// GET /api/demo → { agora: "2026-12-02T07:05" }
rotas.get('/', (req, res) => {
  res.json({ agora: agora() });
});

// POST /api/demo/restaurar → zera o db.json e avisa todos os aparelhos
rotas.post('/restaurar', (req, res) => {
  db.restaurar();
  req.app.get('io').emit('demo:restaurada');
  res.json({ ok: true });
});

module.exports = rotas;
