import { useCallback } from 'react';
import { listarHistoricoPaciente } from '../services/consultaService';
import { useRemoteData } from './useRemoteData';

export function useHistoricoPaciente(pacienteId) {
  const carregar = useCallback(
    async ({ signal } = {}) => {
      if (!pacienteId) return [];
      return listarHistoricoPaciente(pacienteId, { signal });
    },
    [pacienteId],
  );

  const { data, loading, error, reload } = useRemoteData(carregar);

  return {
    historico: data ?? [],
    loading,
    error,
    reload,
  };
}
