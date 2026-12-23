// ==========================================================
// Avaliar sala (Figma 27:2274): o aluno dá nota para limpeza,
// temperatura e carteiras e marca o que pode melhorar.
// ==========================================================
const express = require('express');
const db = require('../db');
const { agora } = require('../relogio');

const rotas = express.Router();

const CRITERIOS = ['limpeza', 'temperatura', 'carteiras'];
const MELHORIAS = ['Ar-cond. fraco', 'Faltam tomadas', 'Barulho'];

// GET /api/avaliacoes?reserva=1 → avaliações (de uma aula, se pedir)
rotas.get('/', (req, res) => {
  let avaliacoes = db.ler().avaliacoes || [];
  if (req.query.reserva) avaliacoes = avaliacoes.filter((a) => a.reserva === Number(req.query.reserva));
  res.json(avaliacoes);
});

// POST /api/avaliacoes → { usuario, reserva, notas: { limpeza, temperatura, carteiras }, melhorar: [] }
rotas.post('/', (req, res) => {
  const banco = db.ler();
  const { usuario, notas = {}, melhorar = [] } = req.body;

  const reserva = banco.reservas.find((r) => r.id === Number(req.body.reserva));
  if (!reserva) return res.status(404).json({ erro: 'Aula não encontrada' });
  if (!usuario) return res.status(400).json({ erro: 'Informe quem está avaliando' });

  // Cada critério precisa de uma nota de 1 a 5
  const semNota = CRITERIOS.filter((c) => !Number.isInteger(notas[c]) || notas[c] < 1 || notas[c] > 5);
  if (semNota.length) return res.status(400).json({ erro: `Dê uma nota de 1 a 5 para: ${semNota.join(', ')}` });
  if (!Array.isArray(melhorar) || melhorar.some((m) => !MELHORIAS.includes(m))) {
    return res.status(400).json({ erro: 'Opção de melhoria desconhecida' });
  }

  banco.avaliacoes = banco.avaliacoes || [];
  if (banco.avaliacoes.some((a) => a.reserva === reserva.id && a.usuario === usuario)) {
    return res.status(409).json({ erro: 'Você já avaliou esta aula' });
  }

  const avaliacao = {
    id: banco.avaliacoes.reduce((maior, a) => Math.max(maior, a.id), 0) + 1,
    reserva: reserva.id,
    sala: reserva.sala,
    usuario,
    notas: { limpeza: notas.limpeza, temperatura: notas.temperatura, carteiras: notas.carteiras },
    melhorar,
    criadoEm: agora(),
  };
  banco.avaliacoes.push(avaliacao);
  db.gravar(banco);

  res.status(201).json(avaliacao);
});

module.exports = rotas;
