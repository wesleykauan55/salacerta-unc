// ==========================================================
// Modo estático (GitHub Pages)
// ----------------------------------------------------------
// O GitHub Pages só hospeda arquivos. Ele não roda o server.js.
// Para o site funcionar mesmo assim, este arquivo roda NO NAVEGADOR
// o mesmo código das rotas do servidor (server/rotas/*.js, regras.js...).
// Peças trocadas por versões de navegador:
//   express.Router → um roteador simples (get/post/patch/delete)
//   fs (db.json)   → localStorage (cada navegador tem seu próprio banco)
//   fs (data/)     → arquivos baixados de servidor/data/
//   Socket.IO      → BroadcastChannel (tempo real entre abas do mesmo navegador)
// O GitHub Actions (.github/workflows/pages.yml) copia server/ e data/
// para a pasta servidor/ do site publicado.
// Com o servidor de verdade (npm run dev) este arquivo nem é usado.
// ==========================================================
(function () {
  const BASE = 'servidor/';              // onde o Pages publica server/ e data/
  const CHAVE_DB = 'salacerta:db';       // "db.json" deste navegador

  // Mesmas rotas do server.js: prefixo → arquivo
  const MONTAGENS = {
    '/usuarios': 'usuarios', '/reservas': 'reservas', '/horarios': 'horarios',
    '/salas': 'salas', '/avisos': 'avisos', '/eventos': 'eventos',
    '/calendario': 'calendario', '/demo': 'demo', '/estatisticas': 'estatisticas',
    '/campus': 'campus', '/equipamentos': 'equipamentos', '/avaliacoes': 'avaliacoes',
    '/achados': 'achados', '/ocupacao': 'ocupacao',
  };

  // ---------- caminhos (path.join simples) ----------
  function normalizar(caminho) {
    const partes = [];
    for (const p of caminho.split('/')) {
      if (!p || p === '.') continue;
      if (p === '..') partes.pop(); else partes.push(p);
    }
    return '/' + partes.join('/');
  }
  const path = {
    join: (...p) => normalizar(p.join('/')),
    dirname: (p) => normalizar(p + '/..'),
  };

  // ---------- arquivos ----------
  const arquivos = {};   // '/data/salas.json' → texto, '/server/regras.js' → código

  const fs = {
    existsSync(caminho) {
      caminho = normalizar(caminho);
      if (caminho === '/db.json') return localStorage.getItem(CHAVE_DB) !== null;
      return caminho in arquivos;
    },
    readFileSync(caminho) {
      caminho = normalizar(caminho);
      if (caminho === '/db.json') return localStorage.getItem(CHAVE_DB);
      if (!(caminho in arquivos)) throw new Error('Arquivo não encontrado: ' + caminho);
      return arquivos[caminho];
    },
    writeFileSync(caminho, conteudo) {
      if (normalizar(caminho) === '/db.json') localStorage.setItem(CHAVE_DB, conteudo);
    },
  };

  // ---------- tempo real (no lugar do Socket.IO) ----------
  const canal = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('salacerta') : null;
  const ouvintes = {};   // evento → [funções]
  function avisarOuvintes(evento, dados) {
    (ouvintes[evento] || []).forEach((f) => { try { f(dados); } catch (e) { console.error(e); } });
  }
  if (canal) canal.onmessage = (m) => avisarOuvintes(m.data.evento, m.data.dados);

  const io = {
    emit(evento, dados) {
      // Vai para as outras abas e também para esta (igual ao io.emit do servidor)
      if (canal) canal.postMessage({ evento, dados });
      setTimeout(() => avisarOuvintes(evento, dados), 0);
    },
  };
  // Imita o "socket" do Socket.IO para ouvirTempoReal()
  function criarSocket() {
    return {
      on(evento, funcao) { (ouvintes[evento] = ouvintes[evento] || []).push(funcao); },
    };
  }

  // ---------- express.Router ----------
  function Router() {
    const rotas = [];
    const roteador = {};
    for (const metodo of ['get', 'post', 'patch', 'put', 'delete']) {
      roteador[metodo] = (caminho, ...funcoes) => {
        const nomes = [];
        const padrao = new RegExp('^' + caminho.replace(/\/$/, '').replace(/:([A-Za-z0-9_]+)/g, (_, nome) => {
          nomes.push(nome);
          return '([^/]+)';
        }) + '/?$');
        rotas.push({ metodo: metodo.toUpperCase(), padrao, nomes, funcao: funcoes[funcoes.length - 1] });
        return roteador;
      };
    }
    roteador._rotas = rotas;
    return roteador;
  }
  const express = { Router };

  // ---------- require() do navegador ----------
  const modulos = {};
  function carregarModulo(caminho) {
    if (modulos[caminho]) return modulos[caminho].exports;
    if (caminho.endsWith('.json')) return JSON.parse(fs.readFileSync(caminho));
    const modulo = { exports: {} };
    modulos[caminho] = modulo;
    const dir = path.dirname(caminho);
    const requireLocal = (nome) => {
      if (nome === 'express') return express;
      if (nome === 'fs') return fs;
      if (nome === 'path') return path;
      let alvo = path.join(dir, nome);
      if (!alvo.endsWith('.js') && !alvo.endsWith('.json')) alvo += '.js';
      return carregarModulo(alvo);
    };
    const codigo = fs.readFileSync(caminho);
    new Function('require', 'module', 'exports', '__dirname', '__filename', codigo + '\n//# sourceURL=' + caminho)(
      requireLocal, modulo, modulo.exports, dir, caminho);
    return modulo.exports;
  }

  // ---------- inicialização: baixa server/ e data/ ----------
  let pronto = null;
  function iniciar() {
    if (pronto) return pronto;
    pronto = (async () => {
      const manifesto = await (await fetch(BASE + 'manifesto.json')).json();
      await Promise.all(manifesto.map(async (arquivo) => {
        const resposta = await fetch(BASE + arquivo);
        if (!resposta.ok) throw new Error('Não carregou ' + arquivo);
        arquivos['/' + arquivo] = await resposta.text();
      }));
      const montagens = {};
      for (const [prefixo, nome] of Object.entries(MONTAGENS)) {
        montagens[prefixo] = carregarModulo('/server/rotas/' + nome + '.js');
      }
      carregarModulo('/server/db.js').ler();   // garante o "db.json" deste navegador
      return montagens;
    })();
    return pronto;
  }

  // ---------- chamar a "API" ----------
  async function chamar(caminho, opcoes = {}) {
    const montagens = await iniciar();
    const metodo = (opcoes.method || 'GET').toUpperCase();
    const url = new URL(caminho, 'http://local');
    const query = Object.fromEntries(url.searchParams);
    const body = opcoes.body ? JSON.parse(opcoes.body) : {};

    // Acha o arquivo de rotas pelo prefixo (/reservas/12/checkin → /reservas)
    const prefixo = Object.keys(montagens).find((p) => url.pathname === p || url.pathname.startsWith(p + '/'));
    if (prefixo) {
      const resto = url.pathname.slice(prefixo.length) || '/';
      for (const rota of montagens[prefixo]._rotas) {
        if (rota.metodo !== metodo) continue;
        const achou = resto.replace(/\/$/, '').match(rota.padrao) || (resto === '/' && ''.match(rota.padrao));
        if (!achou) continue;
        const params = {};
        rota.nomes.forEach((nome, i) => { params[nome] = decodeURIComponent(achou[i + 1]); });

        const resposta = { status: 200, corpo: undefined };
        const res = {
          status(codigo) { resposta.status = codigo; return res; },
          json(dados) { resposta.corpo = dados; return res; },
          send(dados) { resposta.corpo = dados; return res; },
        };
        const req = { params, query, body, method: metodo, app: { get: (nome) => (nome === 'io' ? io : undefined) } };
        try {
          await rota.funcao(req, res);
        } catch (erro) {
          console.error(erro);
          return { status: 500, corpo: { erro: 'Erro interno no servidor' } };
        }
        // Cópia, como se tivesse vindo pela rede
        return { status: resposta.status, corpo: JSON.parse(JSON.stringify(resposta.corpo ?? null)) };
      }
    }
    return { status: 404, corpo: { erro: 'Rota não encontrada' } };
  }

  window.SalaCertaEstatico = { chamar, criarSocket, iniciar };
})();
