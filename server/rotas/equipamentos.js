// ==========================================================
// Empréstimo de equipamentos (tela Espaços, Figma 27:2148).
// Cada pedido guarda quem pediu; disponíveis = quantidade - pedidos.
// ==========================================================
const express = require('express');
const db = require('../db');

const rotas = express.Router();

// Acrescenta o número de disponíveis a cada item
function comDisponiveis(item) {
  return { ...item, disponiveis: Math.max(0, item.quantidade - item.pedidos.length) };
}

// GET /api/equipamentos → lista com { id, nome, quantidade, pedidos, disponiveis }
rotas.get('/', (req, res) => {
  res.json((db.ler().equipamentos || []).map(comDisponiveis));
});

// POST /api/equipamentos/:id/pedido → { usuario } pede um equipamento emprestado
rotas.post('/:id/pedido', (req, res) => {
  const banco = db.ler();
  const item = (banco.equipamentos || []).find((e) => e.id === req.params.id);
  if (!item) return res.status(404).json({ erro: 'Equipamento não encontrado' });

  const usuario = req.body.usuario;
  if (!usuario) return res.status(400).json({ erro: 'Informe quem está pedindo' });
  if (item.pedidos.includes(usuario)) return res.status(409).json({ erro: 'Você já pediu este equipamento' });
  if (comDisponiveis(item).disponiveis === 0) return res.status(409).json({ erro: `${item.nome} indisponível no momento` });

  item.pedidos.push(usuario);
  db.gravar(banco);

  const resposta = comDisponiveis(item);
  req.app.get('io').emit('equipamento:pedido', resposta);
  res.status(201).json(resposta);
});

module.exports = rotas;
