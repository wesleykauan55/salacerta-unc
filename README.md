# SalaCerta UnC

**Sistema de Gestão de Salas da Universidade do Contestado (UnC), Campus Mafra.**

Hoje o controle de salas da faculdade é feito no papel, numa lista parecida com a agenda de um consultório. Isso causa choque de salas, deixa alunos e professores sem saber quando a sala muda e faz perder tempo de aula.

O SalaCerta junta as reservas num só lugar. Ele **sugere a melhor sala automaticamente**, barra conflitos, **avisa alunos e professores na hora** e mostra a agenda de cada sala pelo **QR code da porta** e por um **painel na TV do corredor**.

> Trabalho da disciplina **Desafio de Inovação: da ideia à solução**, do Prof. Marcelo Semmer.
> Equipe: **Jonathan Kuss, Kauan Silva, Kauê Humenhuk e Wesley Kauan**.

- **Design:** [Figma, página ✦ Portal v3](https://www.figma.com/design/7HLZpiLFyxk71pwqjsMOPA)
- **Dados:** todos os nomes de professores, salas, eventos e números são **fictícios**.

---

## Funcionalidades

- **Reserva com sugestão automática.** O sistema indica as 3 melhores salas livres, com % de compatibilidade, e avisa quando há conflito.
- **Realocação ao vivo.** Quando um professor reporta um problema pelo QR da porta, a coordenação recebe o alerta e realoca a turma com um clique.
- **Avisos em tempo real.** "Sua sala mudou", professor atrasado e aula cancelada chegam na hora em todos os aparelhos.
- **Página da sala pelo QR.** Mostra a agenda do dia e tem check-in do professor, reportar problema e avaliar a aula.
- **Painel do corredor (TV).** Mostra a agenda do bloco, o mapa com "Você está aqui" e as turmas realocadas.
- **Mapa do campus.** Mostra o status de cada bloco (livre, em breve, ocupada, manutenção) e tem filtros.
- **Mural de eventos.** Permite inscrição e mostra horas complementares; o evento pode ser adicionado à agenda do celular.
- **Professor avisa a turma.** O professor manda aviso de atraso ou de aula cancelada, ou muda de sala sem precisar de aprovação.
- **Espaços.** Mostra as salas de estudo livres agora e permite pedir equipamentos emprestados.
- **Avaliar sala e achados e perdidos.**
- **Modo calouro.** Desenha no mapa a rota até a sala da próxima aula, com opção de rota acessível (sem escadas).
- **Painel de ocupação.** Tem mapa de calor por dia e horário, as salas mais usadas, uma sugestão do sistema e relatório em PDF.

---

## Como rodar

**Requisito:** [Node.js](https://nodejs.org) 18 ou mais novo.

```bash
npm install
npm run dev
```

Abra **http://localhost:3000** no computador.

### Usar nos celulares

O servidor aceita conexões da rede local. Ao iniciar, o terminal mostra o endereço para os celulares:

```
SalaCerta rodando!
  Neste computador: http://localhost:3000
  Nos celulares:    http://192.168.0.93:3000
```

O notebook e os celulares precisam estar na **mesma rede**.

> **Dica para a apresentação:** o Wi-Fi da faculdade costuma bloquear a comunicação entre aparelhos. Ligue o notebook e os celulares no **hotspot de um celular**.

### Login de demonstração

Não há senha de verdade: qualquer senha é aceita, e a matrícula escolhe o perfil. Também dá para usar os botões "Entrar como…" da tela de login.

| Matrícula | Pessoa | Perfil | Abre em |
| --- | --- | --- | --- |
| `aluno` | Kauan Silva | Aluno (2º SI) | Início do aluno |
| `professor` | Prof. Marcelo Semmer | Professor | Página da sala B-204 (QR) |
| `coordenador` | Ana Ribeiro | Coordenação | Início da coordenação |

### Relógio da demonstração

O sistema não usa o relógio do computador. A apresentação sempre acontece na **quarta-feira, 2 de dezembro de 2026, às 07:05**, como definido em `data/demo.json`. Mude esse arquivo para simular outro horário.

---

## Roteiro da apresentação

1. Projete o notebook entrando como **coordenação**. Os celulares entram como **aluno**.
2. O **professor** abre a página da B-204 (o QR da porta) e toca em **"Reportar problema na sala"**: "projetor da B-204 não liga". Na hora, o alerta **"Realocar turma"** aparece para a coordenação.
3. A coordenadora clica em **"Realocar turma"**. O sistema sugere a **G-108 (95% compatível)**, e ela confirma.
4. O celular do aluno recebe **"Sua sala mudou"**. A TV do corredor, a página da sala e o modo calouro também atualizam sozinhos.
5. No fim, clique no **avatar** (as iniciais no canto superior ou no pé do menu) e depois em **"Restaurar demonstração"**. Tudo volta ao estado inicial em todos os aparelhos.

---

## Telas

| Tela | Arquivo | Quem usa |
| --- | --- | --- |
| Login | `index.html` | Todos |
| Início do aluno | `aluno.html` | Aluno |
| Início da coordenação | `coordenador.html` | Coordenação |
| Nova reserva + aviso de conflito | `reserva.html` | Coordenação |
| Mapa do campus | `mapa.html?bloco=G` | Todos |
| Página da sala (QR da porta) | `sala.html?id=B-204` | Todos |
| Painel do corredor (TV) | `corredor.html?bloco=B` | TV do corredor |
| Mural e detalhe de eventos | `eventos.html`, `eventos.html?id=1` | Todos |
| Avisos e calendário acadêmico | `avisos.html` | Aluno e coordenação |
| Avisar a turma | `avisos.html` (perfil professor) | Professor |
| Espaços (salas de estudo e equipamentos) | `espacos.html` | Aluno |
| Avaliar sala e achados e perdidos | `avaliar.html?reserva=1` | Aluno |
| Modo calouro | `calouro.html` | Aluno |
| Ocupação | `ocupacao.html` | Coordenação |

As telas são responsivas:

| Largura | Navegação |
| --- | --- |
| A partir de 1280px | Menu lateral completo |
| De 768px a 1279px | Menu lateral só com ícones |
| Abaixo de 768px | Barra inferior com 5 abas |

---

## Tecnologias

| Parte | Escolha |
| --- | --- |
| Front-end | HTML, CSS e JavaScript puros (sem framework e sem build) |
| Servidor | Node.js + [Express](https://expressjs.com) |
| Banco | Um arquivo `db.json` (sem banco de dados instalado) |
| Tempo real | [Socket.IO](https://socket.io) |
| Fontes | Bricolage Grotesque e Inter (Google Fonts) |

O projeto foi pensado para uma **demonstração em sala**: roda num notebook, sem instalar banco de dados. O `db.json` é criado automaticamente a partir dos arquivos de `data/` na primeira execução, e "Restaurar demonstração" o recria.

---

## Estrutura

```
salacerta-unc/
├── server.js              Express + Socket.IO: serve public/ e a API
├── server/
│   ├── db.js              Lê e grava o db.json (cria a partir de data/)
│   ├── regras.js          Conflito, sugestão de sala e validação
│   ├── relogio.js         Relógio fixo da demonstração
│   └── rotas/             Uma rota por assunto (reservas, salas, avisos...)
├── data/                  Dados iniciais (seed) — fictícios
├── public/                Tudo o que o navegador vê
│   ├── *.html             Uma página por tela
│   ├── css/tokens.css     Design System: cores, fontes, raios, sombras
│   ├── css/estilo.css     Componentes e telas
│   ├── js/api.js          Chamadas à API e conexão Socket.IO
│   ├── js/ui.js           Menu, cabeçalho, toasts, modal e ajustes da demo
│   └── assets/            Mapas, marca e ícones
├── figma-export/          Telas exportadas do Figma (referência)
└── CLAUDE.md              Contexto completo do projeto e regras de negócio
```

---

## Regras de negócio

**Quem pode fazer o quê**

| Perfil | O que pode fazer |
| --- | --- |
| Coordenação | Reserva, altera e cancela qualquer reserva. Vê tudo e pode desfazer alterações. |
| Professor | Reserva sala livre e muda a sala das próprias aulas sem aprovação. Faz check-in, reporta problema e avisa a turma. |
| Aluno | Consulta. Reserva só sala de estudo. |

**Professor mudando de sala**
- Só nas aulas em que ele é o professor.
- Passa pelas mesmas verificações da coordenação: conflito, capacidade, recursos e manutenção.
- A turma é avisada na hora.
- A coordenação vê a mudança no Início dela e pode clicar em **"Desfazer"**.

**Conflito:** duas reservas na mesma sala, no mesmo dia, com horários que se sobrepõem.

**Sugestão de sala**
1. Pega as salas sem reserva no horário pedido.
2. Tira as que têm capacidade menor que a turma ou que não têm os recursos pedidos (projetor, computadores, ar-condicionado, acessibilidade).
3. Tira as que estão em manutenção.
4. Ordena pela menor sobra de lugares e mostra as 3 primeiras, com a % de compatibilidade.

**Sala fantasma:** sala reservada sem check-in em 15 minutos é liberada.

---

## API

Todas as rotas respondem JSON. Os erros vêm em português, no formato `{ "erro": "mensagem" }`.

| Método | Rota | O que faz |
| --- | --- | --- |
| GET | `/api/usuarios` | Os 3 perfis de demonstração |
| GET | `/api/salas`, `/api/salas/:id` | Salas; uma sala com a agenda do dia |
| PATCH | `/api/salas/:id/problema` | Reporta problema na sala |
| GET | `/api/reservas?data=AAAA-MM-DD` | Reservas do dia |
| POST | `/api/reservas/sugestoes` | As 3 melhores salas para um pedido |
| POST | `/api/reservas` | Cria reserva (**409** com alternativas se houver conflito) |
| PATCH | `/api/reservas/:id` | Muda sala ou horário (gera o aviso "Sala alterada"); `{ desfazer: true }` volta à sala anterior |
| POST | `/api/reservas/:id/checkin` | Check-in do professor |
| GET / POST | `/api/avisos` | Lista ou cria avisos (atraso, cancelada, sala alterada, alerta geral) |
| GET | `/api/eventos` | Mural de eventos |
| POST / DELETE | `/api/eventos/:id/inscricao` | Inscreve ou cancela a inscrição |
| GET | `/api/calendario`, `/api/horarios` | Calendário acadêmico e horários das aulas |
| GET | `/api/campus`, `/api/campus/rotas` | Cantina e monitorias; rotas do modo calouro |
| GET / POST | `/api/equipamentos`, `/api/equipamentos/:id/pedido` | Equipamentos e pedido de empréstimo |
| GET / POST | `/api/avaliacoes` | Avaliações das salas |
| GET / POST | `/api/achados` | Achados e perdidos |
| GET | `/api/ocupacao?mes=AAAA-MM` | Mapa de calor, ranking e números do mês |
| GET | `/api/estatisticas` | Conflitos evitados no mês |
| GET | `/api/demo` | Horário da demonstração |
| POST | `/api/demo/restaurar` | Volta tudo ao estado inicial |

As rotas que mudam dados recebem `usuario` no corpo da requisição (o perfil logado), e o servidor confere as permissões de cada perfil. Isso é só para a demonstração: **não há autenticação real**.

### Eventos em tempo real (Socket.IO)

| Evento | Quando acontece |
| --- | --- |
| `reserva:criada` | Uma reserva foi criada |
| `reserva:alterada` | Uma reserva mudou de sala ou de horário |
| `aviso:novo` | Um aviso foi criado ou uma sala foi alterada |
| `sala:problema` | Um problema foi reportado pelo QR |
| `equipamento:pedido` | Um equipamento foi pedido |
| `achado:novo` | Um objeto encontrado foi registrado |
| `demo:restaurada` | A demonstração foi restaurada (as telas recarregam) |

---

## Limitações conhecidas

Este é um **protótipo para apresentação**, não um sistema em produção:

- Não há autenticação real: o login só escolhe um perfil.
- O banco é um arquivo JSON, sem controle de acesso simultâneo.
- Os dados de salas, rotas do modo calouro (rampas, escadas e elevadores) e o histórico de ocupação são **exemplos** e precisam ser trocados pelo levantamento real do campus.
- "Baixar relatório PDF" usa a impressão do navegador ("Salvar como PDF").

## Versão online (GitHub Pages)

Demonstração sem instalar nada: **https://wesleykauan55.github.io/salacerta-unc/**

O GitHub Pages não roda o `server.js`. Por isso, lá o site usa o **modo estático**
(`public/js/modo-estatico.js`): as mesmas rotas de `server/` rodam no navegador e os
dados ficam guardados no próprio navegador de cada visitante. O tempo real funciona
entre abas do mesmo navegador; entre aparelhos diferentes, só com `npm run dev`.

A publicação é automática a cada push na `main` (`.github/workflows/pages.yml`).
