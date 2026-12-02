const cacheDados = new Map();
const requisicoesEmVoo = new Map();

export function obterComCache(chave, carregador, ttlMs = 60_000) {
  const agora = Date.now();
  const salvo = cacheDados.get(chave);

  if (salvo && agora < salvo.expiraEm) {
    return Promise.resolve(salvo.dados);
  }

  const pendente = requisicoesEmVoo.get(chave);
  if (pendente) {
    return pendente;
  }

  const promessa = Promise.resolve()
    .then(() => carregador())
    .then((dados) => {
      cacheDados.set(chave, {
        dados,
        expiraEm: Date.now() + ttlMs,
      });
      requisicoesEmVoo.delete(chave);
      return dados;
    })
    .catch((erro) => {
      requisicoesEmVoo.delete(chave);
      throw erro;
    });

  requisicoesEmVoo.set(chave, promessa);
  return promessa;
}

export function invalidarCache(prefixo = '') {
  if (!prefixo) {
    cacheDados.clear();
    requisicoesEmVoo.clear();
    return;
  }

  for (const chave of cacheDados.keys()) {
    if (chave.startsWith(prefixo)) {
      cacheDados.delete(chave);
    }
  }
  for (const chave of requisicoesEmVoo.keys()) {
    if (chave.startsWith(prefixo)) {
      requisicoesEmVoo.delete(chave);
    }
  }
}
