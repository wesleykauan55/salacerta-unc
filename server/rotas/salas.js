// ==========================================================
// Rotas de salas: lista e página de uma sala (com a agenda do dia).
// ==========================================================
const express = require('express');
const db = require('../db');
const { hoje, agora } = require('../relogio');
const { RECURSOS } = require('../regras');

const rotas = express.Router();

// GET /api/salas?bloco=G → lista de salas (filtro de bloco opcional)
rotas.get('/', (req, res) => {
  let salas = db.ler().salas;
  if (req.query.bloco) salas = salas.filter((s) => s.bloco === req.query.bloco.toUpperCase());
  res.json(salas);
});

// GET /api/salas/G-108?data=2026-12-02 → sala + reservas do dia (padrão: hoje da demonstração)
rotas.get('/:id', (req, res) => {
  const banco = db.ler();
  const sala = banco.salas.find((s) => s.id === req.params.id);
  if (!sala) return res.status(404).json({ erro: 'Sala não encontrada' });

  const data = req.query.data || hoje();
  // Inclui as aulas que saíram desta sala (salaAnterior), para mostrar "Realocada para G-108"
  const agenda = banco.reservas
    .filter((r) => r.data === data && (r.sala === sala.id || r.salaAnterior === sala.id))
    .sort((a, b) => a.inicio.localeCompare(b.inicio));

  res.json({ ...sala, data, agenda });
});

// PATCH /api/salas/B-204/problema  { recurso: "projetor", descricao: "Projetor não liga" }
// Feito pelo QR da porta: o recurso fica indisponível (a sugestão de sala já respeita isso)
// e a coordenação recebe o alerta na hora (evento sala:problema).
rotas.patch('/:id/problema', (req, res) => {
  const banco = db.ler();
  const sala = banco.salas.find((s) => s.id === req.params.id);
  if (!sala) return res.status(404).json({ erro: 'Sala não encontrada' });

  const { recurso, descricao } = req.body || {};
  if (!descricao || !descricao.trim()) {
    return res.status(400).json({ erro: 'Descreva o problema' });
  }
  if (recurso && !RECURSOS.includes(recurso)) {
    return res.status(400).json({ erro: 'Recurso desconhecido. Use: ' + RECURSOS.join(', ') });
  }

  sala.problema = { recurso: recurso || null, descricao: descricao.trim(), origem: 'QR', reportadoEm: agora() };
  db.gravar(banco);

  req.app.get('io').emit('sala:problema', sala);
  res.json(sala);
});

module.exports = rotas;
