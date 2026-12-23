// Cantina e monitorias (data/campus.json), mostradas no mural de eventos,
// e as rotas do modo calouro (data/rotas-campus.json).
// Não ficam no db.json porque não mudam durante a demonstração.
const express = require('express');
const { cantina, monitorias } = require('../../data/campus.json');
const rotasDoCampus = require('../../data/rotas-campus.json');

const rotas = express.Router();

// GET /api/campus → { cantina, monitorias }
rotas.get('/', (req, res) => {
  res.json({ cantina, monitorias });
});

// GET /api/campus/rotas → caminhos da portaria até cada bloco (modo calouro)
rotas.get('/rotas', (req, res) => {
  const { _aviso, ...caminhos } = rotasDoCampus;
  res.json(caminhos);
});

module.exports = rotas;
