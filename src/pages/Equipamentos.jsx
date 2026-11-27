import { Fragment, useState } from 'react';
import { useBase } from '../store.jsx';
import { TIPOS, REGIOES } from '../logic/catalog.js';
import { quando } from '../logic/format.js';
import { Nivel, Situacao } from '../components/Partes.jsx';

const DIA = 86400000;

export default function Equipamentos() {
  const { base, triagens, agora, setAberta } = useBase();
  const [regiao, setRegiao] = useState('');
  const [busca, setBusca] = useState('');
  const [expandido, setExpandido] = useState(null);

  const termo = busca.trim().toLowerCase();
  const predios = base.predios.filter((p) => {
    if (regiao && p.regiao !== regiao) return false;
    if (!termo) return true;
    const els = base.elevadores.filter((e) => e.predioId === p.id).map((e) => `${e.id} ${e.nome}`).join(' ');
    return `${p.nome} ${p.cidade} ${p.endereco} ${els}`.toLowerCase().includes(termo);
  });

  function situacao(el) {
    const doEl = base.ocorrencias.filter((o) => o.elevadorId === el.id && o.status !== 'cancelada' && o.tipo !== 'preventiva');
    const aberta = doEl.find((o) => ['aberta', 'despachada', 'em_atendimento'].includes(o.status));
    const em30 = doEl.filter((o) => o.criadoEm >= agora - 30 * DIA).length;
    const diasPrev = Math.floor((agora - el.ultimaPreventiva) / DIA);
    let estado = 'ok';
    let texto = 'Operando';
    if (aberta) {
      estado = 'falha';
      texto = 'Com ocorrência em andamento';
    } else if (em30 >= 6) {
      estado = 'atencao';
      texto = 'Reincidente';
    } else if (diasPrev > 90) {
      estado = 'atencao';
      texto = 'Preventiva vencida';
    }
    return { doEl, aberta, em30, diasPrev, estado, texto };
  }

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <h1>Equipamentos</h1>
        <p className="intro">Todos os elevadores e escadas da carteira, com a situação atual e o histórico de cada um.</p>
      </header>

      <div className="filtros">
        <div className="filtros-linha">
          <label className="sr" htmlFor="e-busca">Buscar</label>
          <input id="e-busca" className="busca" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar prédio, cidade ou código do equipamento" />
          <label className="sr" htmlFor="e-regiao">Região</label>
          <select id="e-regiao" value={regiao} onChange={(e) => setRegiao(e.target.value)}>
            <option value="">Todas as regiões</option>
            {REGIOES.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </div>
      </div>

      {predios.length === 0 && <p className="vazio-titulo">Nenhum prédio encontrado com essa busca.</p>}

      <div className="predios">
        {predios.map((p) => {
          const els = base.elevadores.filter((e) => e.predioId === p.id);
          return (
            <section key={p.id} className="predio">
              <header>
                <h2>{p.nome}</h2>
                <p>
                  {p.endereco}, {p.cidade}. {p.tipo}
                  {p.critico && <span className="selo critico">Uso crítico</span>}
                </p>
              </header>
              <table className="tabela equipamentos">
                <thead>
                  <tr>
                    <th>Equipamento</th>
                    <th>Modelo</th>
                    <th className="num">Ano</th>
                    <th>Última preventiva</th>
                    <th className="num">Em 30 dias</th>
                    <th>Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {els.map((el) => {
                    const s = situacao(el);
                    const aberto = expandido === el.id;
                    return (
                      <Fragment key={el.id}>
                        <tr className={`eq-linha${aberto ? ' aberto' : ''}`}>
                          <td>
                            <button className="eq-botao" aria-expanded={aberto} onClick={() => setExpandido(aberto ? null : el.id)}>
                              <b>{el.id}</b> {el.nome}
                            </button>
                          </td>
                          <td data-rotulo="Modelo">{el.modelo}</td>
                          <td data-rotulo="Ano" className="num">{el.ano}</td>
                          <td data-rotulo="Última preventiva" className={s.diasPrev > 90 ? 'vencida' : ''}>
                            há {s.diasPrev} dias
                            {el.preventivaAgendada && <span className="feito"> nova programada</span>}
                          </td>
                          <td data-rotulo="Em 30 dias" className="num">{s.em30}</td>
                          <td data-rotulo="Situação">
                            <span className={`estado e-${s.estado}`}>{s.texto}</span>
                          </td>
                        </tr>
                        {aberto && (
                          <tr className="eq-historico">
                            <td colSpan={6}>
                              {s.doEl.length === 0 ? (
                                <p className="fraco">Sem ocorrências registradas.</p>
                              ) : (
                                <ul>
                                  {[...s.doEl].reverse().slice(0, 8).map((o) => (
                                    <li key={o.id}>
                                      <button className="eq-oc" onClick={() => setAberta(o.id)}>
                                        <Nivel nivel={triagens[o.id].nivel} />
                                        <span>{TIPOS[o.tipo].nome}</span>
                                        <span className="fraco">{o.id}, {quando(o.criadoEm, agora)}</span>
                                        <Situacao status={o.status} />
                                      </button>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </section>
          );
        })}
      </div>
    </div>
  );
}
