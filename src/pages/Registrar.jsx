import { useMemo, useState } from 'react';
import { useBase } from '../store.jsx';
import { TIPOS, TIPOS_REGISTRO, CANAIS, NIVEIS } from '../logic/catalog.js';
import { triagem, sugerirTecnicos } from '../logic/priority.js';
import { duracao } from '../logic/format.js';
import { Campo, Nivel, Segmentos } from '../components/Partes.jsx';

const VAZIO = { predioId: '', elevadorId: '', tipo: '', presos: 0, canal: 'central', descricao: '', contatoNome: '', contatoFone: '' };

export default function Registrar({ irPara }) {
  const { base, enviar, setAberta, setAviso, agora } = useBase();
  const [f, setF] = useState(VAZIO);
  const [erros, setErros] = useState({});
  const [autoDespacho, setAutoDespacho] = useState(true);

  const set = (campo, valor) => {
    setF((x) => ({ ...x, [campo]: valor }));
    setErros((e) => ({ ...e, [campo]: undefined }));
  };

  const predio = base.predios.find((p) => p.id === f.predioId);
  const equipamentos = base.elevadores.filter((e) => e.predioId === f.predioId);
  const elevador = base.elevadores.find((e) => e.id === f.elevadorId);
  const ehEscada = elevador?.tipo === 'Escada rolante';
  const tiposDisponiveis = TIPOS_REGISTRO.filter((t) => (ehEscada ? !['passageiro_preso', 'desnivelamento', 'porta'].includes(t) : t !== 'escada' || !elevador));

  // Prévia da triagem, recalculada a cada campo preenchido.
  const previa = useMemo(() => {
    if (!f.elevadorId || !f.tipo) return null;
    const oc = { id: 'nova', criadoEm: agora, elevadorId: f.elevadorId, predioId: f.predioId, tipo: f.tipo, presos: f.presos, canal: f.canal };
    return { tri: triagem(oc, base), sug: sugerirTecnicos(oc, base)[0] };
  }, [f, base, agora]);

  function validar() {
    const e = {};
    if (!f.predioId) e.predioId = 'Escolha o prédio do chamado.';
    if (!f.elevadorId) e.elevadorId = 'Escolha o equipamento com problema.';
    if (!f.tipo) e.tipo = 'Escolha o que aconteceu.';
    if (f.descricao.trim().length < 10) e.descricao = 'Descreva a situação com pelo menos 10 caracteres.';
    if (f.contatoFone && f.contatoFone.replace(/\D/g, '').length < 10) e.contatoFone = 'Informe o telefone com DDD.';
    return e;
  }

  function registrar(ev) {
    ev.preventDefault();
    const e = validar();
    setErros(e);
    if (Object.keys(e).length) {
      const primeiro = document.getElementById(`r-${Object.keys(e)[0]}`);
      primeiro?.focus();
      return;
    }
    const contato = f.contatoNome || f.contatoFone ? [f.contatoNome.trim(), f.contatoFone.trim()].filter(Boolean).join(', ') : predio.contato;
    const id = `OC-${base.sequencia + 1}`;
    enviar({
      tipo: 'registrar',
      canalNome: CANAIS[f.canal],
      dados: {
        predioId: f.predioId,
        elevadorId: f.elevadorId,
        tipo: f.tipo,
        presos: Number(f.presos) || 0,
        canal: f.canal,
        descricao: f.descricao.trim(),
        contato,
      },
    });
    const nivel = previa?.tri.nivel;
    if (autoDespacho && previa?.sug && nivel && ['P1', 'P2'].includes(nivel)) {
      enviar({ tipo: 'despachar', id, tecnicoId: previa.sug.tecnico.id, autor: 'Sistema' });
      setAviso(`${id} registrada como ${nivel} e despachada para ${previa.sug.tecnico.nome}.`);
    } else {
      setAviso(`${id} registrada como ${nivel}.`);
    }
    setF(VAZIO);
    irPara('fila');
    setAberta(id);
  }

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <h1>Registrar ocorrência</h1>
        <p className="intro">Preencha o que o cliente relatou. A prioridade é calculada enquanto você digita.</p>
      </header>

      <form className="registro" onSubmit={registrar} noValidate>
        <div className="registro-campos">
          <fieldset>
            <legend>Onde</legend>
            <div className="duas">
              <Campo rotulo="Prédio" id="r-predioId" erro={erros.predioId}>
                <select id="r-predioId" value={f.predioId} onChange={(e) => { set('predioId', e.target.value); set('elevadorId', ''); }}>
                  <option value="">Selecione o prédio</option>
                  {base.predios.map((p) => (
                    <option key={p.id} value={p.id}>{p.nome}, {p.cidade}</option>
                  ))}
                </select>
              </Campo>
              <Campo rotulo="Equipamento" id="r-elevadorId" erro={erros.elevadorId} ajuda={!f.predioId ? 'Escolha o prédio primeiro.' : undefined}>
                <select id="r-elevadorId" value={f.elevadorId} disabled={!f.predioId} onChange={(e) => {
                  const novo = base.elevadores.find((x) => x.id === e.target.value);
                  set('elevadorId', e.target.value);
                  if (novo?.tipo === 'Escada rolante' && ['passageiro_preso', 'desnivelamento', 'porta'].includes(f.tipo)) set('tipo', '');
                  if (novo?.tipo === 'Elevador' && f.tipo === 'escada') set('tipo', '');
                }}>
                  <option value="">Selecione</option>
                  {equipamentos.map((e) => (
                    <option key={e.id} value={e.id}>{e.nome} ({e.id})</option>
                  ))}
                </select>
              </Campo>
            </div>
            {predio && (
              <p className="nota-predio">
                {predio.endereco}, {predio.cidade}. {predio.tipo}{predio.critico ? ', uso crítico' : ''}.
              </p>
            )}
          </fieldset>

          <fieldset>
            <legend id="r-tipo-legenda">O que aconteceu</legend>
            <div className="tipos" role="radiogroup" aria-labelledby="r-tipo-legenda">
              {tiposDisponiveis.map((t, i) => (
                <label key={t} className={`tipo-opcao${f.tipo === t ? ' marcado' : ''}`}>
                  <input id={i === 0 ? 'r-tipo' : undefined} type="radio" name="tipo" value={t} checked={f.tipo === t} onChange={() => { set('tipo', t); if (t === 'passageiro_preso' && !f.presos) set('presos', 1); }} />
                  <b>{TIPOS[t].nome}</b>
                  <span>{TIPOS[t].resumo}</span>
                </label>
              ))}
            </div>
            {erros.tipo && <p className="erro" role="alert">{erros.tipo}</p>}

            {!ehEscada && (
              <div className="presos-linha">
                <span id="r-presos-rot">Pessoas presas na cabine</span>
                <div className="contador" role="group" aria-labelledby="r-presos-rot">
                  <button type="button" onClick={() => set('presos', Math.max(0, f.presos - 1))} aria-label="Diminuir">−</button>
                  <output aria-live="polite">{f.presos}</output>
                  <button type="button" onClick={() => set('presos', Math.min(20, f.presos + 1))} aria-label="Aumentar">+</button>
                </div>
              </div>
            )}
          </fieldset>

          <fieldset>
            <legend>Como chegou</legend>
            <Segmentos
              rotulo="Canal de entrada"
              valor={f.canal}
              onChange={(v) => set('canal', v)}
              opcoes={['central', 'app', 'sensor', 'tecnico'].map((c) => [c, CANAIS[c]])}
            />
            <Campo rotulo="Relato" id="r-descricao" erro={erros.descricao} ajuda="O que o cliente viu, em qual andar, se há alguém em risco.">
              <textarea id="r-descricao" rows={4} value={f.descricao} onChange={(e) => set('descricao', e.target.value)} placeholder="Ex.: cabine parou entre o 4º e o 5º andar, passageiro fala pelo interfone." />
            </Campo>
            <div className="duas">
              <Campo rotulo="Contato no local" id="r-contatoNome" ajuda={predio ? `Se ficar em branco: ${predio.contato}` : undefined}>
                <input id="r-contatoNome" value={f.contatoNome} onChange={(e) => set('contatoNome', e.target.value)} placeholder="Nome de quem ligou" autoComplete="off" />
              </Campo>
              <Campo rotulo="Telefone" id="r-contatoFone" erro={erros.contatoFone}>
                <input id="r-contatoFone" inputMode="tel" value={f.contatoFone} onChange={(e) => set('contatoFone', e.target.value)} placeholder="(11) 90000-0000" autoComplete="off" />
              </Campo>
            </div>
          </fieldset>
        </div>

        <aside className="previa" aria-live="polite">
          <h2>Triagem automática</h2>
          {!previa ? (
            <p className="fraco">Escolha o equipamento e o que aconteceu para ver a prioridade e o técnico indicado.</p>
          ) : (
            <>
              <div className="previa-nivel">
                <Nivel nivel={previa.tri.nivel} nome grande />
                <span>{previa.tri.pontos} pontos</span>
              </div>
              <ul className="fatores">
                {previa.tri.fatores.map((x) => (
                  <li key={x.texto}><span>{x.texto}</span><b>+{x.pontos}</b></li>
                ))}
              </ul>
              <dl className="dados curta">
                <dt>Meta de chegada</dt>
                <dd>{duracao(NIVEIS[previa.tri.nivel].slaMin * 60000)}</dd>
                <dt>Técnico indicado</dt>
                <dd>{previa.sug.tecnico.nome}, cerca de {previa.sug.eta} min</dd>
              </dl>
              {['P1', 'P2'].includes(previa.tri.nivel) && (
                <label className="checar">
                  <input type="checkbox" checked={autoDespacho} onChange={(e) => setAutoDespacho(e.target.checked)} />
                  Despachar {previa.sug.tecnico.nome.split(' ')[0]} assim que registrar
                </label>
              )}
            </>
          )}
          <button className="botao primario largo" type="submit">Registrar ocorrência</button>
        </aside>
      </form>
    </div>
  );
}
