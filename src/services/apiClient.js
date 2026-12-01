import { API_BASE_URL, API_ENDPOINTS } from '../api/config';
import { authService } from './authService';
import { atualizarSessaoUsuario, isPrimeiroAcesso } from '../utils/sessao';

export class ApiError extends Error {
  constructor(status, message, campos = null, dados = null) {
    super(message);
    this.status = status;
    this.campos = campos;
    this.dados = dados;
  }
}

let redirecionando = false;

function ehErroDeAborto(erro) {
  return erro?.name === 'AbortError';
}

function indicaPrimeiroAcessoPendente(errorBody) {
  if (!errorBody || typeof errorBody !== 'object') return false;
  if (errorBody.primeiroAcesso === true) return true;

  const codigo = String(errorBody.codigo ?? errorBody.code ?? errorBody.erro ?? '').toUpperCase();
  if (codigo.includes('PRIMEIRO_ACESSO') || codigo.includes('SENHA_PROVISORIA')) {
    return true;
  }

  const texto = String(errorBody.mensagem ?? errorBody.message ?? errorBody.erro ?? '');
  return /primeiro[\s_-]?acesso|redefinir[\s_-]?senha|troca.*senha.*obrigat/i.test(texto);
}

async function requisitar(path, options = {}) {
  const { isMultipart = false, headers: extraHeaders, ...fetchOptions } = options;

  const montarHeaders = () => {
    const base = {
      ...authService.getAuthHeaders(),
      ...(extraHeaders || {}),
    };
    if (isMultipart) {
      delete base['Content-Type'];
    }
    return base;
  };

  const executar = () =>
    fetch(`${API_BASE_URL}${path}`, {
      ...fetchOptions,
      headers: montarHeaders(),
      credentials: 'include',
    });

  let response;

  try {
    response = await executar();
  } catch (erro) {
    if (ehErroDeAborto(erro)) throw erro;
    throw new ApiError(0, 'Não foi possível conectar ao servidor.');
  }

  if (response.status === 401 && authService.getToken()) {
    authService.clearToken();

    try {
      response = await executar();
    } catch (erro) {
      if (ehErroDeAborto(erro)) throw erro;
      throw new ApiError(0, 'Não foi possível conectar ao servidor.');
    }
  }

  if (response.status === 401) {
    authService.clearSession();

    if (
      !redirecionando &&
      typeof window !== 'undefined' &&
      window.location.pathname !== '/login'
    ) {
      redirecionando = true;
      window.location.assign('/login');
    }
    return response;
  }

  if (
    response.status === 403 &&
    path !== API_ENDPOINTS.PRIMEIRO_ACESSO_SENHA &&
    path !== API_ENDPOINTS.LOGOUT
  ) {
    const copiaErro = await response.clone().json().catch(() => null);
    if (indicaPrimeiroAcessoPendente(copiaErro) || isPrimeiroAcesso()) {
      atualizarSessaoUsuario({ primeiroAcesso: true });
      if (
        !redirecionando &&
        typeof window !== 'undefined' &&
        window.location.pathname !== '/redefinir-senha'
      ) {
        redirecionando = true;
        window.location.assign('/redefinir-senha');
      }
    }
  }

  return response;
}

async function extrairErro(response, padrao) {
  const errorBody = await response.json().catch(() => null);
  const campos = errorBody?.campos ?? null;
  let message =
    errorBody?.mensagem ||
    errorBody?.message ||
    errorBody?.erro ||
    (response.status === 401 ? 'Sessão expirada. Faça login novamente.' : padrao);
  if (campos && typeof campos === 'object') {
    const detalhes = Object.entries(campos)
      .map(([campo, msg]) => `${campo}: ${msg}`)
      .join('; ');
    if (detalhes && (!errorBody?.mensagem || errorBody.mensagem.includes('inválidos'))) {
      message = `${message} (${detalhes})`;
    }
  }
  return new ApiError(response.status, message, campos, errorBody);
}

export async function apiGet(path, options = {}) {
  const response = await requisitar(path, { ...options, method: 'GET' });

  if (response.status === 204) return [];

  if (!response.ok) {
    throw await extrairErro(response, `Erro ${response.status} ao buscar os dados.`);
  }

  return response.json();
}

export async function apiUpload(path, formData, options = {}) {
  const response = await requisitar(path, {
    ...options,
    method: 'POST',
    body: formData,
    isMultipart: true,
  });

  if (response.status === 204) return null;

  if (!response.ok) {
    const fallback =
      response.status === 413
        ? 'Tamanho do arquivo excede o limite máximo permitido de 10MB.'
        : `Erro ${response.status} ao enviar o arquivo.`;
    throw await extrairErro(response, fallback);
  }

  return response.json();
}

export async function apiPost(path, body, options = {}) {
  const response = await requisitar(path, {
    ...options,
    method: 'POST',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) return [];

  if (!response.ok) {
    throw await extrairErro(response, `Erro ${response.status} ao enviar os dados.`);
  }

  return response.json();
}

export async function apiPublicPost(path, body, options = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      credentials: 'omit',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (erro) {
    if (ehErroDeAborto(erro)) throw erro;
    throw new ApiError(0, 'Não foi possível conectar ao servidor.');
  }

  if (response.status === 204) return {};

  if (!response.ok) {
    throw await extrairErro(response, `Erro ${response.status} ao processar solicitação.`);
  }

  return response.json();
}

export async function apiPut(path, body, options = {}) {
  const response = await requisitar(path, {
    ...options,
    method: 'PUT',
    body: JSON.stringify(body),
  });

  if (response.status === 204) return [];

  if (!response.ok) {
    throw await extrairErro(response, `Erro ${response.status} ao atualizar os dados.`);
  }

  return response.json();
}

export async function apiPatch(path, body, options = {}) {
  const response = await requisitar(path, {
    ...options,
    method: 'PATCH',
    body: body ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) return true;

  if (!response.ok) {
    throw await extrairErro(response, `Erro ${response.status} ao atualizar os dados.`);
  }

  return response.json().catch(() => true);
}

export async function apiDelete(path, options = {}) {
  const response = await requisitar(path, { ...options, method: 'DELETE' });

  if (response.status === 204 || response.ok) return true;

  throw await extrairErro(response, `Erro ${response.status} ao excluir os dados.`);
}
