import { useEffect, useState } from 'react';

// Matriz de pontos 5x7, como o indicador de andar dentro da cabine.
const GLIFOS = {
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  3: ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '^': ['00100', '01110', '10101', '00100', '00100', '00100', '00100'],
  v: ['00100', '00100', '00100', '00100', '10101', '01110', '00100'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

function Matriz({ texto, passo = 7, raio = 2.5 }) {
  const chars = texto.split('');
  const largura = chars.length * 6 * passo - passo;
  const altura = 7 * passo;
  const pontos = [];
  chars.forEach((c, ci) => {
    const g = GLIFOS[c] || GLIFOS[' '];
    g.forEach((linha, y) => {
      linha.split('').forEach((bit, x) => {
        pontos.push(
          <circle
            key={`${ci}-${x}-${y}`}
            cx={ci * 6 * passo + x * passo + passo / 2}
            cy={y * passo + passo / 2}
            r={raio}
            className={bit === '1' ? 'led on' : 'led'}
          />
        );
      });
    });
  });
  return (
    <svg viewBox={`0 0 ${largura} ${altura}`} width={largura} height={altura} aria-hidden="true">
      {pontos}
    </svg>
  );
}

/**
 * Mostra o número de ocorrências em aberto.
 * A seta indica a tendência das últimas 24 h: subindo se entraram mais
 * ocorrências do que foram encerradas, descendo no caso contrário.
 */
export default function Visor({ valor, tendencia }) {
  const [mostrado, setMostrado] = useState(valor);
  const [primeira, setPrimeira] = useState(true);

  useEffect(() => {
    const reduzir = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!primeira || reduzir || valor <= 0) {
      setMostrado(valor);
      setPrimeira(false);
      return;
    }
    // Na abertura, o número sobe como os andares passando no visor.
    let n = 0;
    setMostrado(0);
    const t = setInterval(() => {
      n += 1;
      setMostrado(n);
      if (n >= valor) {
        clearInterval(t);
        setPrimeira(false);
      }
    }, 70);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valor]);

  const seta = tendencia > 0 ? '^' : tendencia < 0 ? 'v' : '-';
  const num = String(Math.min(999, mostrado)).padStart(2, ' ');

  return (
    <div className="visor" role="img" aria-label={`${valor} ocorrências em aberto, ${tendencia > 0 ? 'em alta' : tendencia < 0 ? 'em queda' : 'estável'} nas últimas 24 horas`}>
      <span className="visor-seta">
        <Matriz texto={seta} passo={5} raio={1.8} />
      </span>
      <Matriz texto={num} />
    </div>
  );
}
