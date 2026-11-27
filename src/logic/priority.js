import { TIPOS, NIVEIS, ESPECIALIDADES } from './catalog.js';

const DIA = 24 * 60 * 60 * 1000;

export function nivelPorPontos(pontos) {
  if (pontos >= 70) return 'P1';
  if (pontos >= 45) return 'P2';
  if (pontos >= 25) return 'P3';
  return 'P4';
}

// Conta ocorrências do mesmo equipamento nos 30 dias anteriores à ocorrência.
export function reincidencias(oc, ocorrencias) {
  const inicio = oc.criadoEm - 30 * DIA;
  return ocorrencias.filter(
    (o) =>
      o.id !== oc.id &&
      o.elevadorId === oc.elevadorId &&
      o.status !== 'cancelada' &&
      o.tipo !== 'preventiva' &&
      o.criadoEm >= inicio &&
      o.criadoEm <= oc.criadoEm
  ).length;
}

/**
 * Triagem automática: soma pontos por fatores de risco e devolve
 * o nível (P1 a P4) com a explicação de cada fator.
 */
export function triagem(oc, base) {
  const { predios, elevadores, ocorrencias } = base;
  const tipo = TIPOS[oc.tipo];
  const fatores = [];
  if (!tipo) return { pontos: 0, nivel: 'P4', fatores, automatico: 'P4' };

  fatores.push({ texto: tipo.nome, pontos: tipo.base });

  if (oc.tipo !== 'passageiro_preso' && Number(oc.presos) > 0) {
    fatores.push({ texto: 'Há pessoas presas na cabine', pontos: 40 });
  }
  if (Number(oc.presos) >= 3) {
    fatores.push({ texto: `${oc.presos} pessoas presas`, pontos: 5 });
  }

  const elevador = elevadores.find((e) => e.id === oc.elevadorId);
  const predio = predios.find((p) => p.id === (elevador?.predioId ?? oc.predioId));

  if (predio?.critico) {
    fatores.push({ texto: `Prédio de uso crítico (${predio.tipo.toLowerCase()})`, pontos: 15 });
  }

  if (elevador && elevador.tipo === 'Elevador') {
    const doPredio = elevadores.filter(
      (e) => e.predioId === elevador.predioId && e.tipo === 'Elevador'
    ).length;
    if (doPredio === 1 && ['parado', 'passageiro_preso', 'desnivelamento', 'porta', 'energia'].includes(oc.tipo)) {
      fatores.push({ texto: 'Único elevador do prédio', pontos: 10 });
    }
  }

  if (oc.elevadorId && oc.tipo !== 'preventiva') {
    const n = reincidencias(oc, ocorrencias);
    if (n >= 4) fatores.push({ texto: `Reincidente: ${n} ocorrências em 30 dias`, pontos: 15 });
    else if (n >= 2) fatores.push({ texto: `Reincidente: ${n} ocorrências em 30 dias`, pontos: 10 });
  }

  if (oc.canal === 'sensor') {
    fatores.push({ texto: 'Detectada automaticamente pelo sensor', pontos: 5 });
  }

  const pontos = fatores.reduce((s, f) => s + f.pontos, 0);
  const automatico = nivelPorPontos(pontos);
  const nivel = oc.nivelManual || automatico;
  return { pontos, nivel, automatico, fatores };
}

export function slaMin(nivel) {
  return NIVEIS[nivel]?.slaMin ?? 1440;
}

// Momento em que o técnico chegou (ou ainda não chegou).
export function chegada(oc) {
  return oc.iniciadaEm ?? null;
}

/**
 * Sugere técnicos para uma ocorrência, do mais indicado para o menos.
 * Considera especialidade, região, carga atual e disponibilidade.
 */
export function sugerirTecnicos(oc, base) {
  const { tecnicos, elevadores, predios, ocorrencias } = base;
  const elevador = elevadores.find((e) => e.id === oc.elevadorId);
  const predio = predios.find((p) => p.id === (elevador?.predioId ?? oc.predioId));
  const esp = TIPOS[oc.tipo]?.especialidade;

  return tecnicos
    .filter((t) => t.ativo)
    .map((t) => {
      const carga = ocorrencias.filter(
        (o) => o.tecnicoId === t.id && ['despachada', 'em_atendimento'].includes(o.status) && o.id !== oc.id
      ).length;
      const motivos = [];
      let pontos = 0;
      if (t.especialidades.includes(esp)) {
        pontos += 40;
        motivos.push(ESPECIALIDADES[esp]);
      }
      const mesmaRegiao = predio && t.regiao === predio.regiao;
      if (mesmaRegiao) {
        pontos += 35;
        motivos.push('mesma região');
      }
      if (carga === 0) {
        pontos += 15;
        motivos.push('livre agora');
      } else {
        pontos -= carga * 14;
        motivos.push(carga === 1 ? '1 atendimento em curso' : `${carga} atendimentos em curso`);
      }
      const eta = (mesmaRegiao ? 25 : 70) + carga * 35;
      return { tecnico: t, pontos, motivos, carga, eta };
    })
    .sort((a, b) => b.pontos - a.pontos || a.eta - b.eta);
}
