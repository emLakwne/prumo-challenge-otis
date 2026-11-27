const MIN = 60 * 1000;

export function duracao(ms) {
  const m = Math.max(0, Math.round(ms / MIN));
  if (m < 1) return 'agora';
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h < 24) return r ? `${h} h ${r} min` : `${h} h`;
  const d = Math.floor(h / 24);
  const rh = h % 24;
  return rh ? `${d} d ${rh} h` : `${d} d`;
}

export function ha(ts, agora) {
  const d = duracao(agora - ts);
  return d === 'agora' ? 'agora' : `há ${d}`;
}

const fmtDataHora = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});
const fmtHora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });
const fmtDia = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' });
const fmtSemana = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' });

export function dataHora(ts) {
  return fmtDataHora.format(ts).replace('.', '');
}

export function hora(ts) {
  return fmtHora.format(ts);
}

export function dia(ts) {
  return fmtDia.format(ts);
}

export function semana(ts) {
  return fmtSemana.format(ts).replace('.', '');
}

export function mesmoDia(a, b) {
  const x = new Date(a);
  const y = new Date(b);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
}

export function quando(ts, agora) {
  if (mesmoDia(ts, agora)) return `Hoje, ${hora(ts)}`;
  if (mesmoDia(ts, agora - 86400000)) return `Ontem, ${hora(ts)}`;
  return dataHora(ts);
}

export function pct(v) {
  return `${Math.round(v * 100)}%`;
}
