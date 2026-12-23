// ==========================================================
// Achados e perdidos (tela Avaliar sala, Figma 27:2274).
// Quem acha um objeto registra aqui e entrega na secretaria.
// ==========================================================
const express = require('express');
const db = require('../db');
const { agora } = require('../relogio');

const rotas = express.Router();

// GET /api/achados → objetos encontrados, do mais novo para o mais antigo
rotas.get('/', (req, res) => {
  const achados = [...(db.ler().achados || [])];
  achados.sort((a, b) => b.encontradoEm.localeCompare(a.encontradoEm));
  res.json(achados);
});

// POST /api/achados → { objeto, sala?, usuario } registra um objeto encontrado
rotas.post('/', (req, res) => {
  const objeto = String(req.body.objeto || '').trim();
  if (!objeto) return res.status(400).json({ erro: 'Diga qual objeto você encontrou' });
  if (objeto.length > 60) return res.status(400).json({ erro: 'Use no máximo 60 caracteres' });

  const banco = db.ler();
  banco.achados = banco.achados || [];
  const achado = {
    id: banco.achados.reduce((maior, a) => Math.max(maior, a.id), 0) + 1,
    objeto,
    encontradoEm: agora(),
    local: 'na secretaria',
    sala: req.body.sala || null,
    registradoPor: req.body.usuario || null,
  };
  banco.achados.push(achado);
  db.gravar(banco);

  req.app.get('io').emit('achado:novo', achado);
  res.status(201).json(achado);
});

module.exports = rotas;
