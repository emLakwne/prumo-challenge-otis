// Catálogos fixos usados em todo o sistema.

export const TIPOS = {
  passageiro_preso: {
    nome: 'Passageiro preso',
    resumo: 'Pessoa presa dentro da cabine.',
    base: 70,
    especialidade: 'resgate',
  },
  parado: {
    nome: 'Elevador parado',
    resumo: 'Equipamento não atende chamadas.',
    base: 40,
    especialidade: 'comando',
  },
  desnivelamento: {
    nome: 'Desnivelamento',
    resumo: 'Cabine para fora do nível do andar.',
    base: 38,
    especialidade: 'mecanica',
  },
  porta: {
    nome: 'Falha de porta',
    resumo: 'Porta não abre, não fecha ou reabre sem parar.',
    base: 35,
    especialidade: 'portas',
  },
  energia: {
    nome: 'Interrupção de energia',
    resumo: 'Queda ou oscilação na alimentação elétrica.',
    base: 30,
    especialidade: 'eletrica',
  },
  escada: {
    nome: 'Escada rolante parada',
    resumo: 'Escada ou esteira travada ou desligada.',
    base: 30,
    especialidade: 'mecanica',
  },
  ruido: {
    nome: 'Ruído ou vibração',
    resumo: 'Barulho anormal, trepidação ou cheiro de queimado.',
    base: 15,
    especialidade: 'mecanica',
  },
  solicitacao: {
    nome: 'Solicitação do cliente',
    resumo: 'Pedido de vistoria, orçamento ou ajuste.',
    base: 8,
    especialidade: 'comando',
  },
  preventiva: {
    nome: 'Manutenção preventiva',
    resumo: 'Visita programada pela gestão.',
    base: 5,
    especialidade: 'mecanica',
  },
};

// Tipos que o operador pode escolher ao registrar.
export const TIPOS_REGISTRO = [
  'passageiro_preso',
  'parado',
  'desnivelamento',
  'porta',
  'energia',
  'escada',
  'ruido',
  'solicitacao',
];

export const CANAIS = {
  central: 'Central 0800',
  app: 'App do cliente',
  sensor: 'Sensor IoT',
  tecnico: 'Técnico em campo',
  gestao: 'Gestão',
};

export const ESPECIALIDADES = {
  resgate: 'Resgate',
  comando: 'Comando e software',
  mecanica: 'Mecânica',
  portas: 'Portas',
  eletrica: 'Elétrica',
};

export const STATUS = {
  aberta: 'Aguardando técnico',
  despachada: 'Técnico a caminho',
  em_atendimento: 'Em atendimento',
  resolvida: 'Resolvida',
  cancelada: 'Cancelada',
};

export const ETAPAS = ['aberta', 'despachada', 'em_atendimento', 'resolvida'];

export const NIVEIS = {
  P1: { nome: 'Crítica', slaMin: 30 },
  P2: { nome: 'Alta', slaMin: 120 },
  P3: { nome: 'Média', slaMin: 360 },
  P4: { nome: 'Baixa', slaMin: 1440 },
};

export const CAUSAS = [
  'Falha no operador de porta',
  'Sensor de porta desalinhado',
  'Queda de energia da concessionária',
  'Disjuntor desarmado',
  'Placa de comando com defeito',
  'Desgaste nos cabos de tração',
  'Freio desregulado',
  'Encoder com leitura incorreta',
  'Corrimão ou degrau travado',
  'Uso indevido pelo usuário',
  'Nenhuma falha encontrada',
  'Outra causa',
];

export const REGIOES = [
  'São Paulo, Centro',
  'São Paulo, Zona Sul',
  'São Paulo, Zona Oeste',
  'Campinas',
  'Jundiaí e região',
];
