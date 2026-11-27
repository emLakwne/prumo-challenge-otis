import { useState } from 'react';

/** Colunas por dia, uma série. Passar o mouse mostra o valor do dia. */
export function Colunas({ dados, altura = 160, rotuloValor }) {
  const [foco, setFoco] = useState(null);
  const max = Math.max(1, ...dados.map((d) => d.valor));
  const passo = max > 12 ? 5 : max > 6 ? 2 : 1;
  const topo = Math.ceil(max / passo) * passo;
  const linhas = [];
  for (let v = 0; v <= topo; v += passo * (topo / passo > 4 ? 2 : 1)) linhas.push(v);
  const marcarCada = dados.length > 14 ? 5 : dados.length > 7 ? 2 : 1;

  return (
    <div className="g-colunas" onMouseLeave={() => setFoco(null)}>
      <div className="g-eixo-y" style={{ height: altura }}>
        {linhas.map((v) => (
          <span key={v} style={{ bottom: `${(v / topo) * 100}%` }}>{v}</span>
        ))}
      </div>
      <div className="g-area" style={{ height: altura }}>
        {linhas.map((v) => (
          <i key={v} className="g-grade" style={{ bottom: `${(v / topo) * 100}%` }} />
        ))}
        <div className="g-barras">
          {dados.map((d, i) => (
            <button
              type="button"
              key={d.chave}
              className={`g-col${foco === i ? ' foco' : ''}`}
              onMouseEnter={() => setFoco(i)}
              onFocus={() => setFoco(i)}
              onBlur={() => setFoco(null)}
              aria-label={`${d.rotuloLongo}: ${rotuloValor(d)}`}
            >
              <i style={{ height: `${(d.valor / topo) * 100}%` }} />
            </button>
          ))}
        </div>
        {foco != null && (
          <div className="g-dica" style={{ left: `${((foco + 0.5) / dados.length) * 100}%` }}>
            <b>{dados[foco].rotuloLongo}</b>
            <span>{rotuloValor(dados[foco])}</span>
          </div>
        )}
      </div>
      <div className="g-eixo-x">
        {dados.map((d, i) => (
          <span key={d.chave}>{(dados.length - 1 - i) % marcarCada === 0 ? d.rotulo : ''}</span>
        ))}
      </div>
    </div>
  );
}

/** Barras horizontais com rótulo e valor à direita. Meta opcional como traço. */
export function Barras({ dados, formatar = (v) => v, maximo }) {
  const max = maximo ?? Math.max(1, ...dados.map((d) => Math.max(d.valor, d.meta ?? 0)));
  return (
    <ul className="g-barrash">
      {dados.map((d) => (
        <li key={d.chave} title={d.dica}>
          <span className="gb-rotulo">{d.rotulo}</span>
          <span className="gb-trilho">
            <i className={d.classe || ''} style={{ width: `${(d.valor / max) * 100}%` }} />
            {d.meta != null && <b className="gb-meta" style={{ left: `${(d.meta / max) * 100}%` }} aria-hidden="true" />}
          </span>
          <span className="gb-valor">{formatar(d.valor, d)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Faixa de 24 horas, mais escuro onde há mais ocorrências. */
export function FaixaHoras({ valores }) {
  const [foco, setFoco] = useState(null);
  const max = Math.max(1, ...valores);
  return (
    <div className="g-horas" onMouseLeave={() => setFoco(null)}>
      <div className="gh-celulas">
        {valores.map((v, h) => {
          const nivel = v === 0 ? 0 : Math.min(5, Math.ceil((v / max) * 5));
          return (
            <button
              type="button"
              key={h}
              className={`gh-c gh-${nivel}${foco === h ? ' foco' : ''}`}
              onMouseEnter={() => setFoco(h)}
              onFocus={() => setFoco(h)}
              onBlur={() => setFoco(null)}
              aria-label={`${h} h: ${v} ocorrências`}
            />
          );
        })}
      </div>
      <div className="gh-eixo">
        {[0, 6, 12, 18, 23].map((h) => (
          <span key={h} style={{ left: `${((h + 0.5) / 24) * 100}%` }}>{h} h</span>
        ))}
      </div>
      <p className="gh-leitura" aria-live="polite">
        {foco == null ? 'Passe o mouse sobre a faixa para ver cada hora.' : `Das ${foco} h às ${foco} h 59: ${valores[foco]} ${valores[foco] === 1 ? 'ocorrência' : 'ocorrências'}.`}
      </p>
    </div>
  );
}
