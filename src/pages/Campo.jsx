import { useState } from 'react';
import { useBase } from '../store.jsx';
import { TIPOS, ESPECIALIDADES } from '../logic/catalog.js';
import { ha, hora, mesmoDia } from '../logic/format.js';
import { Nivel, Prazo, Vazio } from '../components/Partes.jsx';
import { FormResolver } from '../components/Detalhe.jsx';

const ORDEM = { P1: 0, P2: 1, P3: 2, P4: 3 };

export default function Campo() {
  const { base, triagens, elevadorPorId, predioPorId, agora, enviar, setAviso, setAberta } = useBase();
  const [tecId, setTecId] = useState(() => {
    try {
      return localStorage.getItem('prumo:tecnico') || 'T02';
    } catch {
      return 'T02';
    }
  });

  function escolher(id) {
    setTecId(id);
    try {
      localStorage.setItem('prumo:tecnico', id);
    } catch {
      /* ignora */
    }
  }

  const tec = base.tecnicos.find((t) => t.id === tecId);
  const minhas = base.ocorrencias
    .filter((o) => o.tecnicoId === tecId && ['despachada', 'em_atendimento'].includes(o.status))
    .sort((a, b) => (a.status === 'em_atendimento' ? -1 : 0) - (b.status === 'em_atendimento' ? -1 : 0) || ORDEM[triagens[a.id].nivel] - ORDEM[triagens[b.id].nivel]);
  const hoje = base.ocorrencias.filter((o) => o.tecnicoId === tecId && o.status === 'resolvida' && mesmoDia(o.resolvidaEm, agora));

  return (
    <div className="pagina campo-pagina">
      <header className="pagina-topo">
        <h1>Técnico em campo</h1>
        <p className="intro">A tela que o técnico usa no celular: as ordens recebidas, a chegada ao local e o encerramento com a causa encontrada.</p>
      </header>

      <div className="campo-escolha">
        <label htmlFor="c-tec">Entrar como</label>
        <select id="c-tec" value={tecId} onChange={(e) => escolher(e.target.value)}>
          {base.tecnicos.map((t) => {
            const n = base.ocorrencias.filter((o) => o.tecnicoId === t.id && ['despachada', 'em_atendimento'].includes(o.status)).length;
            return (
              <option key={t.id} value={t.id}>
                {t.nome}{n ? ` (${n} ${n === 1 ? 'ordem' : 'ordens'})` : ''}
              </option>
            );
          })}
        </select>
      </div>

      <div className="celular">
        <div className="celular-topo">
          <div>
            <p className="celular-nome">{tec.nome}</p>
            <p className="fraco">{tec.regiao}. {tec.especialidades.map((e) => ESPECIALIDADES[e]).join(', ')}.</p>
          </div>
          <div className="celular-numeros">
            <span><b>{minhas.length}</b> abertas</span>
            <span><b>{hoje.length}</b> feitas hoje</span>
          </div>
        </div>

        {minhas.length === 0 ? (
          <Vazio titulo="Nenhuma ordem para você agora.">
            <p>Quando a central despachar uma ocorrência, ela aparece aqui.</p>
          </Vazio>
        ) : (
          <ol className="ordens">
            {minhas.map((o) => {
              const tri = triagens[o.id];
              const el = elevadorPorId[o.elevadorId];
              const p = predioPorId[o.predioId];
              const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.endereco}, ${p.cidade}`)}`;
              return (
                <li key={o.id} className={`ordem o-${tri.nivel}`}>
                  <div className="ordem-cabeca">
                    <Nivel nivel={tri.nivel} nome />
                    <span className="fraco">{o.id}, recebida {ha(o.despachadaEm, agora)}</span>
                  </div>
                  <h2>{TIPOS[o.tipo].nome}</h2>
                  {o.presos > 0 && <p className="alerta-presos">{o.presos} {o.presos === 1 ? 'pessoa presa' : 'pessoas presas'} na cabine</p>}
                  <p>{o.descricao}</p>
                  <dl className="dados curta">
                    <dt>Local</dt>
                    <dd>{p.nome}, {el.nome} ({el.id})</dd>
                    <dt>Endereço</dt>
                    <dd><a href={mapa} target="_blank" rel="noreferrer">{p.endereco}, {p.cidade}</a></dd>
                    <dt>Contato</dt>
                    <dd>{o.contato}</dd>
                  </dl>
                  <Prazo oc={o} nivel={tri.nivel} agora={agora} />
                  {o.status === 'despachada' ? (
                    <button className="botao primario largo" onClick={() => { enviar({ tipo: 'iniciar', id: o.id }); setAviso(`Chegada registrada em ${o.id}.`); }}>
                      Cheguei no local
                    </button>
                  ) : (
                    <div className="ordem-resolver">
                      <p className="fraco">No local desde {hora(o.iniciadaEm)}.</p>
                      <FormResolver oc={o} autor={tec.nome} />
                    </div>
                  )}
                  <button className="link" onClick={() => setAberta(o.id)}>Ver histórico completo</button>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
