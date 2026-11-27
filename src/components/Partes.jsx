import { NIVEIS, STATUS } from '../logic/catalog.js';
import { slaMin } from '../logic/priority.js';
import { duracao } from '../logic/format.js';

export function Nivel({ nivel, nome = false, grande = false }) {
  return (
    <span className={`nivel n-${nivel}${grande ? ' grande' : ''}`}>
      <b>{nivel}</b>
      {nome && <span>{NIVEIS[nivel].nome}</span>}
    </span>
  );
}

export function Situacao({ status }) {
  return <span className={`situacao s-${status}`}>{STATUS[status]}</span>;
}

/**
 * Barra do prazo de chegada do técnico (SLA). Enche conforme o tempo passa
 * e muda de cor quando o prazo estoura.
 */
export function Prazo({ oc, nivel, agora, compacto = false }) {
  const meta = slaMin(nivel) * 60000;
  const fim = oc.iniciadaEm ?? (['resolvida', 'cancelada'].includes(oc.status) ? oc.resolvidaEm ?? oc.canceladaEm : agora);
  const usado = Math.max(0, fim - oc.criadoEm);
  const razao = usado / meta;
  const chegou = Boolean(oc.iniciadaEm);
  let texto;
  if (chegou) texto = razao <= 1 ? `Chegada em ${duracao(usado)}` : `Chegada com ${duracao(usado - meta)} de atraso`;
  else if (razao <= 1) texto = `${duracao(meta - usado)} para o prazo`;
  else texto = `Prazo estourado há ${duracao(usado - meta)}`;
  const estado = razao > 1 ? 'estourado' : razao > 0.7 ? 'perto' : 'ok';
  return (
    <div className={`prazo p-${estado}${compacto ? ' compacto' : ''}`}>
      <div className="prazo-trilho" aria-hidden="true">
        <i style={{ width: `${Math.min(100, razao * 100)}%` }} />
      </div>
      <span>{texto}</span>
    </div>
  );
}

export function Campo({ rotulo, ajuda, erro, children, id }) {
  return (
    <div className={`campo${erro ? ' com-erro' : ''}`}>
      <label htmlFor={id}>{rotulo}</label>
      {children}
      {ajuda && !erro && <small>{ajuda}</small>}
      {erro && (
        <small className="erro" role="alert">
          {erro}
        </small>
      )}
    </div>
  );
}

export function Segmentos({ opcoes, valor, onChange, rotulo }) {
  return (
    <div className="segmentos" role="radiogroup" aria-label={rotulo}>
      {opcoes.map(([v, nome, extra]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={valor === v}
          className={valor === v ? 'ativo' : ''}
          onClick={() => onChange(v)}
        >
          {nome}
          {extra != null && <em>{extra}</em>}
        </button>
      ))}
    </div>
  );
}

export function Vazio({ titulo, children }) {
  return (
    <div className="vazio">
      <p className="vazio-titulo">{titulo}</p>
      {children}
    </div>
  );
}
