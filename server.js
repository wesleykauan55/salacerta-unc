// ==========================================================
// SalaCerta UnC — servidor da demonstração
// Express serve o front (public/) e a API (/api/...).
// Socket.IO avisa todos os aparelhos conectados quando algo muda.
// ==========================================================
const http = require('http');
const os = require('os');
const path = require('path');
const express = require('express');
const { Server } = require('socket.io');

const db = require('./server/db');
const rotasUsuarios = require('./server/rotas/usuarios');
const rotasReservas = require('./server/rotas/reservas');
const rotasHorarios = require('./server/rotas/horarios');
const rotasSalas = require('./server/rotas/salas');
const rotasAvisos = require('./server/rotas/avisos');
const rotasEventos = require('./server/rotas/eventos');
const rotasCalendario = require('./server/rotas/calendario');
const rotasDemo = require('./server/rotas/demo');
const rotasEstatisticas = require('./server/rotas/estatisticas');
const rotasCampus = require('./server/rotas/campus');
const rotasEquipamentos = require('./server/rotas/equipamentos');
const rotasAvaliacoes = require('./server/rotas/avaliacoes');
const rotasAchados = require('./server/rotas/achados');
const rotasOcupacao = require('./server/rotas/ocupacao');

const PORTA = process.env.PORT || 3000;

const app = express();
const servidor = http.createServer(app);
const io = new Server(servidor);

// As rotas pegam o "io" com req.app.get('io') para emitir eventos em tempo real
app.set('io', io);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------- API ----------
app.use('/api/usuarios', rotasUsuarios);
app.use('/api/reservas', rotasReservas);
app.use('/api/horarios', rotasHorarios);
app.use('/api/salas', rotasSalas);
app.use('/api/avisos', rotasAvisos);
app.use('/api/eventos', rotasEventos);
app.use('/api/calendario', rotasCalendario);
app.use('/api/demo', rotasDemo);
app.use('/api/estatisticas', rotasEstatisticas);
app.use('/api/campus', rotasCampus);
app.use('/api/equipamentos', rotasEquipamentos);
app.use('/api/avaliacoes', rotasAvaliacoes);
app.use('/api/achados', rotasAchados);
app.use('/api/ocupacao', rotasOcupacao);

// Qualquer outra rota /api que não existe
app.use('/api', (req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada' });
});

// Erro inesperado: responde em JSON, em português
app.use((erro, req, res, next) => {
  console.error(erro);
  res.status(500).json({ erro: 'Erro interno no servidor' });
});

// ---------- Tempo real ----------
io.on('connection', (socket) => {
  console.log('Aparelho conectado:', socket.id);
});

// Endereços de rede local (para abrir nos celulares no mesmo Wi-Fi/hotspot)
function enderecosDaRede() {
  const enderecos = [];
  for (const interfaces of Object.values(os.networkInterfaces())) {
    for (const rede of interfaces) {
      if (rede.family === 'IPv4' && !rede.internal) enderecos.push(rede.address);
    }
  }
  return enderecos;
}

db.ler(); // garante que o db.json existe antes de começar

// 0.0.0.0 = aceita conexões de outros aparelhos da rede, não só deste notebook
servidor.listen(PORTA, '0.0.0.0', () => {
  console.log('\nSalaCerta rodando!');
  console.log(`  Neste computador: http://localhost:${PORTA}`);
  for (const ip of enderecosDaRede()) {
    console.log(`  Nos celulares:    http://${ip}:${PORTA}`);
  }
  console.log('');
});
