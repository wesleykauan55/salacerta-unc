// Rotas de usuários: os 3 perfis de demonstração (aluno, professor, coordenador).
// Não existe autenticação: o login só escolhe um destes perfis.
const express = require('express');
const db = require('../db');

const rotas = express.Router();

// GET /api/usuarios → lista os perfis
rotas.get('/', (req, res) => {
  res.json(db.ler().usuarios);
});

// GET /api/usuarios/:id → um perfil (ex.: /api/usuarios/aluno)
rotas.get('/:id', (req, res) => {
  const usuario = db.ler().usuarios.find((u) => u.id === req.params.id);
  if (!usuario) {
    return res.status(404).json({ erro: 'Matrícula não encontrada' });
  }
  res.json(usuario);
});

module.exports = rotas;
