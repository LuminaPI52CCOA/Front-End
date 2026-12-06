import { API_ENDPOINTS } from '../api/config';
import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from './apiClient';
import { getUsuarioSessao, isDentista } from '../utils/sessao';

export const STATUS_PARA_ROTULO = {
  AGENDADA: 'Pendente',
  CONFIRMADA: 'Confirmado',
  CANCELADA: 'Cancelado',
  CONCLUIDA: 'Finalizada',
};

export const ROTULO_PARA_STATUS = {
  Pendente: 'AGENDADA',
  Confirmado: 'CONFIRMADA',
  Cancelado: 'CANCELADA',
  Finalizada: 'CONCLUIDA',
};

const hhmm = (tempo) => (tempo ? String(tempo).slice(0, 5) : '');

const paraHHMMSS = (tempo) => {
  if (!tempo) return '';
  const limpo = String(tempo).trim();
  return limpo.length === 5 ? `${limpo}:00` : limpo;
};

export function normalizarConsulta(consulta) {
  if (!consulta) return null;
  const statusApi = String(consulta.status || 'AGENDADA').toUpperCase();

  return {
    id: String(consulta.id),
    data: consulta.data,
    inicio: hhmm(consulta.horarioInicio),
    fim: hhmm(consulta.horarioFim),
    duracaoMinutos: consulta.duracaoMinutos ?? null,
    pacienteId: consulta.cliente?.idCliente ?? null,
    pacienteNome: consulta.cliente?.nome ?? '',
    telefone: consulta.cliente?.numeroCelular ?? '',
    dentistaId: consulta.usuario?.idUsuario ?? null,
    dentistaNome: consulta.usuario?.nome ?? '',
    dentista: consulta.usuario?.nome ?? '',
    dentistaCro: consulta.usuario?.cro ?? consulta.usuario?.croDentista ?? '',
    especialidadeId: consulta.especialidade?.idEspecialidade ?? null,
    especialidade: consulta.especialidade?.nome ?? 'Clínica Geral',
    status: STATUS_PARA_ROTULO[statusApi] ?? 'Pendente',
    statusApi,
    observacoes: consulta.observacoes ?? '',
    dentes: Array.isArray(consulta.dentes) ? consulta.dentes : [],
    tipoDente: consulta.tipoDente ?? '',
    pularOdontograma: Boolean(consulta.pularOdontograma),
  };
}

export async function listConsultas({ dataInicio, dataFim, dentistaId, signal } = {}) {
  const qs = new URLSearchParams();
  if (dataInicio) qs.set('dataInicio', dataInicio);
  if (dataFim) qs.set('dataFim', dataFim);

  const sessao = getUsuarioSessao();
  const idDentistaAlvo = dentistaId ?? (isDentista() ? sessao?.userId : null);

  let base = idDentistaAlvo
    ? API_ENDPOINTS.CONSULTAS_DENTISTA(idDentistaAlvo)
    : API_ENDPOINTS.CONSULTAS;

  const sufixo = qs.toString() ? `?${qs.toString()}` : '';

  try {
    const consultas = await apiGet(`${base}${sufixo}`, { signal });
    return (Array.isArray(consultas) ? consultas : []).map(normalizarConsulta);
  } catch (error) {
    if (error?.status === 403 && !idDentistaAlvo && sessao?.userId) {
      base = API_ENDPOINTS.CONSULTAS_DENTISTA(sessao.userId);
      const consultas = await apiGet(`${base}${sufixo}`, { signal });
      return (Array.isArray(consultas) ? consultas : []).map(normalizarConsulta);
    }
    throw error;
  }
}

const ACHADOS_CLINICOS = [
  { termo: /carie/, rotulo: 'Cárie' },
  { termo: /restaura/, rotulo: 'Restauração' },
  { termo: /canal|endodont/, rotulo: 'Canal' },
  { termo: /profilax|limpeza/, rotulo: 'Profilaxia' },
  { termo: /periodont|gengiv|raspagem/, rotulo: 'Periodontal' },
  { termo: /extrac|exodont/, rotulo: 'Extração' },
];

function normalizarTexto(valor) {
  return String(valor ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function derivarAchados(observacoes) {
  const texto = normalizarTexto(observacoes);
  if (!texto) return [];
  return ACHADOS_CLINICOS.filter(({ termo }) => termo.test(texto)).map(
    ({ rotulo }) => rotulo,
  );
}

function normalizarDentes(dentes) {
  if (!Array.isArray(dentes)) return [];
  const unicos = new Set();
  dentes.forEach((dente) => {
    const numero = String(dente ?? '').trim();
    if (/^\d{1,2}$/.test(numero)) unicos.add(numero.padStart(2, '0'));
  });
  return [...unicos];
}

function resumirObservacoes(observacoes) {
  const texto = String(observacoes ?? '').trim();
  if (!texto) return '';
  const primeiraLinha = texto.split(/\n+/)[0].trim();
  return primeiraLinha.length > 140 ? `${primeiraLinha.slice(0, 137)}...` : primeiraLinha;
}

export function normalizarHistorico(consulta) {
  const base = consulta ?? {};
  const observacoes = String(base.observacoes ?? '').trim();
  const tipoDente = String(base.tipoDente ?? '').trim();
  const dentes = base.pularOdontograma ? [] : normalizarDentes(base.dentes);
  const especialidade = base.especialidade || 'Clínica Geral';
  const resumo =
    resumirObservacoes(observacoes) ||
    `${especialidade}${tipoDente ? ` - ${tipoDente}` : ''}`;

  const partesDetalhe = [];
  if (observacoes) partesDetalhe.push(observacoes);
  if (tipoDente) partesDetalhe.push(`Tipo de dente: ${tipoDente}`);

  return {
    id: String(base.id),
    data: base.data ?? '',
    hora: base.inicio || '',
    dentista: base.dentistaNome || base.dentista || 'Dentista não informado',
    especialidade,
    cro: base.dentistaCro || '',
    status: base.statusApi === 'CONCLUIDA' ? 'concluida' : 'acompanhamento',
    dentes,
    achados: derivarAchados(observacoes),
    tipoDente,
    resumo,
    detalhes: partesDetalhe.join('\n\n') || 'Sem observações registradas.',
  };
}

export async function listarHistoricoPaciente(pacienteId, { signal } = {}) {
  if (!pacienteId) return [];

  const consultas = await listConsultas({ signal });
  const hoje = new Date().toISOString().slice(0, 10);

  return consultas
    .filter((consulta) => String(consulta.pacienteId) === String(pacienteId))
    .filter((consulta) => consulta.statusApi !== 'CANCELADA')
    .filter(
      (consulta) =>
        consulta.statusApi === 'CONCLUIDA' || (consulta.data && consulta.data < hoje),
    )
    .map(normalizarHistorico)
    .sort((a, b) => {
      if (a.data !== b.data) return b.data.localeCompare(a.data);
      return (b.hora || '').localeCompare(a.hora || '');
    });
}

export async function buscarConsultaPorId(id) {
  const consulta = await apiGet(API_ENDPOINTS.CONSULTA(id));
  return normalizarConsulta(consulta);
}

export async function criarConsulta(dados) {
  const pular = Boolean(dados.pularOdontograma);
  const payload = {
    idCliente: Number(dados.idCliente),
    idUsuario: Number(dados.idUsuario),
    idEspecialidade: Number(dados.idEspecialidade),
    data: dados.data,
    horarioInicio: paraHHMMSS(dados.horarioInicio ?? dados.inicio),
    horarioFim: paraHHMMSS(dados.horarioFim ?? dados.fim),
    observacoes: dados.observacoes?.trim() ? dados.observacoes.trim() : null,
    pularOdontograma: pular,
    dentes: pular ? [] : (dados.dentes ?? []),
    tipoDente: pular ? null : (dados.tipoDente || null),
  };

  const criada = await apiPost(API_ENDPOINTS.CONSULTAS, payload);
  return normalizarConsulta(criada);
}

export async function reagendarConsulta(id, dados) {
  const payload = {
    data: dados.data,
    horarioInicio: paraHHMMSS(dados.horarioInicio ?? dados.inicio),
    horarioFim: paraHHMMSS(dados.horarioFim ?? dados.fim),
  };
  if (dados.observacoes !== undefined) {
    payload.observacoes = dados.observacoes;
  }

  const atualizada = await apiPut(API_ENDPOINTS.CONSULTA(id), payload);
  return normalizarConsulta(atualizada);
}

export async function alterarStatusConsulta(id, rotuloOuStatusApi) {
  const status = ROTULO_PARA_STATUS[rotuloOuStatusApi] ?? rotuloOuStatusApi;
  const atualizada = await apiPatch(API_ENDPOINTS.CONSULTA_STATUS(id), { status });
  return normalizarConsulta(atualizada);
}

export async function cancelarConsulta(id) {
  await apiDelete(API_ENDPOINTS.CONSULTA(id));
  return true;
}

export async function listarHorariosDisponiveis({
  idUsuario,
  data,
  duracaoMinutos,
  idConsulta,
}) {
  if (!idUsuario || !data || !duracaoMinutos) return [];

  const qs = new URLSearchParams({
    idUsuario: String(idUsuario),
    data: String(data),
    duracaoMinutos: String(duracaoMinutos),
  });
  if (idConsulta) {
    qs.set('idConsulta', String(idConsulta));
  }

  const resposta = await apiGet(`${API_ENDPOINTS.HORARIOS_DISPONIVEIS}?${qs.toString()}`);
  if (!Array.isArray(resposta)) return [];

  return resposta.map((slot) => ({
    inicio: hhmm(slot.horarioInicio),
    fim: hhmm(slot.horarioFim),
  }));
}

export async function obterDashboardAgendamento(periodo = '30d') {
  const qs = new URLSearchParams({ periodo: String(periodo) });
  return apiGet(`${API_ENDPOINTS.CONSULTAS_DASHBOARD}?${qs.toString()}`);
}
