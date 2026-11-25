import { useCallback } from 'react';
import { userService } from '../services/userService';
import { useRemoteData } from './useRemoteData';

const PAGE_INFO_PADRAO = {
  page: 0,
  size: 8,
  offset: 0,
  totalElements: 0,
  totalPages: 0,
  first: true,
  last: true,
};

export function useUsuarios({
  termo = '',
  fkPerfil = '',
  ativo = '',
  page = 0,
  size = 8,
  sort = 'nome,asc',
} = {}) {
  const carregar = useCallback(
    ({ signal } = {}) =>
      userService.listarUsuarios({
        termo,
        fkPerfil,
        ativo,
        page,
        size,
        sort,
        signal,
      }),
    [termo, fkPerfil, ativo, page, size, sort],
  );

  const { data, ...resto } = useRemoteData(carregar);

  return {
    usuarios: data?.content ?? [],
    pageInfo: data?.pageInfo ?? {
      ...PAGE_INFO_PADRAO,
      page,
      size,
      offset: page * size,
    },
    ...resto,
  };
}
