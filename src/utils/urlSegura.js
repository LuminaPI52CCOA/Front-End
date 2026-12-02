export function isSafeHttpUrl(url, { exigirHttps = false } = {}) {
  if (!url || typeof url !== 'string') return false;
  const limpo = url.trim();
  if (!limpo) return false;

  try {
    const parsed = new URL(limpo);
    if (exigirHttps) {
      return parsed.protocol === 'https:';
    }
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeWhatsAppUrl(url) {
  if (!isSafeHttpUrl(url, { exigirHttps: true })) return false;
  try {
    const { hostname } = new URL(url.trim());
    return (
      hostname === 'wa.me' ||
      hostname === 'api.whatsapp.com' ||
      hostname === 'web.whatsapp.com'
    );
  } catch {
    return false;
  }
}

export function abrirUrlExternaSegura(url) {
  if (!isSafeHttpUrl(url)) return false;
  const parsed = new URL(url.trim());
  const novaJanela = window.open(parsed.href, '_blank', 'noopener,noreferrer');
  if (novaJanela) {
    novaJanela.opener = null;
  }
  return true;
}
