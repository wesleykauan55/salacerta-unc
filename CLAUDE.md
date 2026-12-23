# SalaCerta UnC — contexto para o Claude Code

Site do **Sistema de Gestão de Salas da UnC (Universidade do Contestado), Campus Mafra**.
Trabalho da disciplina *Desafio de Inovação: da ideia à solução* (Prof. Marcelo Semmer).
Equipe: Jonathan Kuss, Kauan Silva, Kauê Humenhuk e Wesley Kauan.

Hoje o controle de salas da faculdade é feito **no papel**, numa lista parecida com uma agenda de consultório.
Isso gera choque de salas, falta de aviso quando a sala muda e perda de tempo de aula.
O SalaCerta centraliza as reservas, **sugere a melhor sala automaticamente**, avisa alunos e professores
e mostra a agenda de cada sala por QR code e painel no corredor.

## Regras de trabalho

- Responda e escreva textos da interface **em português do Brasil**.
- O design **já está pronto no Figma**. Siga o Figma; não invente layout, cores ou funcionalidades.
- Implemente **uma tela por vez** e mostre o resultado antes de passar para a próxima.
- Use sempre os tokens de `public/css/tokens.css` (cores, fontes, raios, sombras). Nada de cor solta no CSS.
- Código simples e legível: a equipe é de estudantes e precisa entender e apresentar o código.
- Dados iniciais ficam em `data/` (seed do `db.json`). Os nomes de professores, eventos e salas são fictícios.

## Stack

Projeto para **demonstração em sala**: simples, roda num notebook, sem banco de dados instalado.

- **Front-end:** HTML + CSS + JavaScript puros (sem framework, sem build), servidos pelo Express a partir de `public/`.
- **Servidor:** Node.js + **Express** (`server.js`).
- **Banco:** um arquivo **`db.json`** lido e gravado pelo servidor (sem MySQL, sem Mongo).
- **Tempo real:** **Socket.IO** — mudanças (sala alterada, aviso, reserva) chegam na hora em todos os aparelhos conectados.
- **Login de demonstração:** só escolhe um dos 3 perfis de `data/usuarios.json`. **Não há autenticação real**, senha nem token — é visual.
- Fontes: Google Fonts — **Bricolage Grotesque** (títulos, números de sala, horários) e **Inter** (interface).
- Bibliotecas no front por CDN só quando precisar: Chart.js (painel de ocupação) e qrcode.js (QR das salas).
- Rodar: `npm install` e `npm run dev` → abrir `http://localhost:3000`.
- Dependências permitidas: `express`, `socket.io`, `nodemon` (dev). Não adicionar outras sem perguntar.

## Estrutura

```
salacerta-unc/
├── CLAUDE.md               ← este arquivo
├── README.md
├── package.json            → scripts: "start": "node server.js", "dev": "nodemon server.js"
├── server.js               → Express + Socket.IO, serve public/ e monta as rotas
├── server/
│   ├── db.js               → lê/grava db.json (cria a partir de data/ se não existir)
│   ├── regras.js           → conflito + sugestão de sala (regras abaixo)
│   └── rotas/              → salas.js, reservas.js, avisos.js, eventos.js, usuarios.js, demo.js
├── db.json                 → banco gerado automaticamente (no .gitignore)
├── data/                   ← dados iniciais (seed): salas.json, reservas-exemplo.json, usuarios.json
└── public/                 → tudo que o navegador vê
    ├── index.html          → Login (escolher perfil)
    ├── aluno.html          → Início do aluno (responsivo)
    ├── coordenador.html    → Início da coordenação
    ├── reserva.html        → Nova reserva + aviso de conflito (modal)
    ├── mapa.html           → Mapa do campus
    ├── ocupacao.html       → Painel de ocupação
    ├── sala.html           → Página aberta pelo QR (sala.html?id=B-204)
    ├── corredor.html       → Painel da TV do corredor (corredor.html?bloco=B)
    ├── eventos.html, avisos.html, espacos.html, avaliar.html, calouro.html → telas de celular
    ├── css/tokens.css, css/estilo.css
    ├── js/api.js           → funções fetch para a API + conexão Socket.IO
    ├── js/ui.js            → menu lateral, toasts, modal
    └── assets/             → mapas, logo, ícones
```

**Migração:** `index.html`, `css/` e `assets/` já existem na raiz. Ao criar o servidor, **mova-os para `public/`** (mantendo os caminhos relativos funcionando) antes de criar novas telas.

## Servidor — API REST

Todas as rotas respondem JSON. Erros: `{ "erro": "mensagem em português" }` com status 400/404/409.

| Método | Rota | O que faz |
| --- | --- | --- |
| GET | `/api/usuarios` | Lista os 3 perfis de demonstração |
| GET | `/api/salas` | Lista salas (filtros opcionais: `?bloco=G`, `?livresEm=2026-12-03T07:30`) |
| GET | `/api/salas/:id` | Sala + agenda do dia (usada pela página do QR) |
| PATCH | `/api/salas/:id/problema` | Reporta problema (`{ recurso, descricao }`) → marca recurso indisponível |
| GET | `/api/reservas?data=AAAA-MM-DD` | Reservas do dia |
| POST | `/api/reservas/sugestoes` | Recebe `{ data, inicio, fim, alunos, recursos[] }` → 3 melhores salas com `%` |
| POST | `/api/reservas` | Cria reserva. Se houver conflito → **409** com `{ erro, conflitoCom, alternativas[] }` |
| PATCH | `/api/reservas/:id` | Muda sala/horário (gera aviso "Sala alterada"). Coordenação: qualquer reserva. Professor: só as próprias (senão 403) |
| POST | `/api/reservas/:id/checkin` | Check-in do professor |
| GET/POST | `/api/avisos` | Lista / cria aviso (`tipo`: atraso, cancelada, sala-alterada, alerta-geral) |
| GET | `/api/eventos` · POST `/api/eventos/:id/inscricao` | Mural de eventos e inscrição |
| GET | `/api/ocupacao?mes=AAAA-MM` | Dados do mapa de calor e ranking |
| POST | `/api/demo/restaurar` | **Zera o db.json** e volta aos dados de `data/` (botão "Restaurar demonstração") |

## Banco — `db.json`

Criado pelo `server/db.js` na primeira execução, copiando `data/`. Gravar com escrita síncrona simples (`fs.writeFileSync`) — é demonstração, sem concorrência real.

```json
{
  "usuarios": [ { "id": "aluno", "nome": "Kauan Silva", "perfil": "aluno", "turma": "2º SI" } ],
  "salas":    [ { "id": "G-108", "bloco": "G", "andar": 0, "tipo": "Sala de aula", "capacidade": 45,
                  "recursos": ["projetor","ar"], "acessivel": true, "manutencao": false, "problema": null } ],
  "reservas": [ { "id": 1, "data": "2026-12-02", "inicio": "07:30", "fim": "09:10", "sala": "B-204",
                  "disciplina": "Banco de Dados", "turma": "3º SI", "professor": "Prof. Carlos Mendes",
                  "alunos": 38, "checkin": false, "status": "ativa" } ],
  "avisos":   [ { "id": 1, "tipo": "sala-alterada", "titulo": "Sala alterada", "texto": "...",
                  "turma": "3º SI", "criadoEm": "2026-12-02T07:02:00", "lidoPor": [] } ],
  "eventos":  [ { "id": 1, "titulo": "Segurança da Informação na prática", "data": "2026-12-04T19:00",
                  "sala": "Auditório", "vagas": 120, "inscritos": ["aluno"], "horasComplementares": 3 } ]
}
```

## Tempo real — Socket.IO

O servidor emite para todos os clientes depois de cada gravação. O front escuta em `js/api.js` e atualiza a tela + mostra um toast.

| Evento | Quando | Payload |
| --- | --- | --- |
| `reserva:criada` | POST /api/reservas | reserva |
| `reserva:alterada` | PATCH /api/reservas/:id | `{ reserva, salaAnterior }` |
| `aviso:novo` | POST /api/avisos ou mudança de sala | aviso |
| `sala:problema` | PATCH /api/salas/:id/problema | sala |
| `demo:restaurada` | POST /api/demo/restaurar | — (front recarrega) |

## Usuários de demonstração (`data/usuarios.json`)

| id | Nome | Perfil | Vê |
| --- | --- | --- | --- |
| `aluno` | Kauan Silva | aluno (2º SI) | Início do aluno, mapa, eventos, avisos, espaços |
| `professor` | Prof. Marcelo Semmer | professor | Agenda, check-in, avisar turma, reservar/mudar a sala das próprias aulas |
| `coordenador` | Ana Ribeiro | coordenação | Início da coordenação, reservas, ocupação |

O perfil escolhido no login fica no `localStorage` (`salacerta:perfil`). Não proteger rotas — é demonstração.

## Roteiro da apresentação (o sistema precisa suportar este fluxo)

**Estado inicial** (seed em `data/`, relógio fixo em `data/demo.json`: quarta 02/12, 07:05):
B-204 funcionando (sem problema, fora de manutenção) · Banco de Dados (3º SI, Prof. Carlos Mendes, 07:30–09:10) na **B-204** ·
nenhum aviso "Sala alterada" · C-115 em manutenção (ar-condicionado) como exemplo fixo.

1. Notebook projetado como **coordenadora**; celulares no mesmo Wi-Fi como **aluno** (`http://IP-DO-NOTEBOOK:3000`).
2. Professor (login `professor` → `sala.html?id=B-204`) toca em "Reportar problema na sala": "projetor da B-204 não liga" → alerta "Realocar turma" aparece na coordenação.
3. Coordenadora clica em "Realocar turma" (Banco de Dados, 07:30) → sistema sugere G-108 → confirma.
   Só aqui a reserva vai para a G-108 com `salaAnterior: "B-204"` e o aviso "Sala alterada" é criado.
4. Celular do aluno recebe "Sua sala mudou" na hora; painel do corredor atualiza.
5. No fim, "Restaurar demonstração" volta tudo ao estado inicial.

Dica para o dia: o Wi-Fi da faculdade costuma bloquear um aparelho de falar com outro. Use o **hotspot de um celular** para o notebook e os outros celulares. O servidor deve escutar em `0.0.0.0` e imprimir no terminal o endereço de rede local.

## Figma

Arquivo: https://www.figma.com/design/7HLZpiLFyxk71pwqjsMOPA
Use a página **✦ Portal v3** (é a versão final). Use o MCP do Figma (`get_design_context` / `get_screenshot`) com o node-id de cada frame:

| Tela | Arquivo | node-id |
| --- | --- | --- |
| Design System v3 | `public/css/tokens.css` | 26:3 |
| Login | `index.html` | 26:395 |
| Início · Desktop 1440 | `aluno.html` | 26:505 |
| Início · Notebook 1280 | `aluno.html` (breakpoint) | 26:901 |
| Início · Tablet 834 | `aluno.html` (breakpoint) | 26:1297 |
| Início · Celular 390 | `aluno.html` (breakpoint) | 26:1604 |
| Início · Coordenador | `coordenador.html` | 27:2 |
| Nova reserva | `reserva.html` | 27:327 |
| Aviso de conflito (modal) | `reserva.html` | 27:606 |
| Mapa do campus | `mapa.html` | 27:848 |
| Ocupação | `ocupacao.html` | 27:1114 |
| Painel do corredor · TV | `corredor.html` | 27:1470 |
| Celular · Notificação | (referência visual de push) | 27:1577 |
| Celular · Página da sala (QR) | `sala.html` | 27:1650 |
| Celular · Mural de eventos | `eventos.html` | 27:1724 |
| Celular · Detalhe do evento | `eventos.html` | 27:1872 |
| Celular · Avisos | `avisos.html` | 27:1955 |
| Celular · Professor avisa a turma | `avisos.html` (modo professor) | 27:2073 |
| Celular · Espaços | `espacos.html` | 27:2148 |
| Celular · Avaliar sala | `avaliar.html` | 27:2274 |
| Celular · Modo calouro | `calouro.html` | 27:2350 |
| Microinterações (hover/clique) | `css/estilo.css` | 28:51 |

Link de um frame: `https://www.figma.com/design/7HLZpiLFyxk71pwqjsMOPA?node-id=26-505` (troque `:` por `-`).

## Design System v3 (resumo — valores completos em `public/css/tokens.css`)

- Fundo off-white `#F6F6F3`, superfícies brancas, linhas `#E6E5E0`, texto `#0E1628`.
- Azul institucional `#1B2B5A` (botões primários, item ativo) e azul-noite `#0F1B3D` (card de destaque, TV).
- Laranja UnC `#E8590C` só em detalhes: ponto de notificação, "sala alterada", destaques pequenos.
- Estados em tons suaves (texto + fundo): livre (verde), em breve (âmbar), ocupada (vermelho), manutenção (cinza), informação (azul).
- **Losango = bloco.** Cada bloco A–G tem cor própria e aparece como losango com a letra (assinatura da marca).
- Raios: controles 10px, cards 16px, painéis 24px. Sombras muito suaves. Transições de 160ms.
- Hover: botão primário escurece e ganha sombra; secundário fica `--sunk`; card ganha sombra elevada.
- Foco de teclado: anel `--focus-ring` de 3px. Sempre visível.

### Responsivo

| Largura | Navegação |
| --- | --- |
| ≥ 1280px | menu lateral completo (252px; 232px no notebook) |
| 768–1279px | menu lateral só com ícones (72px) |
| < 768px | barra inferior com 5 abas (Início, Mapa, Eventos, Avisos, Perfil) |

## Regras de negócio (não mudar sem combinar com a equipe)

**Perfis:**
- **Coordenação:** reserva, altera e cancela qualquer reserva; vê tudo e pode desfazer alterações.
- **Professor:** reserva sala livre e muda a sala **das próprias aulas sem aprovação da coordenação**; faz check-in, reporta problema e avisa a turma.
- **Aluno:** consulta; reserva só sala de estudo.

**Professor reservando ou mudando de sala** (decisão da equipe em 07/12):
1. Só para aulas em que ele é o professor (`reserva.professor` = usuário logado). Não mexe em reserva de outro professor.
2. Passa pela mesma validação da coordenação: conflito, capacidade, recursos e manutenção. Usa a mesma sugestão de sala (3 melhores).
3. Ao confirmar, a reserva muda na hora e guarda `salaAnterior` e `alteradoPor`. Os alunos da turma recebem "Sala alterada" automaticamente (Socket.IO `reserva:alterada` + `aviso:novo`).
4. A coordenação não aprova, mas é informada: a alteração aparece no Início da coordenação ("Prof. Marcelo mudou Desafio de Inovação de B-204 para G-108") e ela pode desfazer.

**Conflito:** duas reservas na mesma sala com horários que se sobrepõem no mesmo dia.

**Sugestão de sala** (`js/sugestao.js`):
1. Pegar salas sem reserva no dia e horário pedidos.
2. Tirar as com capacidade menor que o número de alunos e as sem os recursos pedidos (projetor, computadores, ar, acessível).
3. Tirar as em manutenção.
4. Ordenar pela menor sobra de lugares e mostrar as 3 primeiras com % de compatibilidade.

**Sala fantasma:** sala reservada sem check-in em 15 min é liberada.
**Reportar problema:** pelo QR da porta; a sala fica com o recurso marcado como indisponível e a manutenção é avisada.

## Funcionalidades (todas já desenhadas no Figma)

Reservas com sugestão automática e aviso de conflito · mapa do campus com status por bloco · painel de ocupação (mapa de calor e ranking) ·
notificações de mudança de sala · página da sala pelo QR (agenda, check-in, reportar problema) · painel do corredor (TV) ·
mural de eventos com inscrição e horas complementares · avisos (aula cancelada, atraso do professor, alerta geral) e calendário acadêmico ·
professor avisa a turma · salas de estudo e empréstimo de equipamentos · avaliar sala e achados e perdidos · modo calouro com rota acessível.

## Ordem sugerida de desenvolvimento

1. ✅ `css/estilo.css` com os componentes base e `index.html` (Login) — já feitos.
2. Criar o servidor: `package.json`, `server.js`, `server/db.js`, mover o front para `public/`, rota `/api/usuarios` e login escolhendo perfil.
3. `server/regras.js` + rotas de reservas + `reserva.html` (é a parte que mostra a "inteligência" na apresentação).
4. `aluno.html` e `coordenador.html` consumindo a API, com Socket.IO e toasts.
5. `sala.html` (QR), `corredor.html`, `mapa.html`.
6. Demais telas de celular, `ocupacao.html` e o botão "Restaurar demonstração".

## GitHub Pages (modo estático)

- `.github/workflows/pages.yml` publica `public/` + cópia de `server/` e `data/` (em `servidor/`).
- `public/js/modo-estatico.js` roda as rotas de `server/rotas/` no navegador quando não há servidor
  (no github.io, com `?estatico` ou se `/api` falhar). `fs` do db.json → localStorage; Socket.IO → BroadcastChannel.
- Ao criar rotas novas: registre o prefixo também em `MONTAGENS` dentro de `modo-estatico.js`.
  Use só `express.Router` com get/post/patch/delete, `req.params/query/body`, `res.status().json()`.
