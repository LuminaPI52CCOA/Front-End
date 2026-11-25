import { API_ENDPOINTS } from '../api/config';
import { ApiError, apiGet, apiPatch, apiPost, apiPut } from './apiClient';
import { hojeISO } from '../utils/datas';
import { invalidarCache } from '../utils/cacheMemoria';

export const PERFIL_ID = {
  ADMIN: 1,
  DENTISTA: 2,
  RECEPCIONISTA: 3,
};

const ROTULO_POR_ID = {
  1: 'Administrador',
  2: 'Dentista',
  3: 'Recepcionista',
};

const CODIGO_POR_ID = {
  1: 'ADMIN',
  2: 'DENTISTA',
  3: 'RECEPCIONISTA',
};

function resolverPerfilCodigo(usuario) {
  const bruto = String(
    usuario?.perfil?.nome ??
      usuario?.perfil ??
      usuario?.role ??
      '',
  )
    .trim()
    .toUpperCase()
    .replace(/^ROLE_/, '');

  if (bruto === 'ADMIN' || bruto === 'ADMINISTRADOR') return 'ADMIN';
  if (bruto === 'DENTISTA') return 'DENTISTA';
  if (bruto === 'RECEPCIONISTA') return 'RECEPCIONISTA';

  const fk = Number(usuario?.fkPerfil ?? usuario?.perfil?.idPerfil ?? usuario?.perfil?.id);
  return CODIGO_POR_ID[fk] ?? 'RECEPCIONISTA';
}

function resolverFkPerfil(usuario) {
  const fk = Number(usuario?.fkPerfil ?? usuario?.perfil?.idPerfil ?? usuario?.perfil?.id);
  if (fk === 1 || fk === 2 || fk === 3) return fk;
  const codigo = resolverPerfilCodigo(usuario);
  return PERFIL_ID[codigo] ?? PERFIL_ID.RECEPCIONISTA;
}

export function normalizarUsuario(usuario) {
  if (!usuario) return null;
  const fkPerfil = resolverFkPerfil(usuario);
  const perfilCodigo = CODIGO_POR_ID[fkPerfil] ?? resolverPerfilCodigo(usuario);
  const ativo = usuario.ativo !== false;

  return {
    id: usuario.idUsuario ?? usuario.id ?? null,
    nome: usuario.nome ?? '',
    email: usuario.email ?? '',
    cpf: usuario.cpf ?? '',
    cro: fkPerfil === PERFIL_ID.DENTISTA ? (usuario.cro ?? '') : '',
    fkPerfil,
    perfilCodigo,
    perfilRotulo: ROTULO_POR_ID[fkPerfil] ?? 'Usuário',
    ativo,
    status: ativo ? 'Ativo' : 'Inativo',
    primeiroAcesso: Boolean(usuario.primeiroAcesso),
    emailEnviado: usuario.emailEnviado !== false,
    avisoEmail: usuario.avisoEmail ?? usuario.aviso ?? null,
  };
}

function personalizarMensagemPermissao(error, acao) {
  if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
    const padrao = `Apenas recepcionistas ou administradores autenticados podem ${acao}.`;
    const msg = error.message && !/erro\s+(401|403)/i.test(error.message) ? error.message : padrao;
    return new ApiError(error.status, msg, error.campos, error.dados);
  }
  return error;
}

export const userService = {
  async listarUsuarios({
    termo = '',
    fkPerfil = '',
    ativo = '',
    page = 0,
    size = 8,
    sort = 'nome,asc',
    signal,
  } = {}) {
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('size', String(size));
    if (sort) params.set('sort', sort);
    if (fkPerfil !== '' && fkPerfil !== null && fkPerfil !== undefined) {
      params.set('fkPerfil', String(fkPerfil));
    }
    if (ativo !== '' && ativo !== null && ativo !== undefined) {
      params.set('ativo', String(ativo));
    }
    const buscaLimpa = String(termo || '').trim();
    if (buscaLimpa) {
      params.set('termo', buscaLimpa);
    }

    let resposta;
    try {
      resposta = await apiGet(`${API_ENDPOINTS.USUARIOS}?${params.toString()}`, { signal });
    } catch (error) {
      throw personalizarMensagemPermissao(error, 'listar usuários');
    }

    const isPageObject =
      resposta && !Array.isArray(resposta) && Array.isArray(resposta.content);
    const listaBruta = Array.isArray(resposta)
      ? resposta
      : isPageObject
        ? resposta.content
        : [];

    let content = listaBruta.map(normalizarUsuario).filter(Boolean);

    if (!isPageObject) {
      if (fkPerfil !== '' && fkPerfil !== null && fkPerfil !== undefined) {
        content = content.filter((u) => String(u.fkPerfil) === String(fkPerfil));
      }
      if (ativo !== '' && ativo !== null && ativo !== undefined) {
        const esperado = String(ativo) === 'true';
        content = content.filter((u) => u.ativo === esperado);
      }
      if (buscaLimpa) {
        const alvo = buscaLimpa.toLowerCase();
        const alvoDigitos = buscaLimpa.replace(/\D/g, '');
        content = content.filter((u) => {
          const bateTexto =
            u.nome.toLowerCase().includes(alvo) ||
            u.email.toLowerCase().includes(alvo) ||
            u.cro.toLowerCase().includes(alvo);
          const bateCpf = alvoDigitos.length > 0 && u.cpf.replace(/\D/g, '').includes(alvoDigitos);
          return bateTexto || bateCpf;
        });
      }

      const totalElements = content.length;
      const totalPages = totalElements > 0 ? Math.ceil(totalElements / size) : 0;
      const offset = page * size;
      return {
        content: content.slice(offset, offset + size),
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

    const pageNumber = resposta.number ?? page;
    const pageSize = resposta.size ?? size;
    const totalElements = resposta.totalElements ?? content.length;
    const totalPages =
      resposta.totalPages ?? (totalElements > 0 ? Math.ceil(totalElements / pageSize) : 0);
    const offset = resposta.pageable?.offset ?? pageNumber * pageSize;

    return {
      content,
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
  },

  async cadastrarUsuario({ nome, cpf, email, fkPerfil, cro }) {
    const fkNumerico = Number(fkPerfil);
    const payload = {
      nome: String(nome || '').trim(),
      cpf: String(cpf || '').replace(/\D/g, ''),
      email: String(email || '').trim(),
      fkPerfil: fkNumerico,
    };

    if (fkNumerico === PERFIL_ID.DENTISTA) {
      payload.cro = String(cro || '').trim();
    }

    try {
      const resposta = await apiPost(API_ENDPOINTS.USUARIOS, payload);
      invalidarCache('dentistas-opcoes');
      return normalizarUsuario(resposta);
    } catch (error) {
      throw personalizarMensagemPermissao(error, 'cadastrar novos usuários');
    }
  },

  async atualizarUsuario(id, { nome, email, cro, cpf, fkPerfil }) {
    const usuarioAtual = await apiGet(API_ENDPOINTS.USUARIO_POR_ID(id)).catch(() => null);
    const fkResolvido = Number(fkPerfil ?? usuarioAtual?.fkPerfil ?? PERFIL_ID.DENTISTA);

    const payload = {
      nome: String(nome ?? usuarioAtual?.nome ?? '').trim(),
      email: String(email ?? usuarioAtual?.email ?? '').trim(),
      fkPerfil: fkResolvido,
    };

    const cpfLimpo = String(cpf ?? usuarioAtual?.cpf ?? '').replace(/\D/g, '');
    if (cpfLimpo) {
      payload.cpf = cpfLimpo;
    }

    if (fkResolvido === PERFIL_ID.DENTISTA) {
      payload.cro = String(cro ?? usuarioAtual?.cro ?? '').trim();
    }

    try {
      const resposta = await apiPut(API_ENDPOINTS.USUARIO_POR_ID(id), payload);
      invalidarCache('dentistas-opcoes');
      return normalizarUsuario(resposta);
    } catch (error) {
      throw personalizarMensagemPermissao(error, 'atualizar dados do usuário');
    }
  },

  async desativarUsuario(id) {
    try {
      const resposta = await apiPatch(API_ENDPOINTS.USUARIO_DESATIVAR(id));
      invalidarCache('dentistas-opcoes');
      return resposta;
    } catch (error) {
      throw personalizarMensagemPermissao(error, 'desativar usuários');
    }
  },

  async reativarUsuario(id) {
    try {
      const resposta = await apiPatch(API_ENDPOINTS.USUARIO_REATIVAR(id));
      invalidarCache('dentistas-opcoes');
      return resposta;
    } catch (error) {
      throw personalizarMensagemPermissao(error, 'reativar usuários');
    }
  },

  async reenviarAcesso(id) {
    try {
      return await apiPost(API_ENDPOINTS.USUARIO_REENVIAR_ACESSO(id));
    } catch (error) {
      throw personalizarMensagemPermissao(error, 'reenviar os dados de acesso');
    }
  },

  async redefinirSenhaPrimeiroAcesso({ senhaAtual, novaSenha, confirmacaoSenha }) {
    return apiPost(API_ENDPOINTS.PRIMEIRO_ACESSO_SENHA, {
      senhaAtual,
      novaSenha,
      confirmacaoSenha,
    });
  },

  async contarConsultasFuturasDentista(dentistaId) {
    if (!dentistaId) return 0;
    try {
      const hoje = hojeISO();
      const params = new URLSearchParams({ dataInicio: hoje });
      const consultas = await apiGet(
        `${API_ENDPOINTS.CONSULTAS_DENTISTA(dentistaId)}?${params.toString()}`,
      );
      if (!Array.isArray(consultas)) return 0;

      return consultas.filter((consulta) => {
        const status = String(consulta.status || '').toUpperCase();
        const ativa = status === 'AGENDADA' || status === 'CONFIRMADA';
        return ativa && String(consulta.data || '') >= hoje;
      }).length;
    } catch {
      return null;
    }
  },
};
