const MAPA_PERFIL_POR_ID = {
  1: 'ADMIN',
  2: 'DENTISTA',
  3: 'RECEPCIONISTA',
};

export function getUsuarioSessao() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getPerfil() {
  const user = getUsuarioSessao();
  if (!user) return '';

  const base = user.usuario ?? user;
  const perfilBruto = String(
    user.perfil ?? user.role ?? base.perfil ?? base.role ?? '',
  )
    .trim()
    .toUpperCase()
    .replace(/^ROLE_/, '');

  if (perfilBruto) return perfilBruto;

  const fkPerfil = Number(user.fkPerfil ?? base.fkPerfil);
  return MAPA_PERFIL_POR_ID[fkPerfil] ?? '';
}

export function isAdmin() {
  return getPerfil() === 'ADMIN';
}

export function isRecepcionista() {
  return getPerfil() === 'RECEPCIONISTA';
}

export function isDentista() {
  return getPerfil() === 'DENTISTA';
}

export function podeGerenciarUsuarios() {
  const perfil = getPerfil();
  return perfil === 'ADMIN' || perfil === 'RECEPCIONISTA';
}

export function podeCriarAgendamento() {
  const perfil = getPerfil();
  return perfil === 'ADMIN' || perfil === 'RECEPCIONISTA';
}

export function isPrimeiroAcesso() {
  const user = getUsuarioSessao();
  if (!user) return false;
  const base = user.usuario ?? user;
  return Boolean(user.primeiroAcesso ?? base.primeiroAcesso);
}

export function getUsuarioLogadoId() {
  const user = getUsuarioSessao();
  if (!user) return null;
  const base = user.usuario ?? user;
  return (
    user.userId ??
    base.userId ??
    base.idUsuario ??
    user.idUsuario ??
    base.id ??
    user.id ??
    null
  );
}

export function atualizarSessaoUsuario(parcial) {
  if (!parcial || typeof parcial !== 'object') return null;
  const atual = getUsuarioSessao();
  if (!atual) return null;

  const atualizado = {
    ...atual,
    ...parcial,
  };

  if (atual.usuario && typeof atual.usuario === 'object') {
    atualizado.usuario = {
      ...atual.usuario,
      ...parcial,
    };
  }

  localStorage.setItem('user', JSON.stringify(atualizado));
  return atualizado;
}

export function getDentistaLogado() {
  const user = getUsuarioSessao();
  if (!user) return null;

  const base = user.usuario ?? user;
  const perfil = getPerfil();
  const fkPerfil = Number(user.fkPerfil ?? base.fkPerfil);

  if (perfil !== 'DENTISTA' && fkPerfil !== 2) return null;

  const id = getUsuarioLogadoId();

  return {
    id,
    nome: base.nome ?? user.nome ?? '',
    cro: base.cro ?? user.cro ?? '',
    email: base.email ?? user.email ?? '',
    telefone: base.telefone ?? user.telefone ?? '',
    especialidade: base.especialidade ?? 'Clínica Geral',
    ativo: base.ativo ?? user.ativo ?? true,
  };
}
