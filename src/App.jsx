import { useEffect, useState } from 'react';
import { useBase } from './store.jsx';
import { slaMin } from './logic/priority.js';
import { hora } from './logic/format.js';
import Visor from './components/Visor.jsx';
import Detalhe from './components/Detalhe.jsx';
import Fila from './pages/Fila.jsx';
import Registrar from './pages/Registrar.jsx';
import Campo from './pages/Campo.jsx';
import Gestao from './pages/Gestao.jsx';
import Equipamentos from './pages/Equipamentos.jsx';

const ROTAS = {
  fila: { nome: 'Fila de despacho', curto: 'Fila', C: Fila },
  registrar: { nome: 'Registrar ocorrência', curto: 'Registrar', C: Registrar },
  campo: { nome: 'Técnico em campo', curto: 'Campo', C: Campo },
  gestao: { nome: 'Painel da gestão', curto: 'Gestão', C: Gestao },
  equipamentos: { nome: 'Equipamentos', curto: 'Equipamentos', C: Equipamentos },
};

function rotaAtual() {
  const r = window.location.hash.replace('#/', '');
  return ROTAS[r] ? r : 'fila';
}

function ComoUsar({ fechar }) {
  useEffect(() => {
    const t = (e) => e.key === 'Escape' && fechar();
    window.addEventListener('keydown', t);
    return () => window.removeEventListener('keydown', t);
  }, [fechar]);
  return (
    <div className="detalhe-fundo centro" onMouseDown={(e) => e.target === e.currentTarget && fechar()}>
      <div className="como" role="dialog" aria-modal="true" aria-labelledby="como-titulo">
        <h2 id="como-titulo">Como testar o Prumo</h2>
        <p>O Prumo centraliza as ocorrências de elevadores e escadas rolantes, da ligação do cliente até a análise da gestão. Os dados já vêm com 30 dias de operação simulada.</p>
        <ol>
          <li><b>Registre uma ocorrência.</b> Escolha um prédio, o equipamento e o que aconteceu. A triagem calcula a prioridade na hora e indica o técnico.</li>
          <li><b>Acompanhe na fila.</b> A fila ordena tudo por prioridade e prazo. Clique em uma linha para ver os detalhes, os fatores da triagem e despachar.</li>
          <li><b>Atenda como técnico.</b> Na tela Campo, entre como o técnico escolhido, registre a chegada e encerre com a causa encontrada.</li>
          <li><b>Analise na gestão.</b> O painel mostra volume, prazos, causas e os equipamentos que mais falham, com a opção de programar preventiva.</li>
        </ol>
        <p className="fraco">Tudo o que você fizer fica salvo neste navegador. Para recomeçar, use “Restaurar dados de demonstração” no menu.</p>
        <button className="botao primario" onClick={fechar} autoFocus>Começar</button>
      </div>
    </div>
  );
}

export default function App() {
  const { base, triagens, agora, aviso, enviar, setAviso, setAberta } = useBase();
  const [rota, setRota] = useState(rotaAtual);
  const [como, setComo] = useState(() => {
    try {
      return !localStorage.getItem('prumo:visto');
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const f = () => setRota(rotaAtual());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);

  useEffect(() => {
    document.title = `${ROTAS[rota].nome} | Prumo`;
    window.scrollTo(0, 0);
  }, [rota]);

  function irPara(r) {
    window.location.hash = `#/${r}`;
  }

  function fecharComo() {
    setComo(false);
    try {
      localStorage.setItem('prumo:visto', '1');
    } catch {
      /* ignora */
    }
  }

  function restaurar() {
    if (window.confirm('Apagar o que foi feito e voltar aos dados de demonstração?')) {
      enviar({ tipo: 'restaurar' });
      setAberta(null);
      setAviso('Dados de demonstração restaurados.');
    }
  }

  const ativas = base.ocorrencias.filter((o) => ['aberta', 'despachada', 'em_atendimento'].includes(o.status));
  const criticas = ativas.filter((o) => triagens[o.id].nivel === 'P1').length;
  const semTecnico = ativas.filter((o) => o.status === 'aberta').length;
  const estouradas = ativas.filter((o) => !o.iniciadaEm && agora - o.criadoEm > slaMin(triagens[o.id].nivel) * 60000).length;
  const dia = 86400000;
  const entraram = base.ocorrencias.filter((o) => o.criadoEm > agora - dia).length;
  const sairam = base.ocorrencias.filter((o) => (o.resolvidaEm ?? o.canceladaEm ?? 0) > agora - dia).length;

  const Pagina = ROTAS[rota].C;

  return (
    <div className="app">
      <a className="pular" href="#conteudo">Pular para o conteúdo</a>
      <nav className="trilho" aria-label="Seções">
        <div className="marca">
          <svg viewBox="0 0 24 40" width="18" height="30" aria-hidden="true">
            <line x1="12" y1="0" x2="12" y2="26" stroke="currentColor" strokeWidth="1.6" />
            <path d="M12 26 L5 32 L12 40 L19 32 Z" fill="currentColor" />
          </svg>
          <div>
            <p className="marca-nome">Prumo</p>
            <p className="marca-desc">Gestão de ocorrências</p>
          </div>
        </div>

        <ul className="botoeira">
          {Object.entries(ROTAS).map(([k, r]) => (
            <li key={k}>
              <a href={`#/${k}`} className={rota === k ? 'ativo' : ''} aria-current={rota === k ? 'page' : undefined}>
                <span className="botao-cabine" aria-hidden="true"><i /></span>
                <span className="nome-longo">{r.nome}</span>
                <span className="nome-curto">{r.curto}</span>
                {k === 'fila' && semTecnico > 0 && <span className="contagem" aria-label={`${semTecnico} sem técnico`}>{semTecnico}</span>}
              </a>
            </li>
          ))}
        </ul>

        <div className="trilho-rodape">
          <button className="link" onClick={() => setComo(true)}>Como usar</button>
          <button className="link" onClick={restaurar}>Restaurar dados de demonstração</button>
          <p>MVP para o Challenge OTIS 2026, FIAP Engenharia de Software.</p>
        </div>
      </nav>

      <div className="principal">
        <div className="faixa">
          <p className="faixa-marca">Prumo</p>
          <Visor valor={ativas.length} tendencia={entraram - sairam} />
          <div className="faixa-legenda">
            <p className="faixa-titulo">{ativas.length === 1 ? 'ocorrência em andamento' : 'ocorrências em andamento'}</p>
            <ul className="faixa-numeros">
              <li className={criticas ? 'quente' : ''}><b>{criticas}</b> {criticas === 1 ? 'crítica' : 'críticas'}</li>
              <li><b>{semTecnico}</b> sem técnico</li>
              <li className={estouradas ? 'quente' : ''}><b>{estouradas}</b> com prazo estourado</li>
            </ul>
          </div>
          <div className="faixa-fim">
            <p className="relogio">{hora(agora)}</p>
            <p className="fraco">Últimas 24 h: {entraram} {entraram === 1 ? 'entrou' : 'entraram'}, {sairam} {sairam === 1 ? 'encerrada' : 'encerradas'}</p>
            {rota !== 'registrar' && (
              <a className="botao primario" href="#/registrar">Registrar ocorrência</a>
            )}
          </div>
        </div>

        <main id="conteudo" tabIndex={-1}>
          <Pagina irPara={irPara} />
        </main>
      </div>

      <Detalhe />
      {como && <ComoUsar fechar={fecharComo} />}
      <div className="aviso-area" aria-live="polite">
        {aviso && <p className="aviso" key={aviso}>{aviso}</p>}
      </div>
    </div>
  );
}
