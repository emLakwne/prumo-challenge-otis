import { createContext, useContext, useEffect, useMemo, useReducer, useState } from 'react';
import { gerarBase } from './data/seed.js';
import { triagem } from './logic/priority.js';

const CHAVE = 'prumo:base:v1';
const HORA = 60 * 60 * 1000;

const CAMPOS_TEMPO = ['criadoEm', 'despachadaEm', 'iniciadaEm', 'resolvidaEm', 'canceladaEm'];

// A base de demonstração é deslocada para "agora" quando o site é reaberto
// depois de muito tempo, para os painéis nunca aparecerem vazios.
function atualizarRelogio(base) {
  const agora = Date.now();
  const passou = agora - (base.ajustadoEm || agora);
  if (passou < 6 * HORA) return base;
  const mover = (t) => (typeof t === 'number' ? t + passou : t);
  return {
    ...base,
    ajustadoEm: agora,
    elevadores: base.elevadores.map((e) => ({ ...e, ultimaPreventiva: mover(e.ultimaPreventiva) })),
    ocorrencias: base.ocorrencias.map((o) => {
      const n = { ...o, historico: o.historico.map((h) => ({ ...h, em: mover(h.em) })) };
      CAMPOS_TEMPO.forEach((c) => {
        if (n[c]) n[c] = mover(n[c]);
      });
      return n;
    }),
  };
}

function carregar() {
  try {
    const salvo = localStorage.getItem(CHAVE);
    if (salvo) return atualizarRelogio(JSON.parse(salvo));
  } catch {
    /* armazenamento indisponível: segue com a base nova */
  }
  return gerarBase();
}

function nomeTecnico(base, id) {
  return base.tecnicos.find((t) => t.id === id)?.nome ?? 'técnico';
}

function atualizarOc(base, id, fn) {
  return {
    ...base,
    ocorrencias: base.ocorrencias.map((o) => (o.id === id ? fn(o) : o)),
  };
}

function evento(texto, autor) {
  return { em: Date.now(), texto, autor };
}

function reducer(base, acao) {
  switch (acao.tipo) {
    case 'registrar': {
      const id = `OC-${base.sequencia + 1}`;
      const agora = Date.now();
      const nova = {
        ...acao.dados,
        id,
        criadoEm: agora,
        status: 'aberta',
        tecnicoId: null,
        historico: [],
      };
      const tri = triagem(nova, base);
      nova.nivelRegistro = tri.nivel;
      nova.historico.push(evento(`Registrada via ${acao.canalNome}. Triagem: ${tri.nivel} (${tri.pontos} pontos).`, 'Central'));
      return { ...base, sequencia: base.sequencia + 1, ocorrencias: [...base.ocorrencias, nova] };
    }
    case 'despachar':
      return atualizarOc(base, acao.id, (o) => ({
        ...o,
        status: 'despachada',
        tecnicoId: acao.tecnicoId,
        despachadaEm: Date.now(),
        historico: [
          ...o.historico,
          evento(
            o.tecnicoId && o.tecnicoId !== acao.tecnicoId
              ? `Técnico trocado: ${nomeTecnico(base, o.tecnicoId)} por ${nomeTecnico(base, acao.tecnicoId)}.`
              : `Despachada para ${nomeTecnico(base, acao.tecnicoId)}.`,
            acao.autor || 'Central'
          ),
        ],
      }));
    case 'iniciar':
      return atualizarOc(base, acao.id, (o) => ({
        ...o,
        status: 'em_atendimento',
        iniciadaEm: Date.now(),
        historico: [...o.historico, evento('Técnico chegou ao local e iniciou o atendimento.', nomeTecnico(base, o.tecnicoId))],
      }));
    case 'resolver':
      return atualizarOc(base, acao.id, (o) => ({
        ...o,
        status: 'resolvida',
        resolvidaEm: Date.now(),
        causa: acao.causa,
        solucao: acao.solucao,
        historico: [...o.historico, evento(`Resolvida. Causa: ${acao.causa}.`, nomeTecnico(base, o.tecnicoId))],
      }));
    case 'cancelar':
      return atualizarOc(base, acao.id, (o) => ({
        ...o,
        status: 'cancelada',
        canceladaEm: Date.now(),
        historico: [...o.historico, evento(`Cancelada: ${acao.motivo}.`, 'Central')],
      }));
    case 'reclassificar':
      return atualizarOc(base, acao.id, (o) => ({
        ...o,
        nivelManual: acao.nivel || null,
        historico: [
          ...o.historico,
          evento(
            acao.nivel ? `Prioridade ajustada manualmente para ${acao.nivel}. Motivo: ${acao.motivo}.` : 'Prioridade voltou para a triagem automática.',
            'Central'
          ),
        ],
      }));
    case 'anotar':
      return atualizarOc(base, acao.id, (o) => ({
        ...o,
        historico: [...o.historico, evento(acao.texto, acao.autor || 'Central')],
      }));
    case 'preventiva': {
      const agora = Date.now();
      return {
        ...base,
        elevadores: base.elevadores.map((e) => (e.id === acao.elevadorId ? { ...e, preventivaAgendada: agora } : e)),
      };
    }
    case 'restaurar':
      return gerarBase();
    default:
      return base;
  }
}

const Contexto = createContext(null);

export function ProvedorBase({ children }) {
  const [base, enviar] = useReducer(reducer, null, carregar);
  const [agora, setAgora] = useState(Date.now());
  const [aberta, setAberta] = useState(null);
  const [aviso, setAviso] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(base));
    } catch {
      /* sem armazenamento: os dados valem só nesta aba */
    }
  }, [base]);

  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 4200);
    return () => clearTimeout(t);
  }, [aviso]);

  // Tudo o que as telas precisam, calculado uma vez por mudança.
  const derivado = useMemo(() => {
    const porId = Object.fromEntries(base.ocorrencias.map((o) => [o.id, o]));
    const elevadorPorId = Object.fromEntries(base.elevadores.map((e) => [e.id, e]));
    const predioPorId = Object.fromEntries(base.predios.map((p) => [p.id, p]));
    const tecnicoPorId = Object.fromEntries(base.tecnicos.map((t) => [t.id, t]));
    const triagens = {};
    base.ocorrencias.forEach((o) => {
      triagens[o.id] = triagem(o, base);
    });
    return { porId, elevadorPorId, predioPorId, tecnicoPorId, triagens };
  }, [base]);

  const valor = useMemo(
    () => ({ base, enviar, agora, aberta, setAberta, aviso, setAviso, ...derivado }),
    [base, agora, aberta, aviso, derivado]
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useBase() {
  return useContext(Contexto);
}
