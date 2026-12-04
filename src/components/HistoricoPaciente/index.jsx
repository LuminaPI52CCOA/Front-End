import { useMemo, useState } from 'react';
import { useHistoricoPaciente } from '../../hooks/useHistoricoPaciente';
import styles from './styles.module.css';

const ROTULO_STATUS = {
  concluida: 'Concluída',
  acompanhamento: 'Em acompanhamento',
};

const CORES_ACHADO = {
  'Cárie': 'carie',
  'Canal': 'canal',
  'Restauração': 'restauracao',
  'Profilaxia': 'profilaxia',
  'Periodontal': 'periodontal',
  'Extração': 'extracao',
};

function formatarData(valor) {
  if (!valor) return 'Data não informada';
  const [ano, mes, dia] = String(valor).split('-');
  if (!ano || !mes || !dia) return String(valor);
  return `${dia}/${mes}/${ano}`;
}

function normalizar(texto) {
  return String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const IconeBusca = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </svg>
);

const IconeHistorico = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
    <path d="M12 7v5l3 2" />
  </svg>
);

const IconeDente = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 5.5c-1.7-2-4.5-2.4-6-.6-1.6 1.9-1.1 4.6-.4 7 .5 1.7.7 3.3 1 4.9.2 1.1.8 2.2 1.7 2.2 1.2 0 1.3-1.6 1.6-3 .2-1 .6-1.8 1.6-1.8s1.4.8 1.6 1.8c.3 1.4.4 3 1.6 3 .9 0 1.5-1.1 1.7-2.2.3-1.6.5-3.2 1-4.9.7-2.4 1.2-5.1-.4-7-1.5-1.8-4.3-1.4-6 .6z" />
  </svg>
);

const IconeSeta = ({ aberto }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={aberto ? styles.setaAberta : ''}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);

const IconeErro = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v4M12 16h.01" />
  </svg>
);

function SkeletonHistorico() {
  return (
    <div className={styles.skeletonLista} aria-busy="true" aria-live="polite">
      <span className={styles.srOnly}>Carregando histórico de consultas</span>
      {[0, 1, 2].map((indice) => (
        <div key={indice} className={styles.skeletonCartao} aria-hidden="true">
          <div className={`${styles.skeletonLinha} ${styles.skeletonLinhaCurta}`} />
          <div className={`${styles.skeletonLinha} ${styles.skeletonLinhaMedia}`} />
          <div className={`${styles.skeletonBloco}`} />
          <div className={`${styles.skeletonLinha} ${styles.skeletonLinhaLonga}`} />
        </div>
      ))}
    </div>
  );
}

export function HistoricoPaciente({ pacienteId }) {
  const { historico, loading, error, reload } = useHistoricoPaciente(pacienteId);
  const [busca, setBusca] = useState('');
  const [dentista, setDentista] = useState('');
  const [expandidos, setExpandidos] = useState({});

  const dentistas = useMemo(() => {
    const nomes = historico.map((item) => item.dentista).filter(Boolean);
    return [...new Set(nomes)].sort();
  }, [historico]);

  const itensFiltrados = useMemo(() => {
    const termo = normalizar(busca.trim());

    return historico.filter((item) => {
      if (dentista && item.dentista !== dentista) return false;
      if (!termo) return true;

      const conteudo = [
        item.dentista,
        item.especialidade,
        item.cro,
        item.resumo,
        item.detalhes,
        ...(item.achados || []),
        ...(item.dentes || []).map((dente) => `dente ${dente}`),
      ]
        .join(' ')
        .toLowerCase();

      return normalizar(conteudo).includes(termo);
    });
  }, [historico, busca, dentista]);

  const temFiltro = Boolean(busca.trim() || dentista);
  const semDados = !loading && !error && historico.length === 0;

  const limparFiltros = () => {
    setBusca('');
    setDentista('');
  };

  const alternarDetalhes = (id) => {
    setExpandidos((atual) => ({ ...atual, [id]: !atual[id] }));
  };

  const subtitulo = loading
    ? 'Carregando registros…'
    : error
      ? 'Não foi possível carregar'
      : `${itensFiltrados.length} de ${historico.length} registros`;

  return (
    <section className={styles.shell} aria-labelledby="titulo-historico">
      <header className={styles.cabecalho}>
        <div className={styles.cabecalhoTexto}>
          <span className={styles.cabecalhoIcone}>
            <IconeHistorico />
          </span>
          <div>
            <h2 id="titulo-historico" className={styles.titulo}>
              Histórico de Consultas
            </h2>
            <p className={styles.subtitulo}>{subtitulo}</p>
          </div>
        </div>
      </header>

      {!loading && !error && historico.length > 0 && (
        <div className={styles.filtros}>
          <div className={styles.campoBusca}>
            <span className={styles.campoBuscaIcone}>
              <IconeBusca />
            </span>
            <input
              type="search"
              className={styles.input}
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
              placeholder="Buscar por dente, procedimento ou achado"
              aria-label="Buscar no histórico"
            />
          </div>

          <label className={styles.campoSelect}>
            <span className={styles.campoSelectRotulo}>Dentista</span>
            <select
              className={styles.select}
              value={dentista}
              onChange={(event) => setDentista(event.target.value)}
            >
              <option value="">Todos</option>
              {dentistas.map((nome) => (
                <option key={nome} value={nome}>
                  {nome}
                </option>
              ))}
            </select>
          </label>

          {temFiltro && (
            <button type="button" className={styles.limpar} onClick={limparFiltros}>
              Limpar filtros
            </button>
          )}
        </div>
      )}

      {loading && <SkeletonHistorico />}

      {!loading && error && (
        <div className={styles.erro} role="alert">
          <span className={styles.erroIcone}>
            <IconeErro />
          </span>
          <p className={styles.erroTitulo}>Não foi possível carregar o histórico</p>
          <p className={styles.erroTexto}>
            {error?.message || 'Verifique a conexão e tente novamente.'}
          </p>
          <button type="button" className={styles.limpar} onClick={reload}>
            Tentar novamente
          </button>
        </div>
      )}

      {semDados && (
        <div className={styles.vazio} role="status">
          <span className={styles.vazioIcone}>
            <IconeHistorico />
          </span>
          <p className={styles.vazioTitulo}>Nenhum histórico registrado</p>
          <p className={styles.vazioTexto}>
            Este paciente ainda não possui consultas passadas ou concluídas.
          </p>
        </div>
      )}

      {!loading && !error && historico.length > 0 && itensFiltrados.length === 0 && (
        <div className={styles.vazio} role="status">
          <span className={styles.vazioIcone}>
            <IconeHistorico />
          </span>
          <p className={styles.vazioTitulo}>Nenhum registro encontrado</p>
          <p className={styles.vazioTexto}>
            Ajuste a busca ou o filtro de dentista para ver outros atendimentos.
          </p>
          {temFiltro && (
            <button type="button" className={styles.limpar} onClick={limparFiltros}>
              Limpar filtros
            </button>
          )}
        </div>
      )}

      {!loading && !error && itensFiltrados.length > 0 && (
        <ol className={styles.linhaTempo}>
          {itensFiltrados.map((item) => {
            const aberto = Boolean(expandidos[item.id]);
            const painelId = `historico-detalhes-${item.id}`;
            const dentes = item.dentes || [];
            const achados = item.achados || [];

            return (
              <li key={item.id} className={styles.item}>
                <article className={styles.cartao}>
                  <header className={styles.cartaoTopo}>
                    <div className={styles.cartaoData}>
                      <span className={styles.dataHora}>
                        {formatarData(item.data)}
                        {item.hora ? ` • ${item.hora}` : ''}
                      </span>
                      <span className={styles.especialidade}>{item.especialidade}</span>
                    </div>
                    <span
                      className={`${styles.status} ${
                        item.status === 'concluida' ? styles.statusConcluida : styles.statusAcompanhamento
                      }`}
                    >
                      {ROTULO_STATUS[item.status]}
                    </span>
                  </header>

                  <div className={styles.dentistaBloco}>
                    <span className={styles.dentistaNome}>{item.dentista}</span>
                    {item.cro && <span className={styles.dentistaCro}>{item.cro}</span>}
                  </div>

                  <p className={styles.resumo}>{item.resumo}</p>

                  {dentes.length > 0 && (
                    <div className={styles.grupo}>
                      <span className={styles.grupoRotulo}>Dentes tratados</span>
                      <div className={styles.tags}>
                        {dentes.map((dente) => (
                          <span key={dente} className={styles.tagDente}>
                            <IconeDente />
                            Dente {dente}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {achados.length > 0 && (
                    <div className={styles.grupo}>
                      <span className={styles.grupoRotulo}>Achados clínicos</span>
                      <div className={styles.tags}>
                        {achados.map((achado) => (
                          <span
                            key={achado}
                            className={`${styles.tagAchado} ${
                              styles[CORES_ACHADO[achado] || 'achadoNeutro']
                            }`}
                          >
                            {achado}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    className={styles.botaoDetalhes}
                    onClick={() => alternarDetalhes(item.id)}
                    aria-expanded={aberto}
                    aria-controls={painelId}
                  >
                    {aberto ? 'Ocultar detalhes' : 'Ver detalhes'}
                    <IconeSeta aberto={aberto} />
                  </button>

                  {aberto && (
                    <div id={painelId} className={styles.detalhes}>
                      <p className={styles.detalhesTexto}>{item.detalhes}</p>
                    </div>
                  )}
                </article>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export default HistoricoPaciente;
