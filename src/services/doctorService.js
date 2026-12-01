import { API_ENDPOINTS } from '../api/config';
import { apiGet, apiPatch, apiPut } from './apiClient';
import { invalidarCache, obterComCache } from '../utils/cacheMemoria';
import { userService, PERFIL_ID } from './userService';

const PERFIL_DENTISTA = PERFIL_ID.DENTISTA;

const normalizarDentista = (usuario) => ({
  id: usuario.idUsuario ?? usuario.id,
  nome: usuario.nome,
  cro: usuario.cro ?? '',
  cpf: usuario.cpf ?? '',
  email: usuario.email ?? '',
  especialidade: usuario.especialidade ?? 'Clínica Geral',
  status: usuario.ativo !== false ? 'Ativo' : 'Inativo',
  primeiroAcesso: Boolean(usuario.primeiroAcesso),
  telefone: '',
  endereco: {
    cep: '',
    rua: '',
    bairro: '',
    numero: '',
    complemento: '',
  },
  autorizacoes: ['Atendimento Clínico', 'Avaliação e Diagnóstico'],
});

export async function listDoctorsPaginated({
  page = 0,
  size = 6,
  sort = 'nome,asc',
  nome = '',
  signal,
} = {}) {
  let resposta;

  try {
    const params = new URLSearchParams();
    params.set('fkPerfil', String(PERFIL_DENTISTA));
    params.set('page', String(page));
    params.set('size', String(size));
    if (sort) params.set('sort', sort);
    if (nome && nome.trim()) params.set('nome', nome.trim());

    resposta = await apiGet(`${API_ENDPOINTS.USUARIOS}?${params.toString()}`, { signal });
  } catch (error) {
    if (error?.name === 'AbortError' || error?.status !== 403) {
      throw error;
    }
    const consultas = await apiGet(API_ENDPOINTS.CONSULTAS, { signal });
    const dentistasMap = new Map();
    consultas.forEach(({ usuario }) => {
      if (usuario && usuario.idUsuario) {
        dentistasMap.set(usuario.idUsuario, usuario);
      }
    });
    resposta = Array.from(dentistasMap.values());
  }

  const isPageObject = resposta && !Array.isArray(resposta) && Array.isArray(resposta.content);
  const usuariosBrutos = Array.isArray(resposta)
    ? resposta
    : isPageObject
      ? resposta.content
      : [];

  const dentistas = usuariosBrutos
    .filter((usuario) => usuario.fkPerfil === PERFIL_DENTISTA || usuario.fkPerfil == null)
    .map(normalizarDentista);

  if (isPageObject) {
    const pageNumber = resposta.number ?? page;
    const pageSize = resposta.size ?? size;
    const totalElements = resposta.totalElements ?? dentistas.length;
    const totalPages =
      resposta.totalPages ?? (totalElements > 0 ? Math.ceil(totalElements / pageSize) : 0);
    const offset = resposta.pageable?.offset ?? pageNumber * pageSize;

    return {
      content: dentistas,
      pageInfo: {
        page: pageNumber,
        size: pageSize,
        offset,
        totalElements,
        totalPages,
        first: Boolean(resposta.first),
        last: Boolean(resposta.last),
      },
    };
  }

  const totalElements = dentistas.length;
  const totalPages = totalElements > 0 ? Math.ceil(totalElements / size) : 0;
  const offset = page * size;
  const fatia = dentistas.slice(offset, offset + size);

  return {
    content: fatia,
    pageInfo: {
      page,
      size,
      offset,
      totalElements,
      totalPages,
      first: page === 0,
      last: page >= Math.max(0, totalPages - 1),
    },
  };
}

export async function listDoctors() {
  const { content } = await listDoctorsPaginated({ page: 0, size: 100, sort: 'nome,asc' });
  return content;
}

async function buscarDentistasOpcoesRemoto({ nome = '', size = 100, signal } = {}) {
  try {
    const params = new URLSearchParams();
    params.set('page', '0');
    params.set('size', String(size));
    if (nome && nome.trim()) params.set('nome', nome.trim());

    const resposta = await apiGet(`${API_ENDPOINTS.DENTISTAS_OPCOES}?${params.toString()}`, {
      signal,
    });
    const itens = Array.isArray(resposta)
      ? resposta
      : Array.isArray(resposta?.content)
        ? resposta.content
        : [];

    return itens.map((item) => ({
      id: item.idUsuario,
      nome: item.nome,
      cro: item.cro ?? '',
      value: String(item.idUsuario),
      label: item.cro ? `${item.nome} (${item.cro})` : item.nome,
    }));
  } catch (error) {
    if (error?.name === 'AbortError' || error?.status !== 403) {
      throw error;
    }
    const dentistas = await listDoctors();
    return dentistas
      .filter((d) => d.status === 'Ativo')
      .map((d) => ({
        id: d.id,
        nome: d.nome,
        cro: d.cro ?? '',
        value: String(d.id),
        label: d.cro ? `${d.nome} (${d.cro})` : d.nome,
      }));
  }
}

export async function listDentistasOpcoes({ nome = '', size = 100, signal } = {}) {
  const termo = nome.trim();
  if (!termo && size === 100) {
    return obterComCache(
      'dentistas-opcoes:padrao',
      () => buscarDentistasOpcoesRemoto({ nome: '', size: 100 }),
      60_000,
    );
  }
  return buscarDentistasOpcoesRemoto({ nome: termo, size, signal });
}

export async function getDoctorById(id, { signal } = {}) {
  try {
    const usuario = await apiGet(API_ENDPOINTS.USUARIO_POR_ID(id), { signal });
    if (!usuario) return null;
    return normalizarDentista(usuario);
  } catch (error) {
    if (error?.status === 403) {
      const lista = await listDoctors();
      const dentista = lista.find((d) => String(d.id) === String(id));
      if (dentista) return dentista;
    }
    throw error;
  }
}

export async function updateDoctor(id, dados) {
  const usuarioAtual = await apiGet(API_ENDPOINTS.USUARIO_POR_ID(id)).catch(() => null);

  const payload = {
    nome: String(dados.nome ?? usuarioAtual?.nome ?? '').trim(),
    email: String(dados.email ?? usuarioAtual?.email ?? '').trim(),
    fkPerfil: usuarioAtual?.fkPerfil ?? PERFIL_DENTISTA,
    cro: String(dados.cro ?? usuarioAtual?.cro ?? '').trim(),
  };

  const cpfExistente = String(dados.cpf ?? usuarioAtual?.cpf ?? '').replace(/\D/g, '');
  if (cpfExistente) {
    payload.cpf = cpfExistente;
  }

  const response = await apiPut(API_ENDPOINTS.USUARIO_POR_ID(id), payload);
  invalidarCache('dentistas-opcoes');
  return normalizarDentista(response);
}

export async function deactivateDoctor(id) {
  const resposta = await apiPatch(API_ENDPOINTS.USUARIO_DESATIVAR(id));
  invalidarCache('dentistas-opcoes');
  return resposta;
}

export async function createDoctor(dados) {
  const criado = await userService.cadastrarUsuario({
    nome: dados.nome,
    cpf: dados.cpf,
    email: dados.email,
    cro: dados.cro,
    fkPerfil: PERFIL_DENTISTA,
  });
  return normalizarDentista(criado);
}
