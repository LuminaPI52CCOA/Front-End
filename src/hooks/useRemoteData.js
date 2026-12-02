import { useCallback, useEffect, useState } from 'react';

export function useRemoteData(loader) {
  const [state, setState] = useState({
    data: null,
    error: null,
    loading: true,
    loaderConcluido: null,
  });
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let cancelado = false;
    const controller = new AbortController();

    loader({ signal: controller.signal })
      .then((data) => {
        if (!cancelado) {
          setState({
            data,
            error: null,
            loading: false,
            loaderConcluido: loader,
          });
        }
      })
      .catch((error) => {
        if (cancelado || error?.name === 'AbortError') return;
        setState({
          data: null,
          error,
          loading: false,
          loaderConcluido: loader,
        });
      });

    return () => {
      cancelado = true;
      controller.abort();
    };
  }, [loader, tentativa]);

  const reload = useCallback(() => {
    setState((atual) => ({ ...atual, error: null, loading: true }));
    setTentativa((valor) => valor + 1);
  }, []);

  const loading = state.loading || state.loaderConcluido !== loader;

  return {
    data: state.data,
    error: state.error,
    loading,
    reload,
  };
}
