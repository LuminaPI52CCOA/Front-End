import { API_ENDPOINTS } from '../api/config';
import { apiDelete, apiGet, apiPost } from './apiClient';

const buildEndpoint = (endpoint, params = {}) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value));
    }
  });
  const query = qs.toString();
  return query ? `${endpoint}?${query}` : endpoint;
};

export const alexaService = {
  async obterStatus(usuarioId) {
    const endpoint = buildEndpoint(API_ENDPOINTS.ALEXA_STATUS, { usuarioId });
    return apiGet(endpoint);
  },

  async gerarPin(usuarioId) {
    const endpoint = buildEndpoint(API_ENDPOINTS.ALEXA_GERAR_PIN, { usuarioId });
    return apiPost(endpoint);
  },

  async desconectar(usuarioId) {
    const endpoint = buildEndpoint(API_ENDPOINTS.ALEXA_DESCONECTAR, { usuarioId });
    await apiDelete(endpoint);
    return true;
  },
};
