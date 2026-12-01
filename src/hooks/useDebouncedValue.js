import { useEffect, useState } from 'react';

export function useDebouncedValue(valor, atrasoMs = 300) {
  const [valorDebounced, setValorDebounced] = useState(valor);

  useEffect(() => {
    const atraso = valor === '' || valor === null || valor === undefined ? 0 : atrasoMs;
    const timer = setTimeout(() => {
      setValorDebounced(valor);
    }, atraso);

    return () => clearTimeout(timer);
  }, [valor, atrasoMs]);

  return valor === '' ? '' : valorDebounced;
}
