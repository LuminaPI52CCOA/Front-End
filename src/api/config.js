export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.PROD ? '/api' : 'http://localhost:8080');

const enc = (valor) => encodeURIComponent(String(valor));

export const API_ENDPOINTS = {
  LOGIN: '/usuarios/login',
  LOGOUT: '/usuarios/logout',
  CADASTRO: '/usuarios',
  USUARIOS: '/usuarios',
  USUARIO_POR_ID: (id) => `/usuarios/${enc(id)}`,
  USUARIO_DESATIVAR: (id) => `/usuarios/${enc(id)}/desativar`,
  USUARIO_REATIVAR: (id) => `/usuarios/${enc(id)}/reativar`,
  USUARIO_REENVIAR_ACESSO: (id) => `/usuarios/${enc(id)}/reenviar-acesso`,
  PRIMEIRO_ACESSO_SENHA: '/usuarios/primeiro-acesso/senha',
  DENTISTAS_OPCOES: '/usuarios/dentistas',
  CLIENTES: '/clientes',
  CLIENTE_POR_ID: (id) => `/clientes/${enc(id)}`,
  ESTADO_CIVIL: '/clientes/estado-civil',
  ALEXA_STATUS: '/alexa/status',
  ALEXA_GERAR_PIN: '/alexa/gerar-pin',
  ALEXA_DESCONECTAR: '/alexa/desconectar',
  ESPECIALIDADES: '/especialidades',
  CONSULTAS: '/consultas',
  CONSULTAS_DASHBOARD: '/consultas/dashboard',
  CONSULTA: (id) => `/consultas/${enc(id)}`,
  CONSULTA_STATUS: (id) => `/consultas/${enc(id)}/status`,
  CONSULTAS_DENTISTA: (id) => `/consultas/dentista/${enc(id)}`,
  HORARIOS_DISPONIVEIS: '/consultas/horarios-disponiveis',
  CLIENTE_CONVENIOS: (id) => `/clientes/${enc(id)}/convenios`,
  CLIENTE_ANAMNESES: (id) => `/clientes/${enc(id)}/anamneses`,
  ANAMNESES: '/anamneses',
  ANAMNESE_POR_ID: (id) => `/anamneses/${enc(id)}`,
  TIPOS_MIDIA: '/tipos-midia',
  CLIENTE_MIDIAS: (id) => `/clientes/${enc(id)}/midias`,
  NOTIFICACOES_WHATSAPP: '/notificacoes/whatsapp',
  NOTIFICACAO_DISPARAR: (id) => `/notificacoes/whatsapp/${enc(id)}/disparar`,
  PROCESSAR_NOTIFICACOES_D1: '/notificacoes/processar-d1',
  CONFIRMAR_CONSULTA: (token) => `/public/consultas/confirmar/${enc(token)}`,
};
