import { useEffect, useRef, useState } from 'react';
import { useBase } from '../store.jsx';
import { TIPOS, CANAIS, ETAPAS, STATUS, CAUSAS, NIVEIS } from '../logic/catalog.js';
import { sugerirTecnicos, reincidencias } from '../logic/priority.js';
import { quando, ha, duracao, hora } from '../logic/format.js';
import { Nivel, Situacao, Prazo } from './Partes.jsx';

export function FormResolver({ oc, onFeito, autor }) {
  const { enviar, setAviso } = useBase();
  const [causa, setCausa] = useState('');
  const [solucao, setSolucao] = useState('');
  const [erro, setErro] = useState('');

  function enviarForm(e) {
    e.preventDefault();
    if (!causa) return setErro('Escolha a causa encontrada.');
    if (solucao.trim().length < 8) return setErro('Descreva o que foi feito (pelo menos 8 caracteres).');
    enviar({ tipo: 'resolver', id: oc.id, causa, solucao: solucao.trim(), autor });
    setAviso(`${oc.id} encerrada como resolvida.`);
    onFeito?.();
  }

  return (
    <form className="form-resolver" onSubmit={enviarForm} noValidate>
      <div className="campo">
        <label htmlFor={`causa-${oc.id}`}>Causa encontrada</label>
        <select id={`causa-${oc.id}`} value={causa} onChange={(e) => { setCausa(e.target.value); setErro(''); }}>
          <option value="">Selecione</option>
          {CAUSAS.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <div className="campo">
        <label htmlFor={`sol-${oc.id}`}>O que foi feito</label>
        <textarea id={`sol-${oc.id}`} rows={3} value={solucao} onChange={(e) => { setSolucao(e.target.value); setErro(''); }} placeholder="Ex.: sensor realinhado e porta testada em todos os andares." />
      </div>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <button className="botao primario" type="submit">Encerrar ocorrência</button>
    </form>
  );
}

function Etapas({ oc }) {
  if (oc.status === 'cancelada') {
    return <p className="cancelada-nota">Ocorrência cancelada.</p>;
  }
  const atual = ETAPAS.indexOf(oc.status);
  const momentos = [oc.criadoEm, oc.despachadaEm, oc.iniciadaEm, oc.resolvidaEm];
  return (
    <ol className="etapas">
      {ETAPAS.map((e, i) => (
        <li key={e} className={i < atual ? 'feita' : i === atual ? 'atual' : ''}>
          <span className="etapa-n">{i + 1}</span>
          <span className="etapa-nome">{e === 'aberta' ? 'Registrada' : STATUS[e]}</span>
          {momentos[i] && i <= atual && <span className="etapa-hora">{hora(momentos[i])}</span>}
        </li>
      ))}
    </ol>
  );
}

export default function Detalhe() {
  const { base, enviar, aberta, setAberta, porId, elevadorPorId, predioPorId, tecnicoPorId, triagens, agora, setAviso } = useBase();
  const oc = aberta ? porId[aberta] : null;
  const painel = useRef(null);
  const [ajustando, setAjustando] = useState(false);
  const [novoNivel, setNovoNivel] = useState('');
  const [motivo, setMotivo] = useState('');
  const [nota, setNota] = useState('');
  const [cancelando, setCancelando] = useState(false);
  const [motivoCancel, setMotivoCancel] = useState('Chamado duplicado');

  useEffect(() => {
    setAjustando(false);
    setCancelando(false);
    setNota('');
    setMotivo('');
    if (oc) painel.current?.focus();
  }, [aberta]);

  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && setAberta(null);
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [setAberta]);

  if (!oc) return null;

  const tri = triagens[oc.id];
  const el = elevadorPorId[oc.elevadorId];
  const predio = predioPorId[oc.predioId];
  const tecnico = tecnicoPorId[oc.tecnicoId];
  const ativa = ['aberta', 'despachada', 'em_atendimento'].includes(oc.status);
  const sugestoes = ativa ? sugerirTecnicos(oc, base).slice(0, 3) : [];
  const reinc = reincidencias({ ...oc, criadoEm: agora }, base.ocorrencias);

  function despachar(tecnicoId) {
    enviar({ tipo: 'despachar', id: oc.id, tecnicoId });
    setAviso(`${oc.id} despachada para ${tecnicoPorId[tecnicoId].nome}.`);
  }

  function salvarNivel(e) {
    e.preventDefault();
    if (novoNivel && motivo.trim().length < 4) return;
    enviar({ tipo: 'reclassificar', id: oc.id, nivel: novoNivel || null, motivo: motivo.trim() });
    setAjustando(false);
    setMotivo('');
    setAviso(novoNivel ? `Prioridade de ${oc.id} ajustada para ${novoNivel}.` : `${oc.id} voltou para a triagem automática.`);
  }

  function anotar(e) {
    e.preventDefault();
    if (!nota.trim()) return;
    enviar({ tipo: 'anotar', id: oc.id, texto: nota.trim() });
    setNota('');
  }

  return (
    <div className="detalhe-fundo" onMouseDown={(e) => e.target === e.currentTarget && setAberta(null)}>
      <aside className="detalhe" role="dialog" aria-modal="true" aria-labelledby="detalhe-titulo" tabIndex={-1} ref={painel}>
        <header className="detalhe-topo">
          <div>
            <p className="detalhe-codigo">{oc.id}</p>
            <h2 id="detalhe-titulo">{TIPOS[oc.tipo].nome}</h2>
            <p className="detalhe-local">
              {predio.nome}, {el.nome} <span className="fraco">({el.id})</span>
            </p>
          </div>
          <button className="fechar" onClick={() => setAberta(null)} aria-label="Fechar detalhes">
            <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" /></svg>
          </button>
        </header>

        <Etapas oc={oc} />

        <section className="bloco triagem-bloco">
          <div className="triagem-cabeca">
            <Nivel nivel={tri.nivel} nome grande />
            <div>
              <p className="triagem-pontos">{tri.pontos} pontos na triagem</p>
              {oc.nivelManual && <p className="fraco">Ajustada manualmente. A triagem automática indicou {tri.automatico}.</p>}
            </div>
          </div>
          <ul className="fatores">
            {tri.fatores.map((f) => (
              <li key={f.texto}>
                <span>{f.texto}</span>
                <b>+{f.pontos}</b>
              </li>
            ))}
          </ul>
          {ativa && !ajustando && (
            <button className="link" onClick={() => { setAjustando(true); setNovoNivel(oc.nivelManual || ''); }}>
              Ajustar prioridade
            </button>
          )}
          {ajustando && (
            <form className="ajuste" onSubmit={salvarNivel}>
              <div className="campo">
                <label htmlFor="novo-nivel">Nova prioridade</label>
                <select id="novo-nivel" value={novoNivel} onChange={(e) => setNovoNivel(e.target.value)}>
                  <option value="">Usar triagem automática ({tri.automatico})</option>
                  {Object.keys(NIVEIS).map((n) => (
                    <option key={n} value={n}>{n}, {NIVEIS[n].nome.toLowerCase()}</option>
                  ))}
                </select>
              </div>
              {novoNivel && (
                <div className="campo">
                  <label htmlFor="motivo-nivel">Motivo do ajuste</label>
                  <input id="motivo-nivel" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: cliente informou gestante na cabine" />
                </div>
              )}
              <div className="linha-botoes">
                <button className="botao" type="submit" disabled={novoNivel && motivo.trim().length < 4}>Salvar prioridade</button>
                <button className="link" type="button" onClick={() => setAjustando(false)}>Desistir</button>
              </div>
            </form>
          )}
        </section>

        {oc.status !== 'cancelada' && (
          <section className="bloco">
            <h3>Prazo de chegada</h3>
            <Prazo oc={oc} nivel={tri.nivel} agora={agora} />
            <p className="fraco">Meta para {tri.nivel}: técnico no local em até {duracao(NIVEIS[tri.nivel].slaMin * 60000)}.</p>
          </section>
        )}

        {oc.status === 'aberta' && (
          <section className="bloco">
            <h3>Técnicos indicados</h3>
            <ul className="sugestoes">
              {sugestoes.map((s, i) => (
                <li key={s.tecnico.id}>
                  <div>
                    <p className="sug-nome">
                      {s.tecnico.nome}
                      {i === 0 && <span className="selo">Mais indicado</span>}
                    </p>
                    <p className="fraco">{s.motivos.join(', ')}. Chegada estimada em {s.eta} min.</p>
                  </div>
                  <button className={`botao${i === 0 ? ' primario' : ''}`} onClick={() => despachar(s.tecnico.id)}>
                    Despachar
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {oc.status === 'despachada' && (
          <section className="bloco">
            <h3>Técnico a caminho</h3>
            <p><b>{tecnico.nome}</b>, {tecnico.telefone}</p>
            <p className="fraco">Despachado {ha(oc.despachadaEm, agora)}.</p>
            <div className="linha-botoes">
              <button className="botao primario" onClick={() => { enviar({ tipo: 'iniciar', id: oc.id }); setAviso(`Atendimento de ${oc.id} iniciado.`); }}>
                Registrar chegada do técnico
              </button>
            </div>
            <details className="trocar">
              <summary>Trocar técnico</summary>
              <ul className="sugestoes">
                {sugestoes.filter((s) => s.tecnico.id !== oc.tecnicoId).slice(0, 3).map((s) => (
                  <li key={s.tecnico.id}>
                    <div>
                      <p className="sug-nome">{s.tecnico.nome}</p>
                      <p className="fraco">{s.motivos.join(', ')}. Chegada estimada em {s.eta} min.</p>
                    </div>
                    <button className="botao" onClick={() => despachar(s.tecnico.id)}>Despachar</button>
                  </li>
                ))}
              </ul>
            </details>
          </section>
        )}

        {oc.status === 'em_atendimento' && (
          <section className="bloco">
            <h3>Encerrar atendimento</h3>
            <p className="fraco">{tecnico.nome} está no local desde {hora(oc.iniciadaEm)}.</p>
            <FormResolver oc={oc} />
          </section>
        )}

        {oc.status === 'resolvida' && (
          <section className="bloco">
            <h3>Resolução</h3>
            <dl className="dados">
              <dt>Técnico</dt><dd>{tecnico?.nome}</dd>
              <dt>Causa</dt><dd>{oc.causa}</dd>
              <dt>O que foi feito</dt><dd>{oc.solucao}</dd>
              <dt>Tempo total</dt><dd>{duracao(oc.resolvidaEm - oc.criadoEm)}</dd>
            </dl>
          </section>
        )}

        <section className="bloco">
          <h3>Dados da ocorrência</h3>
          <dl className="dados">
            <dt>Situação</dt><dd><Situacao status={oc.status} /></dd>
            <dt>Registrada</dt><dd>{quando(oc.criadoEm, agora)}, via {CANAIS[oc.canal].toLowerCase()}</dd>
            <dt>Pessoas presas</dt><dd>{oc.presos > 0 ? oc.presos : 'Nenhuma'}</dd>
            <dt>Relato</dt><dd>{oc.descricao}</dd>
            <dt>Contato no local</dt><dd>{oc.contato}</dd>
            <dt>Endereço</dt><dd>{predio.endereco}, {predio.cidade}</dd>
            <dt>Equipamento</dt><dd>{el.modelo}, {el.ano}{el.tipo === 'Elevador' ? `, ${el.andares} paradas` : ''}</dd>
            <dt>Últimos 30 dias</dt><dd>{reinc} {reinc === 1 ? 'ocorrência' : 'ocorrências'} neste equipamento</dd>
          </dl>
        </section>

        <section className="bloco">
          <h3>Histórico</h3>
          <ol className="historico">
            {[...oc.historico].reverse().map((h, i) => (
              <li key={i}>
                <time>{quando(h.em, agora)}</time>
                <p>{h.texto}</p>
                <span className="fraco">{h.autor}</span>
              </li>
            ))}
          </ol>
          {oc.status !== 'cancelada' && (
            <form className="nota" onSubmit={anotar}>
              <label htmlFor="nota" className="sr">Adicionar observação</label>
              <input id="nota" value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Adicionar observação ao histórico" />
              <button className="botao" type="submit" disabled={!nota.trim()}>Adicionar</button>
            </form>
          )}
        </section>

        {['aberta', 'despachada'].includes(oc.status) && (
          <section className="bloco perigo">
            {!cancelando ? (
              <button className="link perigo" onClick={() => setCancelando(true)}>Cancelar ocorrência</button>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); enviar({ tipo: 'cancelar', id: oc.id, motivo: motivoCancel.toLowerCase() }); setAviso(`${oc.id} cancelada.`); }}>
                <div className="campo">
                  <label htmlFor="motivo-cancel">Motivo do cancelamento</label>
                  <select id="motivo-cancel" value={motivoCancel} onChange={(e) => setMotivoCancel(e.target.value)}>
                    <option>Chamado duplicado</option>
                    <option>Cliente resolveu sem visita</option>
                    <option>Registro feito por engano</option>
                  </select>
                </div>
                <div className="linha-botoes">
                  <button className="botao perigo" type="submit">Confirmar cancelamento</button>
                  <button className="link" type="button" onClick={() => setCancelando(false)}>Manter ocorrência</button>
                </div>
              </form>
            )}
          </section>
        )}
      </aside>
    </div>
  );
}
