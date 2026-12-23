// Horários fixos das aulas (data/horarios.json).
// Não ficam no db.json porque não mudam durante a demonstração.
const express = require('express');
const horarios = require('../../data/horarios.json').horarios;

const rotas = express.Router();

// GET /api/horarios → [{ id, turno, inicio, fim }, ...]
rotas.get('/', (req, res) => {
  res.json(horarios);
});

module.exports = rotas;
