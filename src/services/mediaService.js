import { apiGet, apiPost, apiPatch, apiDelete } from './apiClient';
import { isSafeHttpUrl } from '../utils/urlSegura';

const enc = (valor) => encodeURIComponent(String(valor));

export async function getTiposMidia() {
  return apiGet('/tipos-midia');
}

export async function criarTipoMidia(nome, descricao = '') {
  return apiPost('/tipos-midia', { nome, descricao });
}

export async function iniciarUpload(clienteId, payload) {
  return apiPost(`/clientes/${enc(clienteId)}/midias/iniciar-upload`, payload);
}

export function fazerUploadS3(uploadUrl, file, onProgress) {
  if (import.meta.env.DEV && uploadUrl && uploadUrl.includes('mock-presigned-put=true')) {
    return new Promise((resolve) => {
      let progresso = 0;
      const interval = setInterval(() => {
        progresso += 25;
        if (onProgress) onProgress(Math.min(progresso, 100));
        if (progresso >= 100) {
          clearInterval(interval);
          resolve(true);
        }
      }, 80);
    });
  }

  if (!isSafeHttpUrl(uploadUrl, { exigirHttps: import.meta.env.PROD })) {
    return Promise.reject(new Error('URL de upload inválida ou insegura.'));
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');

    if (xhr.upload && onProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percentual = Math.round((event.loaded / event.total) * 100);
          onProgress(percentual);
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(true);
      } else {
        reject(new Error(`Falha no upload para o S3: status ${xhr.status}`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Erro de conexão ao enviar arquivo para o S3.'));
    };

    xhr.send(file);
  });
}

export async function confirmarUpload(clienteId, midiaId) {
  return apiPatch(`/clientes/${enc(clienteId)}/midias/${enc(midiaId)}/confirmar`);
}

export async function getMidias(clienteId, filtros = {}) {
  const query = new URLSearchParams();
  if (filtros.tipoId) query.append('tipoId', filtros.tipoId);
  if (filtros.consultaId) query.append('consultaId', filtros.consultaId);
  if (filtros.dentistaId) query.append('dentistaId', filtros.dentistaId);
  if (filtros.data) query.append('data', filtros.data);

  const queryString = query.toString();
  const base = `/clientes/${enc(clienteId)}/midias`;
  const endpoint = queryString ? `${base}?${queryString}` : base;

  return apiGet(endpoint);
}

export async function excluirMidia(clienteId, midiaId) {
  return apiDelete(`/clientes/${enc(clienteId)}/midias/${enc(midiaId)}`);
}
