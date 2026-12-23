// ==========================================================
// Regras de negócio das reservas (CLAUDE.md → "Regras de negócio").
// Não mudar sem combinar com a equipe.
//
// Conflito: duas reservas na mesma sala, no mesmo dia,
//           com horários que se sobrepõem.
//
// Sugestão de sala:
//   1. Salas sem reserva no dia e horário pedidos.
//   2. Tirar as com capacidade menor que o nº de alunos
//      e as sem os recursos pedidos.
//   3. Tirar as em manutenção.
//   4. Ordenar pela menor sobra de lugares e devolver as 3
//      primeiras com a % de compatibilidade.
// ==========================================================

// Recursos que podem ser pedidos no formulário
const RECURSOS = ['projetor', 'computadores', 'ar', 'acessivel'];

// "07:30" → 450 (minutos desde a meia-noite). Facilita comparar horários.
function emMinutos(hora) {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

// Dois horários do mesmo dia se sobrepõem quando um começa antes do outro terminar.
// Ex.: 07:30–09:10 e 09:10–10:00 NÃO se sobrepõem (uma termina quando a outra começa).
function horariosSobrepoem(a, b) {
  return a.data === b.data
    && emMinutos(a.inicio) < emMinutos(b.fim)
    && emMinutos(b.inicio) < emMinutos(a.fim);
}

// Procura uma reserva que ocupe a sala no dia e horário pedidos.
// "ignorarId" serve para quando estamos alterando a própria reserva.
function acharConflito(reservas, pedido, ignorarId = null) {
  return reservas.find((r) =>
    r.id !== ignorarId
    && r.status !== 'cancelada'
    && r.sala === pedido.sala
    && horariosSobrepoem(r, pedido)
  ) || null;
}

// A sala tem o recurso pedido funcionando?
// Um problema reportado pelo QR deixa o recurso indisponível.
function salaTemRecurso(sala, recurso) {
  if (recurso === 'acessivel') return sala.acessivel === true;
  if (sala.problema && sala.problema.recurso === recurso) return false;
  return sala.recursos.includes(recurso);
}

// % de compatibilidade: 100% quando a sala tem exatamente o nº de alunos.
// Cada lugar sobrando tira 0,7 ponto (mínimo de 50%).
function compatibilidade(sobra) {
  return Math.max(50, Math.round(100 - sobra * 0.7));
}

// Devolve as melhores salas para o pedido { data, inicio, fim, alunos, recursos[] }
function sugerirSalas(db, pedido, quantas = 3) {
  const recursos = pedido.recursos || [];

  return db.salas
    // 1. livres no dia e horário
    .filter((sala) => !acharConflito(db.reservas, { ...pedido, sala: sala.id }))
    // 2. capacidade e recursos
    .filter((sala) => sala.capacidade >= pedido.alunos)
    .filter((sala) => recursos.every((r) => salaTemRecurso(sala, r)))
    // 3. fora de manutenção
    .filter((sala) => !sala.manutencao)
    // 4. menor sobra primeiro
    .map((sala) => {
      const sobra = sala.capacidade - pedido.alunos;
      return { sala, sobra, compatibilidade: compatibilidade(sobra) };
    })
    .sort((a, b) => a.sobra - b.sobra)
    .slice(0, quantas);
}

// A sala serve para o pedido? Mesma validação para coordenação e professor.
// Devolve o motivo (em português) ou null se a sala serve.
function problemaDaSala(sala, pedido) {
  if (sala.manutencao) return 'Esta sala está em manutenção';
  if (sala.capacidade < pedido.alunos) {
    return `A ${sala.id} tem ${sala.capacidade} lugares e a turma tem ${pedido.alunos} alunos`;
  }
  const faltando = (pedido.recursos || []).filter((recurso) => !salaTemRecurso(sala, recurso));
  if (faltando.length) return `A ${sala.id} não tem: ${faltando.join(', ')}`;
  return null;
}

// ---------- Validação dos dados que chegam do formulário ----------
const FORMATO_DATA = /^\d{4}-\d{2}-\d{2}$/;
const FORMATO_HORA = /^\d{2}:\d{2}$/;

// Devolve a mensagem de erro (em português) ou null se estiver tudo certo
function validarPedido(pedido) {
  if (!FORMATO_DATA.test(pedido.data || '')) return 'Informe o dia no formato AAAA-MM-DD';
  if (!FORMATO_HORA.test(pedido.inicio || '') || !FORMATO_HORA.test(pedido.fim || '')) {
    return 'Informe o horário de início e de fim (HH:MM)';
  }
  if (emMinutos(pedido.inicio) >= emMinutos(pedido.fim)) return 'O horário de fim deve ser depois do início';
  if (!Number.isInteger(pedido.alunos) || pedido.alunos < 1) return 'Informe o número de alunos';
  const recursos = pedido.recursos || [];
  if (!Array.isArray(recursos) || recursos.some((r) => !RECURSOS.includes(r))) {
    return 'Recurso desconhecido. Use: ' + RECURSOS.join(', ');
  }
  return null;
}

module.exports = {
  RECURSOS,
  horariosSobrepoem,
  acharConflito,
  salaTemRecurso,
  compatibilidade,
  sugerirSalas,
  problemaDaSala,
  validarPedido,
};
