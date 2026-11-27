// Base de demonstração. Os nomes de prédios e pessoas são fictícios.
import { TIPOS, CAUSAS } from '../logic/catalog.js';
import { triagem, sugerirTecnicos, slaMin } from '../logic/priority.js';

const MIN = 60 * 1000;
const HORA = 60 * MIN;
const DIA = 24 * HORA;

function gerador(semente) {
  let a = semente >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const PREDIOS = [
  { id: 'PR01', nome: 'Hospital Santa Clara', tipo: 'Hospital', critico: true, endereco: 'Rua Vergueiro, 1840', cidade: 'São Paulo', regiao: 'São Paulo, Centro', contato: 'Manutenção predial, (11) 3201-4410' },
  { id: 'PR02', nome: 'Edifício Aurora', tipo: 'Comercial', critico: false, endereco: 'Av. Paulista, 2077', cidade: 'São Paulo', regiao: 'São Paulo, Centro', contato: 'Portaria, (11) 3288-1902' },
  { id: 'PR03', nome: 'Hotel Jardim Paulista', tipo: 'Hotel', critico: false, endereco: 'Alameda Santos, 960', cidade: 'São Paulo', regiao: 'São Paulo, Centro', contato: 'Recepção, (11) 3145-7700' },
  { id: 'PR04', nome: 'Condomínio Jardim das Acácias', tipo: 'Residencial', critico: false, endereco: 'Rua Pascal, 412', cidade: 'São Paulo', regiao: 'São Paulo, Zona Sul', contato: 'Síndica Márcia, (11) 98810-2234' },
  { id: 'PR05', nome: 'Residencial Morumbi Vista', tipo: 'Residencial', critico: false, endereco: 'Rua Dr. Luiz Migliano, 1500', cidade: 'São Paulo', regiao: 'São Paulo, Zona Sul', contato: 'Zelador Reinaldo, (11) 97455-0918' },
  { id: 'PR06', nome: 'Shopping Estação Sul', tipo: 'Shopping', critico: false, endereco: 'Av. Interlagos, 2255', cidade: 'São Paulo', regiao: 'São Paulo, Zona Sul', contato: 'Operações, (11) 5521-3300' },
  { id: 'PR07', nome: 'Torre Faria Lima 3200', tipo: 'Comercial', critico: false, endereco: 'Av. Brig. Faria Lima, 3200', cidade: 'São Paulo', regiao: 'São Paulo, Zona Oeste', contato: 'Facilities, (11) 3074-8800' },
  { id: 'PR08', nome: 'Pinheiros Office', tipo: 'Comercial', critico: false, endereco: 'Rua dos Pinheiros, 870', cidade: 'São Paulo', regiao: 'São Paulo, Zona Oeste', contato: 'Portaria, (11) 3812-4521' },
  { id: 'PR09', nome: 'Shopping Parque Taquaral', tipo: 'Shopping', critico: false, endereco: 'Av. Heitor Penteado, 1450', cidade: 'Campinas', regiao: 'Campinas', contato: 'Operações, (19) 3256-9000' },
  { id: 'PR10', nome: 'Residencial Cambuí Park', tipo: 'Residencial', critico: false, endereco: 'Rua Coronel Quirino, 1180', cidade: 'Campinas', regiao: 'Campinas', contato: 'Síndico Paulo, (19) 99122-4087' },
  { id: 'PR11', nome: 'Clínica Vale do Japi', tipo: 'Hospital', critico: true, endereco: 'Av. Jundiaí, 1020', cidade: 'Jundiaí', regiao: 'Jundiaí e região', contato: 'Recepção, (11) 4521-3390' },
  { id: 'PR12', nome: 'Centro Empresarial Anhanguera', tipo: 'Comercial', critico: false, endereco: 'Rod. Anhanguera, km 58', cidade: 'Jundiaí', regiao: 'Jundiaí e região', contato: 'Facilities, (11) 4588-1200' },
  { id: 'PR13', nome: 'Residencial Bosque da Serra', tipo: 'Residencial', critico: false, endereco: 'Rua Armando Steck, 300', cidade: 'Louveira', regiao: 'Jundiaí e região', contato: 'Zeladora Cida, (19) 98877-6612' },
];

const E = (id, predioId, nome, modelo, andares, ano, tipo = 'Elevador') => ({ id, predioId, nome, modelo, andares, ano, tipo });

export const ELEVADORES = [
  E('EL-1101', 'PR01', 'Maca 1', 'Tração com casa de máquinas', 12, 2009),
  E('EL-1102', 'PR01', 'Maca 2', 'Tração com casa de máquinas', 12, 2009),
  E('EL-1103', 'PR01', 'Social', 'Sem casa de máquinas', 12, 2018),
  E('EL-1201', 'PR02', 'Social A', 'Tração com casa de máquinas', 24, 2004),
  E('EL-1202', 'PR02', 'Social B', 'Tração com casa de máquinas', 24, 2004),
  E('EL-1203', 'PR02', 'Serviço', 'Tração com casa de máquinas', 24, 2004),
  E('EL-1301', 'PR03', 'Hóspedes', 'Sem casa de máquinas', 16, 2016),
  E('EL-1302', 'PR03', 'Serviço', 'Sem casa de máquinas', 16, 2016),
  E('EL-1401', 'PR04', 'Social', 'Sem casa de máquinas', 14, 2012),
  E('EL-1402', 'PR04', 'Serviço', 'Sem casa de máquinas', 14, 2012),
  E('EL-1501', 'PR05', 'Único', 'Hidráulico', 6, 1998),
  E('EL-1601', 'PR06', 'Panorâmico', 'Sem casa de máquinas', 3, 2015),
  E('ER-1602', 'PR06', 'Escada piso 1 ao 2', 'Escada rolante', 2, 2015, 'Escada rolante'),
  E('ER-1603', 'PR06', 'Escada piso 2 ao 3', 'Escada rolante', 2, 2015, 'Escada rolante'),
  E('EL-1701', 'PR07', 'Bloco baixo 1', 'Tração com casa de máquinas', 32, 2011),
  E('EL-1702', 'PR07', 'Bloco baixo 2', 'Tração com casa de máquinas', 32, 2011),
  E('EL-1703', 'PR07', 'Bloco alto 1', 'Tração com casa de máquinas', 32, 2011),
  E('EL-1704', 'PR07', 'Bloco alto 2', 'Tração com casa de máquinas', 32, 2011),
  E('EL-1801', 'PR08', 'Social', 'Sem casa de máquinas', 10, 2019),
  E('EL-1802', 'PR08', 'Serviço', 'Sem casa de máquinas', 10, 2019),
  E('EL-1901', 'PR09', 'Central', 'Sem casa de máquinas', 3, 2013),
  E('ER-1902', 'PR09', 'Escada ala norte', 'Escada rolante', 2, 2013, 'Escada rolante'),
  E('ER-1903', 'PR09', 'Escada ala sul', 'Escada rolante', 2, 2013, 'Escada rolante'),
  E('EL-2001', 'PR10', 'Social', 'Tração com casa de máquinas', 18, 2007),
  E('EL-2002', 'PR10', 'Serviço', 'Tração com casa de máquinas', 18, 2007),
  E('EL-2101', 'PR11', 'Maca', 'Sem casa de máquinas', 5, 2020),
  E('EL-2102', 'PR11', 'Social', 'Sem casa de máquinas', 5, 2020),
  E('EL-2201', 'PR12', 'Torre A', 'Sem casa de máquinas', 8, 2017),
  E('EL-2202', 'PR12', 'Torre B', 'Sem casa de máquinas', 8, 2017),
  E('EL-2301', 'PR13', 'Único', 'Sem casa de máquinas', 7, 2014),
];

export const TECNICOS = [
  { id: 'T01', nome: 'Rafael Monteiro', regiao: 'São Paulo, Centro', especialidades: ['resgate', 'mecanica', 'portas'], telefone: '(11) 99310-4402', ativo: true },
  { id: 'T02', nome: 'Juliana Prado', regiao: 'São Paulo, Centro', especialidades: ['comando', 'eletrica'], telefone: '(11) 99821-0035', ativo: true },
  { id: 'T03', nome: 'Diego Ferraz', regiao: 'São Paulo, Zona Sul', especialidades: ['resgate', 'portas', 'mecanica'], telefone: '(11) 98455-7713', ativo: true },
  { id: 'T04', nome: 'Aline Barbosa', regiao: 'São Paulo, Zona Sul', especialidades: ['eletrica', 'comando'], telefone: '(11) 97302-9984', ativo: true },
  { id: 'T05', nome: 'Marcos Vieira', regiao: 'São Paulo, Zona Oeste', especialidades: ['resgate', 'comando', 'mecanica'], telefone: '(11) 99640-1170', ativo: true },
  { id: 'T06', nome: 'Patrícia Lemos', regiao: 'Campinas', especialidades: ['resgate', 'portas', 'eletrica'], telefone: '(19) 99733-5210', ativo: true },
  { id: 'T07', nome: 'Thiago Assunção', regiao: 'Jundiaí e região', especialidades: ['resgate', 'mecanica', 'comando'], telefone: '(11) 98120-6648', ativo: true },
  { id: 'T08', nome: 'Bruna Coutinho', regiao: 'Jundiaí e região', especialidades: ['portas', 'eletrica'], telefone: '(11) 99557-3021', ativo: true },
];

const DESCRICOES = {
  passageiro_preso: [
    'Cabine parou entre andares com passageiro dentro. Interfone funcionando.',
    'Duas pessoas presas após oscilação. Portaria mantém contato pelo interfone.',
    'Morador acionou o alarme, cabine parada no 7º andar com porta fechada.',
    'Paciente em maca preso na cabine com acompanhante.',
  ],
  parado: [
    'Elevador não responde às chamadas em nenhum andar.',
    'Painel apagado, cabine parada no térreo.',
    'Equipamento travou após troca de turno da portaria.',
  ],
  desnivelamento: [
    'Cabine para cerca de 5 cm abaixo do piso no 3º andar.',
    'Degrau na entrada da cabine em vários andares. Risco de tropeço.',
  ],
  porta: [
    'Porta da cabine abre e fecha repetidamente no térreo.',
    'Porta de pavimento do 12º andar não fecha totalmente.',
    'Porta trava ao fechar e o elevador não parte.',
  ],
  energia: [
    'Queda de energia no bairro, elevador voltou com falha.',
    'Oscilação de energia desarmou o quadro do elevador.',
  ],
  escada: [
    'Escada rolante parou com clientes, botão de emergência acionado.',
    'Escada desliga sozinha após alguns minutos de uso.',
  ],
  ruido: [
    'Barulho metálico ao passar pelo 9º andar.',
    'Vibração forte na partida e na parada.',
    'Cheiro leve de queimado na casa de máquinas.',
  ],
  solicitacao: [
    'Síndico pede vistoria antes da assembleia do condomínio.',
    'Solicitação de orçamento para modernização do painel.',
    'Pedido de ajuste no tempo de abertura das portas.',
  ],
};

const SOLUCOES = [
  'Ajuste e limpeza realizados, equipamento testado em todos os andares.',
  'Componente substituído e equipamento liberado para uso.',
  'Resgate realizado com segurança e equipamento revisado.',
  'Quadro rearmado, causa externa confirmada com o cliente.',
  'Regulagem feita e testes de partida e parada aprovados.',
];

const CAUSA_POR_TIPO = {
  passageiro_preso: [0, 4, 6, 3],
  parado: [4, 3, 7, 2],
  desnivelamento: [7, 6, 5],
  porta: [0, 1, 9],
  energia: [2, 3],
  escada: [8, 9, 3],
  ruido: [5, 6, 10],
  solicitacao: [10, 11],
};

function escolha(r, lista) {
  return lista[Math.floor(r() * lista.length)];
}

export function gerarBase(agora = Date.now()) {
  const r = gerador(20261126);
  const base = {
    predios: PREDIOS,
    elevadores: ELEVADORES.map((e) => ({
      ...e,
      ultimaPreventiva: agora - Math.floor(10 + r() * 120) * DIA,
    })),
    tecnicos: TECNICOS,
    ocorrencias: [],
    sequencia: 1000,
  };

  // Alguns equipamentos falham bem mais, o que alimenta o alerta de reincidência.
  const pesos = base.elevadores.map((e) => {
    if (['EL-1501', 'EL-1202', 'ER-1602', 'EL-2001'].includes(e.id)) return 2.8;
    if (e.ano < 2010) return 1.5;
    return 1;
  });
  const soma = pesos.reduce((a, b) => a + b, 0);
  const sortearElevador = () => {
    let x = r() * soma;
    for (let i = 0; i < pesos.length; i++) {
      x -= pesos[i];
      if (x <= 0) return base.elevadores[i];
    }
    return base.elevadores[0];
  };

  const tiposElev = ['passageiro_preso', 'parado', 'parado', 'desnivelamento', 'porta', 'porta', 'porta', 'energia', 'ruido', 'ruido', 'solicitacao'];
  const tiposEscada = ['escada', 'escada', 'ruido', 'energia', 'solicitacao'];
  const canais = ['central', 'central', 'central', 'app', 'sensor', 'sensor', 'tecnico'];

  const total = 132;
  const criadas = [];
  for (let i = 0; i < total; i++) {
    // Distribuídas nos últimos 30 dias, mais concentradas no horário comercial.
    const diasAtras = Math.floor(r() * 30);
    const hora = r() < 0.78 ? 7 + Math.floor(r() * 13) : Math.floor(r() * 24);
    const d = new Date(agora - diasAtras * DIA);
    d.setHours(hora, Math.floor(r() * 60), 0, 0);
    let criadoEm = d.getTime();
    if (criadoEm > agora - 6 * HORA) criadoEm -= DIA;
    const el = sortearElevador();
    const tipo = el.tipo === 'Escada rolante' ? escolha(r, tiposEscada) : escolha(r, tiposElev);
    criadas.push({ criadoEm, el, tipo });
  }

  // Ocorrências ainda abertas, no momento atual.
  const abertas = [
    { min: 9, el: 'EL-1102', tipo: 'passageiro_preso', presos: 2, canal: 'central', status: 'aberta', desc: 'Paciente em maca e acompanhante presos entre o 4º e o 5º andar. Equipe do hospital em contato pelo interfone.' },
    { min: 22, el: 'EL-1501', tipo: 'parado', presos: 0, canal: 'central', status: 'aberta', desc: 'Único elevador do prédio parado no térreo. Moradores idosos nos andares altos.' },
    { min: 41, el: 'ER-1602', tipo: 'escada', presos: 0, canal: 'sensor', status: 'despachada', tecnico: 'T03', desc: 'Sensor indicou parada por sobrecarga do motor. Escada isolada pela segurança do shopping.' },
    { min: 64, el: 'EL-1202', tipo: 'porta', presos: 0, canal: 'app', status: 'em_atendimento', tecnico: 'T02', desc: 'Porta da cabine reabre sem parar no 15º andar.' },
    { min: 95, el: 'EL-2301', tipo: 'desnivelamento', presos: 0, canal: 'central', status: 'aberta', desc: 'Cabine parando abaixo do nível no 2º andar.' },
    { min: 130, el: 'EL-1703', tipo: 'ruido', presos: 0, canal: 'sensor', status: 'despachada', tecnico: 'T05', desc: 'Vibração acima do normal registrada pelo sensor na subida.' },
    { min: 190, el: 'EL-2001', tipo: 'energia', presos: 0, canal: 'central', status: 'aberta', desc: 'Oscilação de energia após chuva forte. Elevador opera com falhas intermitentes.' },
    { min: 260, el: 'EL-1301', tipo: 'solicitacao', presos: 0, canal: 'app', status: 'aberta', desc: 'Gerência pede revisão do tempo de porta antes de um evento no fim de semana.' },
    { min: 340, el: 'EL-2201', tipo: 'ruido', presos: 0, canal: 'tecnico', status: 'em_atendimento', tecnico: 'T07', desc: 'Ruído no freio identificado durante visita de rotina.' },
    { min: 420, el: 'EL-1402', tipo: 'solicitacao', presos: 0, canal: 'central', status: 'aberta', desc: 'Síndica solicita laudo do elevador de serviço.' },
  ];

  criadas.sort((a, b) => a.criadoEm - b.criadoEm);

  for (const c of criadas) {
    const id = `OC-${++base.sequencia}`;
    const presos = c.tipo === 'passageiro_preso' ? 1 + Math.floor(r() * 3) : 0;
    const oc = {
      id,
      criadoEm: c.criadoEm,
      elevadorId: c.el.id,
      predioId: c.el.predioId,
      tipo: c.tipo,
      canal: escolha(r, canais),
      presos,
      descricao: escolha(r, DESCRICOES[c.tipo]),
      contato: base.predios.find((p) => p.id === c.el.predioId).contato,
      status: 'resolvida',
      tecnicoId: null,
      historico: [],
    };
    base.ocorrencias.push(oc);
    const tri = triagem(oc, base);
    oc.nivelRegistro = tri.nivel;
    const sug = sugerirTecnicos(oc, base);
    // De vez em quando o despacho não escolhe o primeiro da lista.
    const pick = sug[r() < 0.8 ? 0 : 1] || sug[0];
    oc.tecnicoId = pick.tecnico.id;

    const sla = slaMin(tri.nivel);
    const atrasoDespacho = Math.max(2, Math.round((sla * 0.08 + r() * sla * 0.12)));
    // Cerca de 86% dentro do prazo.
    const fator = r() < 0.86 ? 0.35 + r() * 0.55 : 1.05 + r() * 0.8;
    const ateChegada = Math.max(atrasoDespacho + 6, Math.round(sla * fator));
    const duracao = 20 + Math.floor(r() * (c.tipo === 'solicitacao' ? 60 : 150));

    oc.despachadaEm = oc.criadoEm + atrasoDespacho * MIN;
    oc.iniciadaEm = oc.criadoEm + ateChegada * MIN;
    oc.resolvidaEm = oc.iniciadaEm + duracao * MIN;
    // Se a resolução cairia no futuro, recua a ocorrência inteira no tempo.
    const limite = agora - 40 * MIN;
    if (oc.resolvidaEm > limite) {
      const recuo = oc.resolvidaEm - limite;
      oc.criadoEm -= recuo;
      oc.despachadaEm -= recuo;
      oc.iniciadaEm -= recuo;
      oc.resolvidaEm -= recuo;
    }
    oc.causa = CAUSAS[escolha(r, CAUSA_POR_TIPO[c.tipo] || [11])];
    oc.solucao = escolha(r, SOLUCOES);
    const nomeTec = pick.tecnico.nome;
    oc.historico = [
      { em: oc.criadoEm, texto: `Registrada via ${oc.canal === 'sensor' ? 'sensor IoT' : oc.canal === 'app' ? 'app do cliente' : oc.canal === 'tecnico' ? 'técnico em campo' : 'Central 0800'}. Triagem: ${tri.nivel} (${tri.pontos} pontos).`, autor: 'Sistema' },
      { em: oc.despachadaEm, texto: `Despachada para ${nomeTec}.`, autor: 'Central' },
      { em: oc.iniciadaEm, texto: 'Técnico chegou ao local e iniciou o atendimento.', autor: nomeTec },
      { em: oc.resolvidaEm, texto: `Resolvida. Causa: ${oc.causa}.`, autor: nomeTec },
    ];
  }

  // Uma ou outra cancelada (duplicada).
  base.ocorrencias
    .filter((_, i) => i % 41 === 7)
    .forEach((oc) => {
      oc.status = 'cancelada';
      oc.historico = [oc.historico[0], { em: oc.criadoEm + 6 * MIN, texto: 'Cancelada: chamado duplicado.', autor: 'Central' }];
      delete oc.iniciadaEm;
      delete oc.resolvidaEm;
      delete oc.despachadaEm;
      oc.tecnicoId = null;
    });

  for (const a of abertas) {
    const el = base.elevadores.find((e) => e.id === a.el);
    const id = `OC-${++base.sequencia}`;
    const criadoEm = agora - a.min * MIN;
    const oc = {
      id,
      criadoEm,
      elevadorId: el.id,
      predioId: el.predioId,
      tipo: a.tipo,
      canal: a.canal,
      presos: a.presos,
      descricao: a.desc,
      contato: base.predios.find((p) => p.id === el.predioId).contato,
      status: a.status,
      tecnicoId: a.tecnico || null,
      historico: [],
    };
    base.ocorrencias.push(oc);
    const tri = triagem(oc, base);
    oc.nivelRegistro = tri.nivel;
    oc.historico.push({ em: criadoEm, texto: `Registrada via ${a.canal === 'sensor' ? 'sensor IoT' : a.canal === 'app' ? 'app do cliente' : a.canal === 'tecnico' ? 'técnico em campo' : 'Central 0800'}. Triagem: ${tri.nivel} (${tri.pontos} pontos).`, autor: 'Sistema' });
    if (a.tecnico) {
      const t = base.tecnicos.find((x) => x.id === a.tecnico);
      oc.despachadaEm = criadoEm + Math.min(8, a.min / 3) * MIN;
      oc.historico.push({ em: oc.despachadaEm, texto: `Despachada para ${t.nome}.`, autor: 'Central' });
      if (a.status === 'em_atendimento') {
        oc.iniciadaEm = criadoEm + Math.round(a.min * 0.6) * MIN;
        oc.historico.push({ em: oc.iniciadaEm, texto: 'Técnico chegou ao local e iniciou o atendimento.', autor: t.nome });
      }
    }
  }

  base.ocorrencias.sort((a, b) => a.criadoEm - b.criadoEm);
  base.geradoEm = agora;
  base.ajustadoEm = agora;
  return base;
}

export { TIPOS };
