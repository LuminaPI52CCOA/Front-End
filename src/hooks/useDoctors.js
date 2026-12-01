import { useCallback } from 'react';
import { listDoctorsPaginated } from '../services/doctorService';
import { listConsultas } from '../services/consultaService';
import { hojeISO } from '../utils/datas';
import { obterComCache } from '../utils/cacheMemoria';
import { useRemoteData } from './useRemoteData';

const PAGE_INFO_PADRAO = {
  page: 0,
  size: 6,
  offset: 0,
  totalElements: 0,
  totalPages: 0,
  first: true,
  last: true,
};

export function useDoctors({
  page = 0,
  size = 100,
  sort = 'nome,asc',
  nome = '',
} = {}) {
  const carregarDentistas = useCallback(
    ({ signal } = {}) => listDoctorsPaginated({ page, size, sort, nome, signal }),
    [page, size, sort, nome],
  );

  const carregarConsultasFuturas = useCallback(
    () =>
      obterComCache(
        `consultas-a-partir:${hojeISO()}`,
        () => listConsultas({ dataInicio: hojeISO() }).catch(() => []),
        30_000,
      ),
    [],
  );

  const { data: resultadoDentistas, ...resto } = useRemoteData(carregarDentistas);
  const { data: consultas } = useRemoteData(carregarConsultasFuturas);

  return {
    dentistas: resultadoDentistas?.content ?? [],
    pageInfo:
      resultadoDentistas?.pageInfo ?? {
        ...PAGE_INFO_PADRAO,
        page,
        size,
        offset: page * size,
      },
    consultas: consultas ?? [],
    ...resto,
  };
}
