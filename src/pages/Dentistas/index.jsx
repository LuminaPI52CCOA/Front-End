import { useMemo } from 'react';
import DoctorList from '../../components/DoctorList';
import { DentistaPerfilMobile } from '../../components/DentistaPerfilMobile';
import { DoctorProfileOverview } from '../../components/DoctorProfileOverview';
import { useConsultas } from '../../context/ConsultasContexto';
import { useDoctor } from '../../hooks/useDoctor';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { hojeISO } from '../../utils/datas';
import { getDentistaLogado } from '../../utils/sessao';

const DENTISTA_FALLBACK = {
  nome: 'Dentista',
  cro: '',
  especialidade: 'Clínica Geral',
};

export function DentistasPage() {
  const isMobile = useMediaQuery('(max-width: 768px)');
  const dentistaSessao = getDentistaLogado();
  const perfilDentista = Boolean(dentistaSessao);
  const dentistaId = dentistaSessao?.id ?? null;

  const { dentist: dentistaApi, reload } = useDoctor(
    perfilDentista ? dentistaId : null,
  );
  const { consultas } = useConsultas();

  const dentista = useMemo(() => {
    const base = dentistaApi || dentistaSessao || DENTISTA_FALLBACK;
    const id = base.id ?? dentistaSessao?.id ?? null;
    const nome = base.nome || DENTISTA_FALLBACK.nome;

    const pertenceAoDentista = (consulta) =>
      (id && String(consulta.dentistaId) === String(id)) ||
      (nome && consulta.dentistaNome === nome);

    const consultasHoje = consultas.filter(
      (consulta) =>
        consulta.data === hojeISO() &&
        consulta.statusApi !== 'CANCELADA' &&
        pertenceAoDentista(consulta),
    ).length;

    const pacientes = new Set(
      consultas
        .filter(pertenceAoDentista)
        .map((consulta) => consulta.pacienteId ?? consulta.pacienteNome)
        .filter(Boolean),
    );

    return {
      ...base,
      id,
      nome,
      especialidade: base.especialidade || DENTISTA_FALLBACK.especialidade,
      consultasHoje,
      pacientesVinculados: pacientes.size,
    };
  }, [consultas, dentistaApi, dentistaSessao]);

  if (!perfilDentista) {
    return <DoctorList />;
  }

  if (isMobile) {
    return (
      <DentistaPerfilMobile
        dentista={dentista}
        mostrarVoltar={false}
      />
    );
  }

  return <DoctorProfileOverview dentist={dentista} onReload={reload} />;
}

export default DentistasPage;
