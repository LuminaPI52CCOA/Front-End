import { API_ENDPOINTS } from '../api/config';
import { apiGet } from './apiClient';

function extrairItemResponsavel(json) {
  if (Array.isArray(json)) {
    return json.length > 0 ? json[0] : null;
  }
  if (json && Array.isArray(json.content)) {
    return json.content.length > 0 ? json.content[0] : null;
  }
  if (json && typeof json === 'object') {
    return json;
  }
  return null;
}

export async function searchGuardianByCpf(cpf) {
  const cleanCpf = (cpf || '').replace(/\D/g, '');

  if (cleanCpf.length !== 11) {
    return { found: false, data: null };
  }

  let json;

  try {
    json = await apiGet(`${API_ENDPOINTS.CLIENTES}?cpf=${encodeURIComponent(cleanCpf)}`);
  } catch (error) {
    if (error?.status !== 404 && error?.status !== 401 && cpf.includes('.')) {
      try {
        json = await apiGet(`${API_ENDPOINTS.CLIENTES}?cpf=${encodeURIComponent(cpf)}`);
      } catch {
        return { found: false, data: null };
      }
    } else {
      return { found: false, data: null };
    }
  }

  const item = extrairItemResponsavel(json);

  if (item && (item.nome || item.nomeCompleto || item.nomeResponsavel || item.name)) {
    return {
      found: true,
      data: {
        nome: item.nome || item.nomeCompleto || item.nomeResponsavel || item.name || '',
        rg: item.rg || item.rgResponsavel || '',
        grauParentesco: item.grauParentesco || item.parentesco || 'Pai / Mãe',
      },
    };
  }

  return { found: false, data: null };
}
