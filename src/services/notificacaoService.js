import { API_ENDPOINTS } from '../api/config';
import { ApiError, apiGet, apiPatch, apiPost, apiPublicPost } from './apiClient';

const PADRAO_TOKEN_CONFIRMACAO = /^[a-zA-Z0-9_-]{8,128}$/;

export async function listarNotificacoes(data, status) {
  const params = new URLSearchParams();
  if (data) params.append('data', data);
  if (status) params.append('status', status);

  const query = params.toString();
  const endpoint = query
    ? `${API_ENDPOINTS.NOTIFICACOES_WHATSAPP}?${query}`
    : API_ENDPOINTS.NOTIFICACOES_WHATSAPP;

  return apiGet(endpoint);
}

export async function marcarComoDisparado(idNotificacao) {
  return apiPatch(API_ENDPOINTS.NOTIFICACAO_DISPARAR(idNotificacao));
}

export async function processarNotificacoesD1() {
  return apiPost(API_ENDPOINTS.PROCESSAR_NOTIFICACOES_D1);
}

export async function confirmarConsultaPublica(token) {
  const limpo = String(token ?? '').trim();
  if (!PADRAO_TOKEN_CONFIRMACAO.test(limpo)) {
    throw new ApiError(400, 'Token de confirmação inválido ou malformado.');
  }

  return apiPublicPost(API_ENDPOINTS.CONFIRMAR_CONSULTA(limpo));
}
