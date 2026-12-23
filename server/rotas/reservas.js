// ==========================================================
// Rotas de reservas: listar, sugerir sala, criar, alterar e check-in.
// Depois de gravar, avisamos todos os aparelhos pelo Socket.IO.
// ==========================================================
const express = require('express');
const db = require('../db');
const regras = require('../regras');

const rotas = express.Router();

// Data/hora do relógio da demonstração (data/demo.json)
const { agora } = require('../relogio');

// Próximo id de uma lista (maior id + 1)
function proximoId(lista) {
  return lista.reduce((maior, item) => Math.max(maior, item.id), 0) + 1;
}

// Lê do corpo da requisição os campos do pedido de sala
function lerPedido(corpo) {
  return {
    data: corpo.data,
    inicio: corpo.inicio,
    fim: corpo.fim,
    alunos: Number(corpo.alunos),
    recursos: corpo.recursos || [],
  };
}

// Quem está pedindo: o perfil escolhido no login vem no corpo como "usuario".
// Sem "usuario" (ex.: teste pelo terminal) vale como coordenação.
// Não é segurança de verdade: é demonstração, sem senha.
function quemPediu(banco, corpo) {
  return banco.usuarios.find((u) => u.id === (corpo.usuario || 'coordenador'));
}

// Resposta 409 padrão: quem ocupa a sala + salas alternativas no mesmo horário.
// "motivo" é o problema da sala (manutenção, capacidade ou recursos), se houver.
function responderConflito(res, banco, pedido, conflito, motivo = null) {
  const sala = banco.salas.find((s) => s.id === pedido.sala);

  // Mais um conflito evitado pelo sistema (aparece no painel da coordenação)
  banco.estatisticas = banco.estatisticas || {};
  banco.estatisticas.conflitosEvitadosNoMes = (banco.estatisticas.conflitosEvitadosNoMes || 0) + 1;
  db.gravar(banco);

  const erro = conflito ? 'Esta sala já está reservada' : motivo;
  return res.status(409).json({
    erro,
    conflitoCom: conflito,
    sala,
    alternativas: regras.sugerirSalas(banco, pedido),
  });
}

// GET /api/reservas?data=2026-12-02 → reservas do dia (sem data: todas)
rotas.get('/', (req, res) => {
  let reservas = db.ler().reservas;
  if (req.query.data) reservas = reservas.filter((r) => r.data === req.query.data);
  reservas.sort((a, b) => (a.data + a.inicio).localeCompare(b.data + b.inicio));
  res.json(reservas);
});

// POST /api/reservas/sugestoes → as 3 melhores salas para o pedido
rotas.post('/sugestoes', (req, res) => {
  const pedido = lerPedido(req.body);
  const erro = regras.validarPedido(pedido);
  if (erro) return res.status(400).json({ erro });

  res.json(regras.sugerirSalas(db.ler(), pedido));
});

// POST /api/reservas → cria a reserva (409 se a sala estiver ocupada ou em manutenção)
rotas.post('/', (req, res) => {
  const banco = db.ler();
  const pedido = { ...lerPedido(req.body), sala: req.body.sala };

  const erro = regras.validarPedido(pedido);
  if (erro) return res.status(400).json({ erro });
  if (!req.body.disciplina || !req.body.turma) {
    return res.status(400).json({ erro: 'Informe a disciplina e a turma' });
  }

  const sala = banco.salas.find((s) => s.id === pedido.sala);
  if (!sala) return res.status(404).json({ erro: 'Sala não encontrada' });

  // Quem pode reservar (CLAUDE.md → "Regras de negócio"):
  // coordenação reserva qualquer sala; professor reserva sala livre para ele mesmo;
  // aluno reserva só sala de estudo.
  const usuario = quemPediu(banco, req.body);
  if (!usuario) return res.status(400).json({ erro: 'Perfil desconhecido' });
  if (usuario.perfil === 'aluno' && sala.tipo !== 'Sala de estudo') {
    return res.status(403).json({ erro: 'Alunos só podem reservar salas de estudo' });
  }

  // Mesma validação para todos: conflito, manutenção, capacidade e recursos
  const conflito = regras.acharConflito(banco.reservas, pedido);
  const motivo = regras.problemaDaSala(sala, pedido);
  if (conflito || motivo) return responderConflito(res, banco, pedido, conflito, motivo);

  // Sem professor no formulário: usa o da última aula da mesma disciplina e turma
  const aulaAnterior = banco.reservas.find(
    (r) => r.disciplina === req.body.disciplina && r.turma === req.body.turma
  );

  const reserva = {
    id: proximoId(banco.reservas),
    data: pedido.data,
    inicio: pedido.inicio,
    fim: pedido.fim,
    sala: pedido.sala,
    disciplina: req.body.disciplina,
    turma: req.body.turma,
    // Professor e aluno reservam sempre no próprio nome
    professor: usuario.perfil !== 'coordenador'
      ? usuario.nome
      : req.body.professor || (aulaAnterior ? aulaAnterior.professor : ''),
    alunos: pedido.alunos,
    checkin: false,
    status: 'ativa',
    criadoEm: agora(),
  };

  banco.reservas.push(reserva);
  db.gravar(banco);

  req.app.get('io').emit('reserva:criada', reserva);
  res.status(201).json(reserva);
});

// PATCH /api/reservas/:id → muda sala e/ou horário (gera aviso "Sala alterada")
// Corpo: { usuario, sala?, data?, inicio?, fim?, recursos?, mensagem? }
// ou { usuario: 'coordenador', desfazer: true } para voltar à sala anterior.
rotas.patch('/:id', (req, res) => {
  const banco = db.ler();
  const reserva = banco.reservas.find((r) => r.id === Number(req.params.id));
  if (!reserva) return res.status(404).json({ erro: 'Reserva não encontrada' });

  // Quem pode mudar (CLAUDE.md → "Regras de negócio"):
  // coordenação muda e desfaz qualquer reserva; professor muda só as próprias aulas,
  // sem aprovação; aluno não muda.
  const usuario = quemPediu(banco, req.body);
  if (!usuario) return res.status(400).json({ erro: 'Perfil desconhecido' });
  if (usuario.perfil === 'aluno') {
    return res.status(403).json({ erro: 'Alunos não podem alterar reservas' });
  }
  if (usuario.perfil === 'professor' && reserva.professor !== usuario.nome) {
    return res.status(403).json({ erro: 'Você só pode mudar a sala das suas próprias aulas' });
  }

  const desfazer = req.body.desfazer === true;
  if (desfazer && usuario.perfil !== 'coordenador') {
    return res.status(403).json({ erro: 'Só a coordenação pode desfazer uma alteração' });
  }
  if (desfazer && !reserva.salaAnterior) {
    return res.status(400).json({ erro: 'Esta reserva não tem alteração para desfazer' });
  }

  // O que não veio no corpo continua como estava
  const novo = {
    sala: desfazer ? reserva.salaAnterior : req.body.sala || reserva.sala,
    data: req.body.data || reserva.data,
    inicio: req.body.inicio || reserva.inicio,
    fim: req.body.fim || reserva.fim,
    alunos: reserva.alunos,
    recursos: req.body.recursos || [],
  };

  const erro = regras.validarPedido(novo);
  if (erro) return res.status(400).json({ erro });

  const sala = banco.salas.find((s) => s.id === novo.sala);
  if (!sala) return res.status(404).json({ erro: 'Sala não encontrada' });

  // Mesma validação da criação. Os problemas da sala só contam se a sala mudou.
  const conflito = regras.acharConflito(banco.reservas, novo, reserva.id);
  const motivo = novo.sala !== reserva.sala ? regras.problemaDaSala(sala, novo) : null;
  if (conflito || motivo) return responderConflito(res, banco, novo, conflito, motivo);

  const salaAnterior = reserva.sala;
  Object.assign(reserva, { sala: novo.sala, data: novo.data, inicio: novo.inicio, fim: novo.fim });

  let aviso = null;
  if (novo.sala !== salaAnterior) {
    let texto;
    if (desfazer) {
      // Voltou para a sala original: a reserva deixa de ser "realocada"
      delete reserva.salaAnterior;
      delete reserva.observacao;
      delete reserva.alteradoPor;
      texto = `${reserva.disciplina} (${reserva.inicio}–${reserva.fim}) voltou para a ${reserva.sala}.`;
    } else {
      reserva.observacao = `Realocada de ${salaAnterior}`;
      reserva.salaAnterior = salaAnterior;
      // Quem mudou e quando: a coordenação é informada quando foi um professor
      reserva.alteradoPor = { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil };
      reserva.alteradoEm = agora();
      // O professor pode mandar a própria mensagem (tela "Avisar turma")
      texto = req.body.mensagem || `${reserva.disciplina} (${reserva.inicio}–${reserva.fim}) mudou de ${salaAnterior} para ${reserva.sala}.`;
    }

    aviso = {
      id: proximoId(banco.avisos),
      tipo: 'sala-alterada',
      titulo: 'Sala alterada',
      texto,
      disciplina: reserva.disciplina,
      turma: reserva.turma,
      reserva: reserva.id,
      criadoEm: agora(),
      lidoPor: [],
    };
    banco.avisos.push(aviso);
  }

  db.gravar(banco);

  const io = req.app.get('io');
  io.emit('reserva:alterada', { reserva, salaAnterior });
  if (aviso) io.emit('aviso:novo', aviso);

  res.json(reserva);
});

// POST /api/reservas/:id/checkin → professor confirma que está na sala
rotas.post('/:id/checkin', (req, res) => {
  const banco = db.ler();
  const reserva = banco.reservas.find((r) => r.id === Number(req.params.id));
  if (!reserva) return res.status(404).json({ erro: 'Reserva não encontrada' });

  reserva.checkin = true;
  reserva.checkinEm = agora();
  db.gravar(banco);

  res.json(reserva);
});

module.exports = rotas;
