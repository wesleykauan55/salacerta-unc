// ==========================================================
// Funções para conversar com o servidor (API REST).
// Cada tela inclui este arquivo com <script src="js/api.js"></script>.
// ==========================================================

// Faz uma requisição à API e devolve o JSON.
// Se o servidor responder com erro, lança um Error com a mensagem em português.
async function chamarApi(caminho, opcoes = {}) {
  // No GitHub Pages não existe servidor: a "API" roda no navegador (js/modo-estatico.js)
  if (MODO_ESTATICO) return chamarApiEstatica(caminho, opcoes);

  let resposta, dados;
  try {
    resposta = await fetch('/api' + caminho, {
      headers: { 'Content-Type': 'application/json' },
      ...opcoes,
    });
    dados = await resposta.json();
  } catch (falha) {
    // Sem servidor (site aberto como arquivos estáticos): troca para o modo estático
    MODO_ESTATICO = true;
    return chamarApiEstatica(caminho, opcoes);
  }
  if (!resposta.ok) {
    const erro = new Error(dados.erro || 'Erro ao falar com o servidor');
    erro.status = resposta.status;
    erro.dados = dados;
    throw erro;
  }
  return dados;
}

// ---------- Modo estático (GitHub Pages) ----------
// No github.io (ou com ?estatico no endereço) o site não fala com o server.js:
// carrega js/modo-estatico.js, que roda as mesmas rotas do servidor no navegador.
let MODO_ESTATICO = location.hostname.endsWith('github.io') ||
  new URLSearchParams(location.search).has('estatico');

let carregandoModoEstatico = null;
function carregarModoEstatico() {
  if (window.SalaCertaEstatico) return Promise.resolve(window.SalaCertaEstatico);
  if (!carregandoModoEstatico) {
    carregandoModoEstatico = new Promise((resolver, rejeitar) => {
      const script = document.createElement('script');
      script.src = 'js/modo-estatico.js';
      script.onload = () => resolver(window.SalaCertaEstatico);
      script.onerror = () => rejeitar(new Error('Não foi possível carregar o modo estático'));
      document.head.appendChild(script);
    });
  }
  return carregandoModoEstatico;
}

async function chamarApiEstatica(caminho, opcoes) {
  const estatico = await carregarModoEstatico();
  const { status, corpo } = await estatico.chamar(caminho, opcoes);
  if (status >= 400) {
    const erro = new Error((corpo && corpo.erro) || 'Erro ao falar com o servidor');
    erro.status = status;
    erro.dados = corpo;
    throw erro;
  }
  return corpo;
}

// ---------- Usuários (perfis de demonstração) ----------
function listarUsuarios() {
  return chamarApi('/usuarios');
}

// ---------- Horários fixos das aulas ----------
function listarHorarios() {
  return chamarApi('/horarios');
}

// ---------- Relógio da demonstração (data/demo.json) ----------
// → { agora: "2026-12-02T07:05" }
function buscarDemo() {
  return chamarApi('/demo');
}

function restaurarDemo() {
  return chamarApi('/demo/restaurar', { method: 'POST' });
}

// ---------- Salas ----------
function listarSalas() {
  return chamarApi('/salas');
}

// Números do painel da coordenação → { conflitosEvitadosNoMes }
function buscarEstatisticas() {
  return chamarApi('/estatisticas');
}

// Muda sala/horário de uma reserva (gera o aviso "Sala alterada" para a turma).
// Vai junto o perfil logado: o servidor confere se ele pode mudar esta reserva.
// Coordenação desfaz com alterarReserva(id, { desfazer: true }).
function alterarReserva(id, mudancas) {
  return chamarApi('/reservas/' + id, { method: 'PATCH', body: JSON.stringify({ usuario: lerPerfil(), ...mudancas }) });
}

// Sala + agenda do dia (página do QR)
function buscarSala(id) {
  return chamarApi('/salas/' + encodeURIComponent(id));
}

// Reporta um problema pelo QR: { recurso, descricao }
function reportarProblema(idSala, problema) {
  return chamarApi('/salas/' + encodeURIComponent(idSala) + '/problema', { method: 'PATCH', body: JSON.stringify(problema) });
}

function fazerCheckin(idReserva) {
  return chamarApi('/reservas/' + idReserva + '/checkin', { method: 'POST' });
}

// ---------- Avisos, eventos e calendário ----------
function listarAvisos() {
  return chamarApi('/avisos');
}

// Cria um aviso: { tipo, titulo, texto, disciplina, turma, reserva, minutos }
function criarAviso(aviso) {
  return chamarApi('/avisos', { method: 'POST', body: JSON.stringify(aviso) });
}

function listarEventos() {
  return chamarApi('/eventos');
}

// Inscrição no evento (o usuário é o perfil escolhido no login)
function inscreverNoEvento(idEvento, usuario) {
  return chamarApi('/eventos/' + idEvento + '/inscricao', { method: 'POST', body: JSON.stringify({ usuario }) });
}

function cancelarInscricao(idEvento, usuario) {
  return chamarApi('/eventos/' + idEvento + '/inscricao', { method: 'DELETE', body: JSON.stringify({ usuario }) });
}

// Cantina e monitorias → { cantina, monitorias }
function buscarCampus() {
  return chamarApi('/campus');
}

// Painel de ocupação de um mês ("2026-11"). Sem mês: o último mês fechado.
function buscarOcupacao(mes) {
  return chamarApi(mes ? '/ocupacao?mes=' + mes : '/ocupacao');
}

// Rotas da portaria até cada bloco (modo calouro)
function buscarRotasDoCampus() {
  return chamarApi('/campus/rotas');
}

// Equipamentos para empréstimo (tela Espaços)
function listarEquipamentos() {
  return chamarApi('/equipamentos');
}

function pedirEquipamento(idEquipamento, usuario) {
  return chamarApi('/equipamentos/' + idEquipamento + '/pedido', { method: 'POST', body: JSON.stringify({ usuario }) });
}

// Avaliar sala: { reserva, notas: { limpeza, temperatura, carteiras }, melhorar: [] }
function avaliarSala(avaliacao) {
  return chamarApi('/avaliacoes', { method: 'POST', body: JSON.stringify({ usuario: lerPerfil(), ...avaliacao }) });
}

function listarAvaliacoes(idReserva) {
  return chamarApi('/avaliacoes?reserva=' + idReserva);
}

// Achados e perdidos
function listarAchados() {
  return chamarApi('/achados');
}

function registrarAchado(achado) {
  return chamarApi('/achados', { method: 'POST', body: JSON.stringify({ usuario: lerPerfil(), ...achado }) });
}

function listarCalendario() {
  return chamarApi('/calendario');
}

// ---------- Reservas ----------
// Reservas de um dia ("2026-12-02"). Sem data: todas.
function listarReservas(data) {
  return chamarApi(data ? '/reservas?data=' + data : '/reservas');
}

// pedido: { data, inicio, fim, alunos, recursos[] } → até 3 salas com a % de compatibilidade
function buscarSugestoes(pedido) {
  return chamarApi('/reservas/sugestoes', { method: 'POST', body: JSON.stringify(pedido) });
}

// Cria a reserva. Se a sala estiver ocupada, o erro vem com status 409
// e erro.dados = { erro, conflitoCom, sala, alternativas[] }
// Vai junto o perfil logado: aluno só reserva sala de estudo.
function criarReserva(reserva) {
  return chamarApi('/reservas', { method: 'POST', body: JSON.stringify({ usuario: lerPerfil(), ...reserva }) });
}

// ---------- Perfil escolhido no login ----------
// Guardamos só o id do perfil ("aluno", "professor" ou "coordenador").
const CHAVE_PERFIL = 'salacerta:perfil';

function salvarPerfil(id, manterConectado = true) {
  localStorage.removeItem(CHAVE_PERFIL);
  sessionStorage.removeItem(CHAVE_PERFIL);
  const armazenamento = manterConectado ? localStorage : sessionStorage;
  armazenamento.setItem(CHAVE_PERFIL, id);
}

function lerPerfil() {
  return localStorage.getItem(CHAVE_PERFIL) || sessionStorage.getItem(CHAVE_PERFIL);
}

function sairDoPerfil() {
  localStorage.removeItem(CHAVE_PERFIL);
  sessionStorage.removeItem(CHAVE_PERFIL);
}

// ---------- Tempo real (Socket.IO) ----------
// Cada tela diz o que fazer em cada evento:
//   ouvirTempoReal({ 'aviso:novo': (aviso) => { ... }, 'reserva:alterada': ... })
// Eventos: reserva:criada, reserva:alterada, aviso:novo, sala:problema, equipamento:pedido, achado:novo, demo:restaurada.
// Se a tela não tratar 'demo:restaurada', a página recarrega.
function ouvirTempoReal(acoes = {}) {
  // Sem servidor: o tempo real funciona entre abas do mesmo navegador (BroadcastChannel)
  if (MODO_ESTATICO || typeof io === 'undefined') {
    MODO_ESTATICO = true;
    const ligar = (estatico) => {
      const socket = estatico.criarSocket();
      for (const [evento, acao] of Object.entries(acoes)) socket.on(evento, acao);
      if (!acoes['demo:restaurada']) socket.on('demo:restaurada', () => location.reload());
    };
    carregarModoEstatico().then(ligar).catch(console.error);
    return null;
  }
  const socket = io();

  for (const [evento, acao] of Object.entries(acoes)) {
    socket.on(evento, acao);
  }
  if (!acoes['demo:restaurada']) {
    socket.on('demo:restaurada', () => location.reload());
  }
  return socket;
}
