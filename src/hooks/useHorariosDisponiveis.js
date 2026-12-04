import { useCallback } from 'react';
import { useBloqueios } from '../context/BloqueiosContexto';
import { listarHorariosDisponiveis } from '../services/consultaService';
import { FIM_EXPEDIENTE, INTERVALO_HORARIO_MINUTOS } from '../data/agenda';
import { useRemoteData } from './useRemoteData';

const hhmmParaMinutos = (hhmm) => {
  const [hora, minuto] = String(hhmm).split(':').map(Number);
  return hora * 60 + minuto;
};

const minutosParaHHMM = (minutos) =>
  `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(
    minutos % 60,
  ).padStart(2, '0')}`;

const completarAteFimExpediente = (slots, duracaoMinutos, turnoBloqueado) => {
  if (slots.length === 0) {
    return slots;
  }

  const limiteInicio = hhmmParaMinutos(FIM_EXPEDIENTE);
  const ultimoInicio = slots.reduce(
    (maior, slot) => Math.max(maior, hhmmParaMinutos(slot.inicio)),
    Number.NEGATIVE_INFINITY,
  );

  if (!Number.isFinite(ultimoInicio) || ultimoInicio >= limiteInicio) {
    return slots;
  }

  const adicionais = [];
  for (
    let inicio = ultimoInicio + INTERVALO_HORARIO_MINUTOS;
    inicio <= limiteInicio;
    inicio += INTERVALO_HORARIO_MINUTOS
  ) {
    const hhmm = minutosParaHHMM(inicio);
    if (turnoBloqueado(hhmm)) {
      continue;
    }
    adicionais.push({
      inicio: hhmm,
      fim: minutosParaHHMM(inicio + duracaoMinutos),
    });
  }

  return adicionais.length > 0 ? [...slots, ...adicionais] : slots;
};

export function useHorariosDisponiveis({
  idUsuario,
  dentistaNome,
  data,
  duracao,
  idConsulta,
} = {}) {
  const { isDataBloqueada } = useBloqueios();

  const carregar = useCallback(async () => {
    if (!idUsuario || !data || !duracao) {
      return [];
    }

    const horarios = await listarHorariosDisponiveis({
      idUsuario,
      data,
      duracaoMinutos: Number(duracao),
      idConsulta,
    });

    const turnoBloqueado = (inicio) => {
      if (!dentistaNome) {
        return false;
      }
      const turno = inicio < '13:00' ? 'manha' : 'tarde';
      return isDataBloqueada(dentistaNome, data, turno);
    };

    if (dentistaNome && isDataBloqueada(dentistaNome, data, 'dia_todo')) {
      return [];
    }

    const disponiveis = horarios.filter((slot) => !turnoBloqueado(slot.inicio));

    return completarAteFimExpediente(
      disponiveis,
      Number(duracao),
      turnoBloqueado,
    );
  }, [idUsuario, dentistaNome, data, duracao, idConsulta, isDataBloqueada]);

  const { data: horarios, loading, error, reload } = useRemoteData(carregar);

  return {
    horarios: horarios ?? [],
    carregando: Boolean(idUsuario && data && duracao) && loading,
    erro: error,
    recarregar: reload,
  };
}
