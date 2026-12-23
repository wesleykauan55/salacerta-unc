// ==========================================================
// Painel de ocupação (Figma 27:1114): mapa de calor por dia e
// horário, salas mais usadas e números do mês.
// O histórico vem de data/ocupacao.json (não muda na demonstração).
// ==========================================================
const express = require('express');
const { meses } = require('../../data/ocupacao.json');
const { agora } = require('../relogio');

const rotas = express.Router();

// Mês anterior ao do relógio da demonstração: "2026-12-02T07:05" → "2026-11"
function mesAnterior() {
  const [ano, mes] = agora().slice(0, 7).split('-').map(Number);
  return mes === 1 ? `${ano - 1}-12` : `${ano}-${String(mes - 1).padStart(2, '0')}`;
}

// GET /api/ocupacao?mes=2026-11 → dados do mês (sem "mes": o último mês fechado)
rotas.get('/', (req, res) => {
  const mes = req.query.mes || mesAnterior();
  if (!meses[mes]) return res.status(404).json({ erro: `Sem dados de ocupação para ${mes}` });
  res.json({ mes, ...meses[mes] });
});

module.exports = rotas;
