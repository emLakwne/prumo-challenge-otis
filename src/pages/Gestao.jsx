import { useMemo, useState } from 'react';
import { useBase } from '../store.jsx';
import { TIPOS, NIVEIS } from '../logic/catalog.js';
import { slaMin } from '../logic/priority.js';
import { dia, semana, duracao, pct, ha } from '../logic/format.js';
import { Segmentos } from '../components/Partes.jsx';
import { Colunas, Barras, FaixaHoras } from '../components/Graficos.jsx';

const DIA = 86400000;

export default function Gestao({ irPara }) {
  const { base, triagens, elevadorPorId, predioPorId, agora, enviar, setAviso } = useBase();
  const [dias, setDias] = useState(30);

  const m = useMemo(() => {
    const inicio = agora - dias * DIA;
    const anterior = agora - 2 * dias * DIA;
    const validas = base.ocorrencias.filter((o) => o.status !== 'cancelada' && o.tipo !== 'preventiva');
    const periodo = validas.filter((o) => o.criadoEm >= inicio);
    const antes = validas.filter((o) => o.criadoEm >= anterior && o.criadoEm < inicio);
    const comChegada = periodo.filter((o) => o.iniciadaEm);
    const tempoChegada = (o) => (o.iniciadaEm - o.criadoEm) / 60000;
    const media = comChegada.length ? comChegada.reduce((s, o) => s + tempoChegada(o), 0) / comChegada.length : 0;
    const noPrazo = comChegada.filter((o) => tempoChegada(o) <= slaMin(triagens[o.id].nivel)).length;
    const resgates = periodo.filter((o) => o.presos > 0).reduce((s, o) => s + Number(o.presos), 0);
    const emAberto = base.ocorrencias.filter((o) => ['aberta', 'despachada', 'em_atendimento'].includes(o.status));

    // Volume por dia.
    const porDia = [];
    for (let i = dias - 1; i >= 0; i--) {
      const d0 = new Date(agora - i * DIA);
      d0.setHours(0, 0, 0, 0);
      const ini = d0.getTime();
      const fim = ini + DIA;
      const doDia = validas.filter((o) => o.criadoEm >= ini && o.criadoEm < fim);
      porDia.push({
        chave: ini,
        valor: doDia.length,
        criticas: doDia.filter((o) => triagens[o.id].nivel === 'P1').length,
        rotulo: dias <= 7 ? semana(ini) : dia(ini),
        rotuloLongo: `${semana(ini)}, ${dia(ini)}`,
      });
    }

    const contar = (lista, chave) => {
      const c = {};
      lista.forEach((o) => {
        const k = chave(o);
        c[k] = (c[k] || 0) + 1;
      });
      return Object.entries(c).sort((a, b) => b[1] - a[1]);
    };

    const porTipo = contar(periodo, (o) => o.tipo).map(([k, v]) => ({ chave: k, rotulo: TIPOS[k].nome, valor: v }));

    const porNivel = Object.keys(NIVEIS).map((n) => {
      const l = comChegada.filter((o) => triagens[o.id].nivel === n);
      const med = l.length ? l.reduce((s, o) => s + tempoChegada(o), 0) / l.length : 0;
      return {
        chave: n,
        rotulo: `${n}, ${NIVEIS[n].nome.toLowerCase()}`,
        valor: med,
        meta: NIVEIS[n].slaMin,
        qtd: l.length,
        classe: med > NIVEIS[n].slaMin ? 'acima' : '',
        dica: `${l.length} atendimentos. Meta: ${duracao(NIVEIS[n].slaMin * 60000)}`,
      };
    });

    const causas = contar(periodo.filter((o) => o.causa), (o) => o.causa)
      .slice(0, 6)
      .map(([k, v]) => ({ chave: k, rotulo: k, valor: v }));

    const porTecnico = base.tecnicos
      .map((t) => ({
        chave: t.id,
        rotulo: t.nome,
        valor: periodo.filter((o) => o.tecnicoId === t.id && o.status === 'resolvida').length,
        agora: emAberto.filter((o) => o.tecnicoId === t.id).length,
      }))
      .sort((a, b) => b.valor - a.valor);

    const horas = Array(24).fill(0);
    periodo.forEach((o) => {
      horas[new Date(o.criadoEm).getHours()] += 1;
    });

    // Equipamentos que mais voltam a falhar: candidatos a manutenção preventiva.
    const ult30 = validas.filter((o) => o.criadoEm >= agora - 30 * DIA);
    const reinc = contar(ult30, (o) => o.elevadorId)
      .filter(([, v]) => v >= 6)
      .slice(0, 6)
      .map(([id, v]) => {
        const doEl = ult30.filter((o) => o.elevadorId === id);
        const [tipoComum] = contar(doEl, (o) => o.tipo)[0];
        return { el: elevadorPorId[id], qtd: v, tipoComum, ultima: Math.max(...doEl.map((o) => o.criadoEm)) };
      });

    const varia = antes.length ? (periodo.length - antes.length) / antes.length : null;

    return { periodo, media, noPrazo, comChegada, resgates, emAberto, porDia, porTipo, porNivel, causas, porTecnico, horas, reinc, varia };
  }, [base, dias, agora, triagens, elevadorPorId]);

  function agendar(el) {
    enviar({ tipo: 'preventiva', elevadorId: el.id });
    setAviso(`Preventiva do ${el.id} enviada para a programação da equipe.`);
  }

  const taxa = m.comChegada.length ? m.noPrazo / m.comChegada.length : 0;

  return (
    <div className="pagina">
      <header className="pagina-topo com-acao">
        <div>
          <h1>Painel da gestão</h1>
          <p className="intro">Volume, prazos e pontos de atenção da operação para apoiar as decisões da liderança.</p>
        </div>
        <Segmentos rotulo="Período" valor={dias} onChange={setDias} opcoes={[[7, '7 dias'], [30, '30 dias']]} />
      </header>

      <section className="indicadores" aria-label="Indicadores do período">
        <div className="ind">
          <span className="ind-num">{m.periodo.length}</span>
          <span className="ind-nome">ocorrências no período</span>
          {m.varia != null && (
            <span className="ind-extra">{m.varia >= 0 ? '+' : ''}{Math.round(m.varia * 100)}% sobre os {dias} dias anteriores</span>
          )}
        </div>
        <div className="ind">
          <span className="ind-num">{m.media >= 60 ? <>{Math.floor(m.media / 60)}<small> h </small>{Math.round(m.media % 60)}<small> min</small></> : <>{Math.round(m.media)}<small> min</small></>}</span>
          <span className="ind-nome">tempo médio até o técnico chegar</span>
        </div>
        <div className={`ind${taxa < 0.85 ? ' ind-alerta' : ''}`}>
          <span className="ind-num">{pct(taxa)}</span>
          <span className="ind-nome">chegadas dentro do prazo</span>
          <span className="ind-extra">meta da operação: 90%</span>
        </div>
        <div className="ind">
          <span className="ind-num">{m.resgates}</span>
          <span className="ind-nome">pessoas resgatadas de cabines</span>
        </div>
        <div className="ind">
          <span className="ind-num">{m.emAberto.length}</span>
          <span className="ind-nome">em andamento agora</span>
          <button className="link" onClick={() => irPara('fila')}>Ver a fila</button>
        </div>
      </section>

      <div className="grade-paineis">
        <section className="painel largo">
          <h2>Ocorrências por dia</h2>
          <Colunas dados={m.porDia} rotuloValor={(d) => `${d.valor} ${d.valor === 1 ? 'ocorrência' : 'ocorrências'}${d.criticas ? `, ${d.criticas} críticas` : ''}`} />
        </section>

        <section className="painel">
          <h2>Por tipo</h2>
          <Barras dados={m.porTipo} />
        </section>

        <section className="painel">
          <h2>Tempo até a chegada, por prioridade</h2>
          <Barras dados={m.porNivel} formatar={(v, d) => (d.qtd ? duracao(v * 60000) : 'sem dados')} />
          <p className="legenda"><b className="gb-meta-amostra" aria-hidden="true" /> Traço vertical: meta de chegada. Barra vermelha: média acima da meta.</p>
        </section>

        <section className="painel largo">
          <h2>Equipamentos reincidentes</h2>
          <p className="fraco">Seis ou mais ocorrências nos últimos 30 dias. Uma visita preventiva costuma sair mais barata que novos chamados.</p>
          {m.reinc.length === 0 ? (
            <p>Nenhum equipamento passou do limite no período.</p>
          ) : (
            <table className="tabela">
              <thead>
                <tr><th>Equipamento</th><th>Prédio</th><th className="num">30 dias</th><th>Falha mais comum</th><th>Última</th><th><span className="sr">Ação</span></th></tr>
              </thead>
              <tbody>
                {m.reinc.map((r) => (
                  <tr key={r.el.id}>
                    <td><b>{r.el.id}</b> {r.el.nome}</td>
                    <td data-rotulo="Prédio">{predioPorId[r.el.predioId].nome}</td>
                    <td data-rotulo="Ocorrências em 30 dias" className="num">{r.qtd}</td>
                    <td data-rotulo="Falha mais comum">{TIPOS[r.tipoComum].nome}</td>
                    <td data-rotulo="Última">{ha(r.ultima, agora)}</td>
                    <td className="acao">
                      {r.el.preventivaAgendada ? (
                        <span className="feito">Preventiva programada</span>
                      ) : (
                        <button className="botao pequeno" onClick={() => agendar(r.el)}>Programar preventiva</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="painel">
          <h2>Causas mais encontradas</h2>
          <Barras dados={m.causas} />
        </section>

        <section className="painel">
          <h2>Atendimentos por técnico</h2>
          <Barras dados={m.porTecnico} formatar={(v, d) => (d.agora ? `${v}, ${d.agora} agora` : v)} />
        </section>

        <section className="painel largo">
          <h2>Horário dos chamados</h2>
          <FaixaHoras valores={m.horas} />
        </section>
      </div>
    </div>
  );
}
