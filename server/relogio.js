// ==========================================================
// Relógio fixo da demonstração (data/demo.json).
// Assim a apresentação sempre acontece na "quarta, 2 de dezembro, 07:05",
// não importa o dia real. Para simular outro momento, mude o demo.json.
// ==========================================================
const fs = require('fs');
const path = require('path');

const ARQUIVO = path.join(__dirname, '..', 'data', 'demo.json');

// "2026-12-02T07:05" (lido a cada chamada: editar o arquivo já vale)
function agora() {
  return JSON.parse(fs.readFileSync(ARQUIVO, 'utf-8')).agora;
}

// "2026-12-02"
function hoje() {
  return agora().slice(0, 10);
}

module.exports = { agora, hoje };
