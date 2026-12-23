// ==========================================================
// Rotas do mural de eventos: listar e se inscrever.
// ==========================================================
const express = require('express');
const db = require('../db');

const rotas = express.Router();

// Total de inscritos = inscrições de fora da demo + perfis inscritos na demo
function totalInscritos(evento) {
  return (evento.inscritosAntes || 0) + evento.inscritos.length;
}

// GET /api/eventos → por data
rotas.get('/', (req, res) => {
  const eventos = [...db.ler().eventos]
    .sort((a, b) => a.data.localeCompare(b.data))
    .map((e) => ({ ...e, totalInscritos: totalInscritos(e) }));
  res.json(eventos);
});

// POST /api/eventos/1/inscricao  { usuario: "aluno" }
rotas.post('/:id/inscricao', (req, res) => {
  const banco = db.ler();
  const evento = banco.eventos.find((e) => e.id === Number(req.params.id));
  if (!evento) return res.status(404).json({ erro: 'Evento não encontrado' });

  const usuario = (req.body || {}).usuario;
  if (!usuario) return res.status(400).json({ erro: 'Informe quem está se inscrevendo' });
  if (evento.inscritos.includes(usuario)) return res.status(409).json({ erro: 'Você já está inscrito neste evento' });
  if (totalInscritos(evento) >= evento.vagas) return res.status(409).json({ erro: 'Não há mais vagas neste evento' });

  evento.inscritos.push(usuario);
  db.gravar(banco);
  res.status(201).json({ ...evento, totalInscritos: totalInscritos(evento) });
});

// DELETE /api/eventos/1/inscricao  { usuario: "aluno" } → cancela a inscrição
rotas.delete('/:id/inscricao', (req, res) => {
  const banco = db.ler();
  const evento = banco.eventos.find((e) => e.id === Number(req.params.id));
  if (!evento) return res.status(404).json({ erro: 'Evento não encontrado' });

  const usuario = (req.body || {}).usuario;
  if (!evento.inscritos.includes(usuario)) return res.status(404).json({ erro: 'Você não está inscrito neste evento' });

  evento.inscritos = evento.inscritos.filter((id) => id !== usuario);
  db.gravar(banco);
  res.json({ ...evento, totalInscritos: totalInscritos(evento) });
});

module.exports = rotas;
