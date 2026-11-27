import { useMemo, useState } from 'react';
import { useBase } from '../store.jsx';
import { TIPOS, REGIOES, NIVEIS } from '../logic/catalog.js';
import { slaMin, sugerirTecnicos } from '../logic/priority.js';
import { ha, quando } from '../logic/format.js';
import { Nivel, Prazo, Segmentos, Situacao, Vazio } from '../components/Partes.jsx';

const ORDEM_NIVEL = { P1: 0, P2: 1, P3: 2, P4: 3 };

export default function Fila() {
  const { base, triagens, elevadorPorId, predioPorId, tecnicoPorId, agora, setAberta, enviar, setAviso } = useBase();
  const [visao, setVisao] = useState('abertas');
  const [tipo, setTipo] = useState('');
  const [regiao, setRegiao] = useState('');
  const [busca, setBusca] = useState('');

  const ativas = base.ocorrencias.filter((o) => ['aberta', 'despachada', 'em_atendimento'].includes(o.status));
  const contagem = {
    abertas: ativas.length,
    sem: ativas.filter((o) => o.status === 'aberta').length,
    caminho: ativas.filter((o) => o.status === 'despachada').length,
    atendimento: ativas.filter((o) => o.status === 'em_atendimento').length,
  };

  const lista = useMemo(() => {
    let l;
    if (visao === 'encerradas') {
      l = base.ocorrencias
        .filter((o) => ['resolvida', 'cancelada'].includes(o.status))
        .sort((a, b) => (b.resolvidaEm ?? b.canceladaEm ?? b.criadoEm) - (a.resolvidaEm ?? a.canceladaEm ?? a.criadoEm));
    } else {
      l = ativas.filter((o) =>
        visao === 'sem' ? o.status === 'aberta' : visao === 'caminho' ? o.status === 'despachada' : visao === 'atendimento' ? o.status === 'em_atendimento' : true
      );
      // Ordem de atendimento: prioridade, depois quanto do prazo já foi consumido.
      l = l.sort((a, b) => {
        const na = triagens[a.id].nivel;
        const nb = triagens[b.id].nivel;
        if (na !== nb) return ORDEM_NIVEL[na] - ORDEM_NIVEL[nb];
        const ra = (agora - a.criadoEm) / slaMin(na);
        const rb = (agora - b.criadoEm) / slaMin(nb);
        return rb - ra;
      });
    }
    const termo = busca.trim().toLowerCase();
    return l.filter((o) => {
      if (tipo && o.tipo !== tipo) return false;
      const p = predioPorId[o.predioId];
      if (regiao && p.regiao !== regiao) return false;
      if (termo) {
        const alvo = `${o.id} ${p.nome} ${p.cidade} ${o.elevadorId} ${o.descricao} ${TIPOS[o.tipo].nome}`.toLowerCase();
        if (!alvo.includes(termo)) return false;
      }
      return true;
    });
  }, [base, visao, tipo, regiao, busca, agora, triagens]);

  const mostrar = visao === 'encerradas' ? lista.slice(0, 60) : lista;

  function despacharSugerido(oc) {
    const s = sugerirTecnicos(oc, base)[0];
    enviar({ tipo: 'despachar', id: oc.id, tecnicoId: s.tecnico.id });
    setAviso(`${oc.id} despachada para ${s.tecnico.nome}.`);
  }

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <h1>Fila de despacho</h1>
        <p className="intro">Ocorrências em andamento na ordem em que devem ser atendidas: primeiro a prioridade, depois o prazo que está mais perto de estourar.</p>
      </header>

      <div className="filtros">
        <Segmentos
          rotulo="Situação"
          valor={visao}
          onChange={setVisao}
          opcoes={[
            ['abertas', 'Em andamento', contagem.abertas],
            ['sem', 'Sem técnico', contagem.sem],
            ['caminho', 'A caminho', contagem.caminho],
            ['atendimento', 'No local', contagem.atendimento],
            ['encerradas', 'Encerradas'],
          ]}
        />
        <div className="filtros-linha">
          <label className="sr" htmlFor="f-busca">Buscar</label>
          <input id="f-busca" className="busca" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por código, prédio ou relato" />
          <label className="sr" htmlFor="f-tipo">Tipo</label>
          <select id="f-tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="">Todos os tipos</option>
            {Object.entries(TIPOS).map(([k, t]) => (
              <option key={k} value={k}>{t.nome}</option>
            ))}
          </select>
          <label className="sr" htmlFor="f-regiao">Região</label>
          <select id="f-regiao" value={regiao} onChange={(e) => setRegiao(e.target.value)}>
            <option value="">Todas as regiões</option>
            {REGIOES.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </div>
      </div>

      {mostrar.length === 0 ? (
        <Vazio titulo={visao === 'sem' ? 'Todas as ocorrências já têm técnico.' : 'Nenhuma ocorrência com esses filtros.'}>
          <p>Limpe a busca ou escolha outra situação para ver mais resultados.</p>
        </Vazio>
      ) : (
        <ol className="fila" aria-label="Ocorrências">
          {mostrar.map((o) => {
            const tri = triagens[o.id];
            const el = elevadorPorId[o.elevadorId];
            const p = predioPorId[o.predioId];
            const t = tecnicoPorId[o.tecnicoId];
            return (
              <li key={o.id} className={`fila-item fi-${tri.nivel}`}>
                <button className="fila-abrir" onClick={() => setAberta(o.id)} aria-label={`Abrir ${o.id}, ${TIPOS[o.tipo].nome}, ${NIVEIS[tri.nivel].nome}`}>
                  <span className="fila-nivel">
                    <Nivel nivel={tri.nivel} />
                    <small>{tri.pontos} pts</small>
                  </span>
                  <span className="fila-o">
                    <span className="fila-tipo">{TIPOS[o.tipo].nome}{o.presos > 0 && <em className="presos">{o.presos} {o.presos === 1 ? 'pessoa presa' : 'pessoas presas'}</em>}</span>
                    <span className="fila-desc">{o.descricao}</span>
                    <span className="fila-cod">{o.id}, {visao === 'encerradas' ? quando(o.criadoEm, agora) : `registrada ${ha(o.criadoEm, agora)}`}</span>
                  </span>
                  <span className="fila-local">
                    <b>{p.nome}</b>
                    <span>{el.nome}, {el.id}</span>
                    <span className="fraco">{p.cidade}</span>
                  </span>
                  <span className="fila-prazo">
                    {o.status === 'cancelada' ? <Situacao status="cancelada" /> : <Prazo oc={o} nivel={tri.nivel} agora={agora} compacto />}
                  </span>
                </button>
                <span className="fila-tecnico">
                  {o.status === 'aberta' ? (
                    <button className="botao primario pequeno" onClick={() => despacharSugerido(o)} title="Envia para o técnico mais indicado">
                      Despachar
                    </button>
                  ) : (
                    <>
                      <Situacao status={o.status} />
                      {t && <span className="fraco">{t.nome}</span>}
                    </>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {visao === 'encerradas' && lista.length > 60 && <p className="fraco rodape-lista">Mostrando as 60 mais recentes de {lista.length}.</p>}
    </div>
  );
}
