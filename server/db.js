// ==========================================================
// Banco de dados da demonstração: um arquivo db.json.
// Na primeira execução ele é criado copiando os dados de data/.
// Leitura e escrita síncronas: é simples e basta para a apresentação.
// ==========================================================
const fs = require('fs');
const path = require('path');

const ARQUIVO_DB = path.join(__dirname, '..', 'db.json');
const PASTA_DADOS = path.join(__dirname, '..', 'data');

// Lê um arquivo JSON da pasta data/
function lerSeed(nomeArquivo) {
  const caminho = path.join(PASTA_DADOS, nomeArquivo);
  if (!fs.existsSync(caminho)) return {};
  return JSON.parse(fs.readFileSync(caminho, 'utf-8'));
}

// Monta o banco inicial a partir de data/
function criarBancoInicial() {
  const usuarios = lerSeed('usuarios.json').usuarios || [];
  const salas = lerSeed('salas.json').salas || [];
  const reservas = lerSeed('reservas-exemplo.json').reservas || [];
  const avisos = lerSeed('avisos.json').avisos || [];
  const eventos = lerSeed('eventos.json').eventos || [];
  const equipamentos = lerSeed('equipamentos.json').equipamentos || [];
  const achados = lerSeed('achados.json').achados || [];
  const { _aviso, ...estatisticas } = lerSeed('estatisticas.json');

  return {
    usuarios,
    // Toda sala começa sem problema reportado
    salas: salas.map((sala) => ({ problema: null, ...sala })),
    // Toda reserva começa sem check-in e ativa
    reservas: reservas.map((reserva) => ({ checkin: false, status: 'ativa', ...reserva })),
    avisos,
    eventos,
    // Todo equipamento começa sem pedidos
    equipamentos: equipamentos.map((item) => ({ pedidos: [], ...item })),
    achados,
    // Avaliações das salas começam vazias (tela Avaliar sala)
    avaliacoes: [],
    estatisticas,
  };
}

// Grava o banco inteiro no db.json
function gravar(db) {
  fs.writeFileSync(ARQUIVO_DB, JSON.stringify(db, null, 2), 'utf-8');
}

// Lê o banco. Se o db.json ainda não existir, cria a partir de data/
function ler() {
  if (!fs.existsSync(ARQUIVO_DB)) {
    gravar(criarBancoInicial());
  }
  return JSON.parse(fs.readFileSync(ARQUIVO_DB, 'utf-8'));
}

// Apaga tudo e volta aos dados de data/ (botão "Restaurar demonstração")
function restaurar() {
  const db = criarBancoInicial();
  gravar(db);
  return db;
}

module.exports = { ler, gravar, restaurar };
