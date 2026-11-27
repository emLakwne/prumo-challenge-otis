# Prumo: gestão de ocorrências em elevadores

MVP desenvolvido para o **Challenge OTIS 2026** (FIAP, Engenharia de Software, 1º ano).

O Prumo registra, classifica, despacha e analisa as ocorrências da operação de elevadores e escadas rolantes, como falhas técnicas, interrupções de energia, passageiros presos e solicitações de clientes.

## O que o sistema faz

| Tela | Para quem | O que resolve |
|---|---|---|
| **Registrar ocorrência** | Central de atendimento | Cadastro guiado do chamado. A triagem automática calcula a prioridade (P1 a P4) enquanto o operador preenche e indica o técnico. P1 e P2 podem ser despachadas na hora. |
| **Fila de despacho** | Central de atendimento | Todas as ocorrências em andamento, ordenadas por prioridade e pelo prazo que está mais perto de estourar. Filtros por situação, tipo, região e busca. |
| **Detalhes da ocorrência** | Central e gestão | Etapas do atendimento, os fatores que explicam a prioridade, técnicos sugeridos, ajuste manual de prioridade com motivo, encerramento, cancelamento e histórico completo. |
| **Técnico em campo** | Técnicos | Visão de celular com as ordens recebidas, endereço com link para o mapa, registro de chegada e encerramento com a causa encontrada. |
| **Painel da gestão** | Liderança | Volume por dia, tempo até a chegada por prioridade e meta, % dentro do prazo, causas mais frequentes, carga por técnico, horários de pico e equipamentos reincidentes, com a ação de programar preventiva. |
| **Equipamentos** | Gestão e técnicos | Carteira de prédios e equipamentos, com situação atual, preventiva vencida e histórico de cada um. |

### Como a prioridade é calculada

A triagem soma pontos e explica cada um na tela:

- Tipo de ocorrência (passageiro preso 70, elevador parado 40, desnivelamento 38, porta 35, energia 30, ruído 15, solicitação 8)
- Pessoas presas em ocorrência que não é de passageiro preso: +40
- Prédio de uso crítico, como hospital: +15
- Único elevador do prédio: +10
- Reincidência no mesmo equipamento em 30 dias: +10 (2 ou mais) ou +15 (4 ou mais)
- Detectada por sensor IoT: +5

Resultado: **P1** a partir de 70 pontos (chegada em até 30 min), **P2** a partir de 45 (2 h), **P3** a partir de 25 (6 h) e **P4** abaixo disso (24 h).

### Como o técnico é sugerido

Cada técnico ativo recebe pontos por ter a especialidade do tipo de falha, estar na mesma região do prédio e estar livre. Cada atendimento em curso tira pontos. O sistema também estima o tempo de chegada.

## Dados

O MVP já vem com 30 dias de operação simulada: 13 prédios fictícios em São Paulo, Campinas e Jundiaí, 30 equipamentos, 8 técnicos e mais de 130 ocorrências. Tudo o que o usuário faz fica salvo no navegador (localStorage). O botão **Restaurar dados de demonstração** volta ao estado inicial.

## Tecnologias

- React 18 com Vite
- JavaScript, HTML e CSS próprios (sem bibliotecas de componentes ou de gráficos)
- Fonte Archivo, com largura variável
- Deploy na Vercel

## Como rodar no computador

Pré-requisito: Node.js 18 ou mais novo.

```bash
npm install
npm run dev
```

Abra o endereço que aparecer no terminal (normalmente http://localhost:5173).

Para gerar a versão de produção:

```bash
npm run build
npm run preview
```

## Estrutura

```
src/
  App.jsx               layout, navegação e faixa com o visor
  store.jsx             estado global, ações e gravação no navegador
  data/seed.js          base de demonstração
  logic/catalog.js      tipos, canais, níveis e prazos
  logic/priority.js     triagem automática e sugestão de técnicos
  logic/format.js       formatação de datas e durações
  components/           visor, detalhes da ocorrência, gráficos e peças comuns
  pages/                Fila, Registrar, Campo, Gestão, Equipamentos
```
