// ==========================================================
// Peças de interface usadas em várias telas:
// menu lateral, cabeçalho, toasts e modal.
// Precisa de js/api.js carregado antes.
// ==========================================================

// Escapa texto antes de colocar dentro de HTML (evita quebrar a página
// se um nome tiver < ou &).
function esc(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// <span class="icone"><img ...></span> com um ícone de assets/icones
function icone(nome) {
  return `<span class="icone" aria-hidden="true"><img src="assets/icones/${nome}.svg" alt=""></span>`;
}

// ---------- Datas e relógio da demonstração ----------
// O "agora" vem de data/demo.json (GET /api/demo), não do relógio do computador.
// Assim a apresentação sempre acontece na quarta, 2 de dezembro, 07:05.
let AGORA_DEMO = null;

// "2026-12-02" ou "2026-12-02T07:05" → Date no fuso local
function paraData(texto) {
  return new Date(texto.length === 10 ? texto + 'T00:00' : texto);
}

// Date → "2026-12-02"
function textoDoDia(data) {
  const dois = (n) => String(n).padStart(2, '0');
  return `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`;
}

function agoraDemo() {
  return AGORA_DEMO ? paraData(AGORA_DEMO) : new Date();
}

// "07:30" → minutos desde a meia-noite (450)
function emMinutos(hora) {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

// Avisos que importam para o usuário: alerta geral + avisos das disciplinas dele.
// A coordenação vê todos.
function avisosDoUsuario(avisos, usuario) {
  if (usuario.perfil === 'coordenador') return avisos;
  const minhas = usuario.disciplinas || [];
  return avisos.filter((a) => a.tipo === 'alerta-geral' || minhas.includes(a.disciplina));
}

// Avisos que o usuário ainda não leu
function avisosNovos(avisos, usuario) {
  return avisosDoUsuario(avisos, usuario).filter((a) => !a.lidoPor.includes(usuario.id));
}

// Problema de uma sala em texto. No banco é { recurso, descricao, ... };
// aceita texto puro também.
function textoDoProblema(problema) {
  if (!problema) return '';
  return typeof problema === 'string' ? problema : problema.descricao;
}

// Status da SALA no horário de uma reserva, visto de agora (coordenação e painel do corredor)
const OCUPADA_ANTES = 30;      // até 30 min antes do início a sala já conta como ocupada
const EM_BREVE_ANTES = 3 * 60; // até 3 h antes do início: "Em breve"

function statusNaAgenda(reserva) {
  if (reserva.status === 'cancelada') return { texto: 'Livre', classe: 'livre' };
  const agora = minutosDeAgora();
  const inicio = emMinutos(reserva.inicio);
  const fim = emMinutos(reserva.fim);
  if (agora >= fim) return { texto: 'Livre', classe: 'livre' };
  if (agora >= inicio - OCUPADA_ANTES) return { texto: 'Ocupada', classe: 'ocupada' };
  if (agora >= inicio - EM_BREVE_ANTES) return { texto: 'Em breve', classe: 'em-breve' };
  return { texto: 'Livre', classe: 'livre' };
}

// Minutos desde a meia-noite no relógio da demonstração
function minutosDeAgora() {
  const data = agoraDemo();
  return data.getHours() * 60 + data.getMinutes();
}

// Data de um evento perto de hoje: "Hoje", "Amanhã" ou "Sex, 4 dez"
function diaRelativo(data) {
  const dias = Math.round((paraData(data.slice(0, 10)) - paraData(textoDoDia(agoraDemo()))) / 86400000);
  if (dias === 0) return 'Hoje';
  if (dias === 1) return 'Amanhã';
  return dataCurta(paraData(data));
}

// 0 → "térreo", 2 → "2º andar"
function nomeDoAndar(andar) {
  return andar === 0 ? 'térreo' : `${andar}º andar`;
}

// Andares de um grupo de salas: "2º andar" ou "térreo ao 2º andar"
function textoDosAndares(salas) {
  const andares = salas.map((s) => s.andar).sort((a, b) => a - b);
  const menor = andares[0];
  const maior = andares[andares.length - 1];
  if (menor === maior) return nomeDoAndar(menor);
  return `${nomeDoAndar(menor).replace(' andar', '')} ao ${nomeDoAndar(maior)}`;
}

// "Prof. Carlos Mendes" → "CM"
function iniciaisDe(nome) {
  const partes = (nome || '').replace(/^Profa?\.\s*/, '').split(' ').filter(Boolean);   // tira "Prof." / "Profa."
  if (!partes.length) return '–';   // reserva sem nome de professor
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

// ---------- Menu lateral ----------
// Itens comuns (Figma 26:505 e 27:327). O que muda por perfil:
//   - "Reservas" leva para reserva.html (coordenação e professor); o aluno só reserva
//     sala de estudo, então para ele leva para espacos.html
//   - a seção GESTÃO só aparece para a coordenação
// O contador laranja de Avisos mostra quantos avisos o usuário ainda não leu.
function montarItensMenu(perfil) {
  const ehCoordenacao = perfil === 'coordenador';
  const inicio = { aluno: 'aluno.html', professor: 'sala.html?id=B-204', coordenador: 'coordenador.html' };

  const secoes = [
    {
      secao: 'Principal',
      itens: [
        { id: 'inicio', texto: 'Início', icone: 'inicio', href: inicio[perfil] || 'index.html' },
        { id: 'aulas', texto: 'Minhas aulas', icone: 'livro', href: 'aluno.html#hoje' },
        { id: 'mapa', texto: 'Mapa do campus', icone: 'mapa', href: 'mapa.html' },
        { id: 'eventos', texto: 'Eventos', icone: 'calendario', href: 'eventos.html' },
        { id: 'avisos', texto: 'Avisos', icone: 'sino', href: 'avisos.html' },
      ],
    },
    {
      secao: 'Espaços',
      itens: [
        { id: 'reservas', texto: 'Reservas', icone: 'porta', href: perfil === 'aluno' ? 'espacos.html' : 'reserva.html' },
        { id: 'estudo', texto: 'Salas de estudo', icone: 'pessoas', href: 'espacos.html' },
        { id: 'equipamentos', texto: 'Equipamentos', icone: 'caixa', href: 'espacos.html?aba=equipamentos' },
      ],
    },
  ];

  if (ehCoordenacao) {
    secoes.push({
      secao: 'Gestão',
      itens: [
        { id: 'ocupacao', texto: 'Ocupação', icone: 'grafico', href: 'ocupacao.html' },
        { id: 'nova-reserva', texto: 'Nova reserva', icone: 'mais', href: 'reserva.html' },
      ],
    });
  }
  return secoes;
}

// Ícones que têm versão escura para o item ativo (assets/icones/<nome>-ativo.svg)
const ICONES_COM_VERSAO_ATIVA = ['inicio'];

function iconeDoItem(item, ativo) {
  const escuro = item.id === ativo && ICONES_COM_VERSAO_ATIVA.includes(item.icone);
  return icone(escuro ? item.icone + '-ativo' : item.icone);
}

// Subtítulo do usuário no pé do menu: "SI · 2º período", "Coordenação de SI"...
function papelDoUsuario(usuario) {
  if (usuario.setor) return usuario.setor;
  if (usuario.perfil === 'aluno') {
    const sigla = usuario.turma.split(' ').pop();          // "2º SI" → "SI"
    const periodo = usuario.turma.split(' ')[0];           // "2º"
    return `${sigla} · ${periodo} período`;
  }
  return 'Professor';
}

function htmlMenu(ativo, usuario, totalNovos) {
  const secoes = montarItensMenu(usuario.perfil).map((grupo) => `
    <p class="label menu-secao">${grupo.secao}</p>
    <ul class="menu-lista">
      ${grupo.itens.map((item) => `
        <li>
          <a class="nav-item" href="${item.href}" ${item.id === ativo ? 'aria-current="page"' : ''} title="${item.texto}">
            ${iconeDoItem(item, ativo)}
            <span class="nav-texto">${item.texto}</span>
            ${item.id === 'avisos' && totalNovos ? `<span class="contador" aria-label="${totalNovos} novos">${totalNovos}</span>` : ''}
          </a>
        </li>`).join('')}
    </ul>`).join('');

  return `
    <div class="menu-topo">
      <a class="menu-marca" href="index.html" title="Trocar de perfil">
        <img src="assets/marca-menu.svg" width="25.41" height="25.41" alt="">
        <span>salacerta</span>
      </a>
      ${icone('chevron-baixo')}
    </div>

    <label class="menu-busca">
      <span class="sr-only">Buscar</span>
      ${icone('busca')}
      <input type="search" placeholder="Buscar">
      <kbd>⌘K</kbd>
    </label>

    <nav aria-label="Menu principal">${secoes}</nav>

    <div class="menu-usuario">
      <button class="avatar" type="button" data-ajustes aria-label="Ajustes da demonstração">${esc(usuario.iniciais)}</button>
      <div class="menu-usuario-texto">
        <p class="menu-usuario-nome">${esc(usuario.nome)}</p>
        <p class="menu-usuario-papel">${esc(papelDoUsuario(usuario))}</p>
      </div>
      <button class="btn-icone" type="button" aria-label="Ajustes da demonstração" data-ajustes>${icone('ajustes')}</button>
    </div>`;
}

// ---------- Barra inferior (celular, < 768px) ----------
// Figma 26:1604: Início, Mapa, Eventos, Avisos e Perfil
function htmlBarraInferior(ativo, usuario, totalNovos) {
  const inicio = montarItensMenu(usuario.perfil)[0].itens[0].href;
  const abas = [
    { id: 'inicio', texto: 'Início', icone: 'inicio', href: inicio },
    { id: 'mapa', texto: 'Mapa', icone: 'mapa', href: 'mapa.html' },
    { id: 'eventos', texto: 'Eventos', icone: 'calendario', href: 'eventos.html' },
    { id: 'avisos', texto: 'Avisos', icone: 'sino', href: 'avisos.html' },
    { id: 'perfil', texto: 'Perfil', icone: 'pessoas', href: 'index.html' },
  ];
  return abas.map((aba) => `
    <a class="aba" href="${aba.href}" ${aba.id === ativo ? 'aria-current="page"' : ''}>
      <span class="aba-icone">
        ${iconeDoItem(aba, ativo)}
        ${aba.id === 'avisos' && totalNovos ? '<span class="aba-ponto" aria-label="Avisos novos"></span>' : ''}
      </span>
      ${aba.texto}
    </a>`).join('');
}

// ---------- Cabeçalho ----------
// "Qua, 2 dez" a partir de uma data
function dataCurta(data = agoraDemo()) {
  const semDia = data.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
  const mes = data.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
  return `${semDia[0].toUpperCase()}${semDia.slice(1)}, ${data.getDate()} ${mes}`;
}

function htmlCabecalho(migalhas, usuario) {
  const itens = migalhas.map((texto, i) => {
    const atual = i === migalhas.length - 1 ? ' aria-current="page"' : '';
    return `<li${atual}>${esc(texto)}</li>`;
  }).join('');

  return `
    <a class="cabecalho-marca" href="index.html" aria-label="SalaCerta — trocar de perfil">
      <img src="assets/marca-menu.svg" width="30" height="30" alt="">
    </a>
    <ol class="migalhas" aria-label="Você está em">${itens}</ol>
    <div class="cabecalho-acoes">
      <span class="chip-data">${icone('calendario-escuro')}${dataCurta()}</span>
      <a class="botao-avisos" href="avisos.html" aria-label="Avisos">
        <img src="assets/botao-avisos.svg" width="33" height="33" alt="">
      </a>
      <!-- Só no celular: botões redondos de busca e avisos -->
      <button class="botao-redondo" type="button" aria-label="Buscar">${icone('busca')}</button>
      <a class="botao-redondo" href="avisos.html" aria-label="Avisos">${icone('sino')}<span class="aba-ponto"></span></a>
      <button class="avatar" type="button" data-ajustes title="${esc(usuario.nome)}" aria-label="Ajustes da demonstração">${esc(usuario.iniciais)}</button>
    </div>`;
}

// Monta menu lateral, cabeçalho e barra inferior da tela.
// ativo: id do item do menu  ·  migalhas: ['Reservas', 'Nova reserva']
// Devolve { usuario, avisos } para a tela usar.
async function montarApp({ ativo, migalhas }) {
  const idPerfil = lerPerfil() || 'coordenador';
  let usuario = { id: 'coordenador', nome: 'Ana Ribeiro', iniciais: 'AR', perfil: 'coordenador', setor: 'Coordenação de SI' };
  let avisos = [];
  try {
    const [perfil, demo, listaAvisos] = await Promise.all([
      chamarApi('/usuarios/' + idPerfil), buscarDemo(), listarAvisos(),
    ]);
    usuario = perfil;
    AGORA_DEMO = demo.agora;
    avisos = listaAvisos;
  } catch (erro) {
    // Sem servidor ou perfil desconhecido: mantém o perfil padrão da coordenação
  }

  const totalNovos = avisosNovos(avisos, usuario).length;
  document.getElementById('menu-lateral').innerHTML = htmlMenu(ativo, usuario, totalNovos);
  document.getElementById('cabecalho').innerHTML = htmlCabecalho(migalhas, usuario);

  // Barra inferior do celular (criada uma vez, atualizada nas outras chamadas)
  let barra = document.querySelector('.barra-inferior');
  if (!barra) {
    barra = document.createElement('nav');
    barra.className = 'barra-inferior';
    barra.setAttribute('aria-label', 'Navegação');
    document.querySelector('.app').appendChild(barra);
  }
  barra.innerHTML = htmlBarraInferior(ativo, usuario, totalNovos);

  return { usuario, avisos };
}

// ---------- Toast ----------
// mostrarToast({ titulo: 'Reserva confirmada', texto: 'G-108 · qui 07:30–09:10' })
// tipo: 'ok' (padrão) ou 'erro'
function mostrarToast({ titulo, texto = '', tipo = 'ok' }) {
  let area = document.querySelector('.toasts');
  if (!area) {
    area = document.createElement('div');
    area.className = 'toasts';
    area.setAttribute('role', 'status');
    area.setAttribute('aria-live', 'polite');
    document.body.appendChild(area);
  }

  const toast = document.createElement('div');
  toast.className = 'toast' + (tipo === 'erro' ? ' toast--erro' : '');
  toast.innerHTML = `
    <span class="toast-icone">${tipo === 'erro' ? '<strong>!</strong>' : '<img src="assets/icones/check-branco.svg" alt="">'}</span>
    <div class="toast-texto">
      <p class="toast-titulo">${esc(titulo)}</p>
      ${texto ? `<p class="toast-sub">${esc(texto)}</p>` : ''}
    </div>`;
  area.appendChild(toast);

  setTimeout(() => toast.remove(), 5000);
}

// ---------- Modal ----------
// O modal é um <div class="modal-fundo" hidden> no HTML da tela.
// Fecha com Esc, no botão [data-fechar] ou clicando fora da caixa.
let focoAntesDoModal = null;

function abrirModal(fundo) {
  focoAntesDoModal = document.activeElement;
  fundo.hidden = false;
  // Foca a opção marcada; se não houver, o primeiro botão
  const primeiro = fundo.querySelector('input:checked') || fundo.querySelector('button, a, input');
  if (primeiro) primeiro.focus();
}

function fecharModal(fundo) {
  fundo.hidden = true;
  if (focoAntesDoModal) focoAntesDoModal.focus();
}

document.addEventListener('click', (evento) => {
  const fundo = evento.target.closest('.modal-fundo');
  if (!fundo) return;
  if (evento.target === fundo || evento.target.closest('[data-fechar]')) fecharModal(fundo);
});

document.addEventListener('keydown', (evento) => {
  if (evento.key !== 'Escape') return;
  const aberto = document.querySelector('.modal-fundo:not([hidden])');
  if (aberto) fecharModal(aberto);
});

// ---------- Ajustes da demonstração ----------
// O ícone de ajustes no pé do menu abre este modal (criado uma vez, em qualquer tela):
//   "Trocar perfil"           → volta para o login
//   "Restaurar demonstração"  → POST /api/demo/restaurar: o db.json volta aos dados de data/
//                               e todos os aparelhos recarregam (evento demo:restaurada)
function modalDeAjustes() {
  let fundo = document.getElementById('modal-ajustes');
  if (fundo) return fundo;

  fundo = document.createElement('div');
  fundo.className = 'modal-fundo';
  fundo.id = 'modal-ajustes';
  fundo.hidden = true;
  fundo.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="ajustes-titulo">
      <div class="modal-corpo">
        <span class="modal-icone modal-icone--neutro" aria-hidden="true"><img src="assets/icones/ajustes.svg" alt=""></span>
        <button class="btn-icone modal-fechar" type="button" data-fechar aria-label="Fechar">
          <img src="assets/icones/fechar.svg" width="10.5975" height="10.5975" alt="">
        </button>
        <h2 class="modal-titulo" id="ajustes-titulo">Ajustes da demonstração</h2>
        <p class="modal-texto">
          "Restaurar demonstração" volta reservas, avisos, salas, inscrições e pedidos ao estado inicial
          (quarta, 2 de dezembro, 07:05) em todos os aparelhos conectados.
        </p>
      </div>
      <div class="modal-rodape">
        <button class="btn btn-secundario" type="button" data-trocar-perfil>Trocar perfil</button>
        <button class="btn btn-primario" type="button" data-restaurar>Restaurar demonstração</button>
      </div>
    </div>`;
  document.body.appendChild(fundo);

  fundo.querySelector('[data-trocar-perfil]').addEventListener('click', () => {
    sairDoPerfil();
    location.href = 'index.html';
  });

  fundo.querySelector('[data-restaurar]').addEventListener('click', async (evento) => {
    const botao = evento.currentTarget;
    botao.disabled = true;
    botao.textContent = 'Restaurando…';
    try {
      await restaurarDemo();
      // Os outros aparelhos recarregam pelo Socket.IO; esta tela recarrega aqui
      location.reload();
    } catch (erro) {
      botao.disabled = false;
      botao.textContent = 'Restaurar demonstração';
      mostrarToast({ titulo: 'Não foi possível restaurar', texto: erro.message, tipo: 'erro' });
    }
  });
  return fundo;
}

document.addEventListener('click', (evento) => {
  if (evento.target.closest('[data-ajustes]')) abrirModal(modalDeAjustes());
});
