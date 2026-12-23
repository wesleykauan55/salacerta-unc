// ==========================================================
// Rotas de avisos: listar e criar (aula cancelada, atraso, sala alterada, alerta geral).
// ==========================================================
const express = require('express');
const db = require('../db');
const { agora } = require('../relogio');

const rotas = express.Router();
const TIPOS = ['atraso', 'cancelada', 'sala-alterada', 'alerta-geral'];

// GET /api/avisos → do mais novo para o mais antigo
rotas.get('/', (req, res) => {
  const avisos = [...db.ler().avisos].sort((a, b) =>
    b.criadoEm.localeCompare(a.criadoEm) || b.id - a.id);
  res.json(avisos);
});

// POST /api/avisos  { tipo, titulo, texto, disciplina?, turma?, reserva?, minutos? }
rotas.post('/', (req, res) => {
  const { tipo, titulo, texto = '', disciplina, turma = null, reserva, minutos } = req.body || {};
  if (!TIPOS.includes(tipo)) {
    return res.status(400).json({ erro: 'Tipo de aviso desconhecido. Use: ' + TIPOS.join(', ') });
  }
  if (!titulo) return res.status(400).json({ erro: 'Informe o título do aviso' });

  const banco = db.ler();
  const aviso = {
    id: banco.avisos.reduce((maior, a) => Math.max(maior, a.id), 0) + 1,
    tipo, titulo, texto, disciplina, turma, reserva, minutos,
    criadoEm: agora(),
    lidoPor: [],
  };
  banco.avisos.push(aviso);

  // "Aula cancelada" ligada a uma reserva cancela a aula de verdade
  const cancelada = tipo === 'cancelada' && banco.reservas.find((r) => r.id === reserva);
  if (cancelada) cancelada.status = 'cancelada';
  db.gravar(banco);

  const io = req.app.get('io');
  if (cancelada) io.emit('reserva:alterada', { reserva: cancelada, salaAnterior: null });
  io.emit('aviso:novo', aviso);
  res.status(201).json(aviso);
});

module.exports = rotas;
