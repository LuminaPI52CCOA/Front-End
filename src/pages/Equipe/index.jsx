import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ban,
  CheckCircle2,
  ExternalLink,
  Mail,
  Pencil,
  Plus,
  RotateCcw,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { useUsuarios } from '../../hooks/useUsuarios';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { PERFIL_ID, userService } from '../../services/userService';
import { ofuscarCpf } from '../../utils/formatar';
import { getUsuarioLogadoId } from '../../utils/sessao';
import { Select } from '../../components/Select';
import { ListStatus } from '../../components/ListStatus';
import { Pagination } from '../../components/Pagination';
import { ModalUsuarioForm } from './ModalUsuarioForm';
import { ModalStatusUsuario } from './ModalStatusUsuario';
import styles from './styles.module.css';

const FILTROS_INICIAIS = {
  fkPerfil: '',
  ativo: '',
  ordenar: 'nome,asc',
};

const OPCOES_PERFIL = [
  { value: '', label: 'Todos os perfis' },
  { value: String(PERFIL_ID.DENTISTA), label: 'Dentista' },
  { value: String(PERFIL_ID.RECEPCIONISTA), label: 'Recepcionista' },
  { value: String(PERFIL_ID.ADMIN), label: 'Administrador' },
];

const OPCOES_STATUS = [
  { value: '', label: 'Todos os status' },
  { value: 'true', label: 'Ativos' },
  { value: 'false', label: 'Inativos' },
];

const OPCOES_ORDENACAO = [
  { value: 'nome,asc', label: 'Nome (A–Z)' },
  { value: 'nome,desc', label: 'Nome (Z–A)' },
];

const OPCOES_TAMANHO_PAGINA = [6, 8, 12, 20];

function iniciaisDoNome(nome) {
  if (!nome) return '?';
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  const primeira = partes[0]?.[0] ?? '';
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
  return `${primeira}${ultima}`.toUpperCase() || '?';
}

export function EquipePage() {
  const usuarioLogadoId = getUsuarioLogadoId();

  const [busca, setBusca] = useState('');
  const buscaDebounced = useDebouncedValue(busca, 300);
  const [filtros, setFiltros] = useState(FILTROS_INICIAIS);
  const [paginaAtual, setPaginaAtual] = useState(0);
  const [itensPorPagina, setItensPorPagina] = useState(8);

  const [modalCriarAberto, setModalCriarAberto] = useState(false);
  const [usuarioEmEdicao, setUsuarioEmEdicao] = useState(null);
  const [modalStatus, setModalStatus] = useState(null);

  const [salvandoForm, setSalvandoForm] = useState(false);
  const [erroForm, setErroForm] = useState('');
  const [erroCamposForm, setErroCamposForm] = useState(null);

  const [processandoStatus, setProcessandoStatus] = useState(false);
  const [erroStatus, setErroStatus] = useState('');

  const [reenviandoId, setReenviandoId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const { usuarios, pageInfo, loading, error, reload } = useUsuarios({
    termo: buscaDebounced,
    fkPerfil: filtros.fkPerfil,
    ativo: filtros.ativo,
    page: paginaAtual,
    size: itensPorPagina,
    sort: filtros.ordenar,
  });

  const temFiltrosAtivos = Boolean(
    busca || filtros.fkPerfil || filtros.ativo || filtros.ordenar !== 'nome,asc',
  );

  const limparFiltros = () => {
    setBusca('');
    setFiltros(FILTROS_INICIAIS);
    setPaginaAtual(0);
  };

  const abrirModalCriacao = () => {
    setErroForm('');
    setErroCamposForm(null);
    setModalCriarAberto(true);
  };

  const abrirModalEdicao = (usuario) => {
    setErroForm('');
    setErroCamposForm(null);
    setUsuarioEmEdicao(usuario);
  };

  const fecharModalForm = () => {
    setModalCriarAberto(false);
    setUsuarioEmEdicao(null);
    setErroForm('');
    setErroCamposForm(null);
  };

  const handleCadastrar = async (dados) => {
    setSalvandoForm(true);
    setErroForm('');
    setErroCamposForm(null);

    try {
      const criado = await userService.cadastrarUsuario(dados);
      fecharModalForm();
      setPaginaAtual(0);
      reload();

      if (criado?.emailEnviado === false || criado?.avisoEmail) {
        setFeedback({
          tipo: 'aviso',
          texto:
            criado.avisoEmail ||
            'Usuário cadastrado, mas não foi possível enviar o e-mail. Utilize a opção "Reenviar acesso" na lista.',
        });
      } else {
        setFeedback({
          tipo: 'sucesso',
          texto: 'Usuário cadastrado. Os dados de acesso foram enviados para o e-mail informado.',
        });
      }
    } catch (err) {
      setErroForm(err?.message || 'Não foi possível cadastrar o usuário.');
      if (err?.campos) {
        setErroCamposForm(err.campos);
      }
    } finally {
      setSalvandoForm(false);
    }
  };

  const handleSalvarEdicao = async (dados) => {
    if (!usuarioEmEdicao) return;
    setSalvandoForm(true);
    setErroForm('');
    setErroCamposForm(null);

    try {
      await userService.atualizarUsuario(usuarioEmEdicao.id, dados);
      fecharModalForm();
      reload();
      setFeedback({
        tipo: 'sucesso',
        texto: `Dados de ${dados.nome} atualizados com sucesso.`,
      });
    } catch (err) {
      setErroForm(err?.message || 'Não foi possível atualizar os dados do usuário.');
      if (err?.campos) {
        setErroCamposForm(err.campos);
      }
    } finally {
      setSalvandoForm(false);
    }
  };

  const handleConfirmarStatus = async () => {
    if (!modalStatus?.usuario) return;
    setProcessandoStatus(true);
    setErroStatus('');

    try {
      if (modalStatus.acao === 'desativar') {
        await userService.desativarUsuario(modalStatus.usuario.id);
        setFeedback({
          tipo: 'sucesso',
          texto: `O acesso de ${modalStatus.usuario.nome} foi desativado.`,
        });
      } else {
        await userService.reativarUsuario(modalStatus.usuario.id);
        setFeedback({
          tipo: 'sucesso',
          texto: `O acesso de ${modalStatus.usuario.nome} foi reativado.`,
        });
      }
      setModalStatus(null);
      reload();
    } catch (err) {
      setErroStatus(err?.message || 'Não foi possível alterar o status deste usuário.');
    } finally {
      setProcessandoStatus(false);
    }
  };

  const handleReenviarAcesso = async (usuario) => {
    if (reenviandoId) return;
    setReenviandoId(usuario.id);
    setFeedback(null);

    try {
      await userService.reenviarAcesso(usuario.id);
      setFeedback({
        tipo: 'sucesso',
        texto: `Uma nova senha provisória foi enviada para ${usuario.email}.`,
      });
      reload();
    } catch (err) {
      setFeedback({
        tipo: 'erro',
        texto: err?.message || `Não foi possível reenviar o acesso para ${usuario.email}.`,
      });
    } finally {
      setReenviandoId(null);
    }
  };

  const chipsMobile = [
    { campo: 'todos', valor: '', label: 'Todos' },
    { campo: 'fkPerfil', valor: String(PERFIL_ID.DENTISTA), label: 'Dentistas' },
    { campo: 'fkPerfil', valor: String(PERFIL_ID.RECEPCIONISTA), label: 'Recepcionistas' },
    { campo: 'ativo', valor: 'true', label: 'Ativos' },
    { campo: 'ativo', valor: 'false', label: 'Inativos' },
  ];

  const chipAtivo = (chip) => {
    if (chip.campo === 'todos') {
      return !filtros.fkPerfil && !filtros.ativo;
    }
    return filtros[chip.campo] === chip.valor;
  };

  const alternarChip = (chip) => {
    setPaginaAtual(0);
    if (chip.campo === 'todos') {
      setFiltros((prev) => ({ ...prev, fkPerfil: '', ativo: '' }));
      return;
    }
    setFiltros((prev) => ({
      ...prev,
      [chip.campo]: prev[chip.campo] === chip.valor ? '' : chip.valor,
    }));
  };

  return (
    <div className={styles.page}>
      <header className={styles.mobileTopo}>
        <h1 className={styles.mobileTitulo}>EQUIPE</h1>
      </header>

      <div className={styles.pageHeaderRow}>
        <div>
          <h1 className={styles.pageTitle}>Gestão de Usuários</h1>
          <p className={styles.pageSubtitle}>
            Cadastre dentistas e recepcionistas, acompanhe o primeiro acesso e gerencie permissões de login.
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`${styles.bannerFeedback} ${styles[`banner_${feedback.tipo}`]}`}
          role={feedback.tipo === 'erro' ? 'alert' : 'status'}
        >
          {feedback.tipo === 'sucesso' ? (
            <CheckCircle2 size={18} aria-hidden="true" />
          ) : (
            <ShieldAlert size={18} aria-hidden="true" />
          )}
          <span>{feedback.texto}</span>
          <button
            type="button"
            className={styles.fecharBanner}
            onClick={() => setFeedback(null)}
            aria-label="Fechar aviso"
          >
            ✕
          </button>
        </div>
      )}

      <section className={styles.container}>
        <header className={styles.header}>
          <div className={styles.searchWrapper}>
            <svg
              className={styles.searchIcon}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
            <input
              type="search"
              className={styles.search}
              placeholder="Buscar por nome, e-mail ou CPF..."
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setPaginaAtual(0);
              }}
              aria-label="Buscar usuário por nome, e-mail ou CPF"
            />
          </div>

          <button
            type="button"
            className={styles.novoUsuarioButton}
            onClick={abrirModalCriacao}
          >
            <Plus size={18} aria-hidden="true" />
            Novo usuário
          </button>
        </header>

        <div className={styles.chips} role="group" aria-label="Filtros rápidos">
          {chipsMobile.map((chip) => {
            const ativo = chipAtivo(chip);
            return (
              <button
                key={`${chip.campo}-${chip.valor || 'todos'}`}
                type="button"
                className={`${styles.chip}${ativo ? ` ${styles.chipAtivo}` : ''}`}
                aria-pressed={ativo}
                onClick={() => alternarChip(chip)}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        <div className={styles.filtersBar}>
          <div className={styles.filtersGrid}>
            <Select
              label="Perfil"
              options={OPCOES_PERFIL}
              value={filtros.fkPerfil}
              onChange={(e) => {
                setFiltros((prev) => ({ ...prev, fkPerfil: e.target.value }));
                setPaginaAtual(0);
              }}
              aria-label="Filtrar por perfil"
            />
            <Select
              label="Status"
              options={OPCOES_STATUS}
              value={filtros.ativo}
              onChange={(e) => {
                setFiltros((prev) => ({ ...prev, ativo: e.target.value }));
                setPaginaAtual(0);
              }}
              aria-label="Filtrar por status"
            />
            <Select
              label="Ordenar por"
              options={OPCOES_ORDENACAO}
              value={filtros.ordenar}
              onChange={(e) => {
                setFiltros((prev) => ({ ...prev, ordenar: e.target.value }));
                setPaginaAtual(0);
              }}
              aria-label="Ordenar usuários"
            />
          </div>

          {temFiltrosAtivos && (
            <button
              type="button"
              className={styles.clearButton}
              onClick={limparFiltros}
            >
              Limpar filtros
            </button>
          )}
        </div>

        <ListStatus
          loading={loading}
          error={error}
          onRetry={reload}
          forbiddenMessage="Apenas recepcionistas e administradores podem gerenciar usuários."
        />

        {!loading && !error && usuarios.length === 0 && (
          <p className={styles.empty}>Nenhum usuário encontrado para os filtros informados.</p>
        )}

        {!loading && !error && usuarios.length > 0 && (
          <>
            <div className={styles.tabelaWrapper}>
              <table className={styles.tabela}>
                <thead>
                  <tr>
                    <th scope="col">Nome</th>
                    <th scope="col">E-mail</th>
                    <th scope="col">CPF</th>
                    <th scope="col">Perfil</th>
                    <th scope="col">CRO</th>
                    <th scope="col">Status</th>
                    <th scope="col">1º Acesso</th>
                    <th scope="col" className={styles.colunaAcoes}>
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {usuarios.map((usuario) => {
                    const ehProprioUsuario =
                      usuarioLogadoId != null &&
                      String(usuario.id) === String(usuarioLogadoId);
                    const reenviandoEste = reenviandoId === usuario.id;

                    return (
                      <tr
                        key={usuario.id}
                        className={!usuario.ativo ? styles.linhaInativa : undefined}
                      >
                        <td>
                          <div className={styles.celulaUsuario}>
                            <span className={styles.avatar} aria-hidden="true">
                              {iniciaisDoNome(usuario.nome)}
                            </span>
                            <div className={styles.usuarioTextos}>
                              <span className={styles.usuarioNome}>
                                {usuario.nome}
                                {ehProprioUsuario && (
                                  <span className={styles.tagVoce}>Você</span>
                                )}
                              </span>
                              {usuario.fkPerfil === PERFIL_ID.DENTISTA && (
                                <Link
                                  to={`/dentistas/${usuario.id}`}
                                  className={styles.linkPerfilClinico}
                                >
                                  Perfil clínico <ExternalLink size={11} aria-hidden="true" />
                                </Link>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className={styles.celulaEmail}>{usuario.email || '—'}</td>
                        <td className={styles.celulaMono}>{ofuscarCpf(usuario.cpf)}</td>
                        <td>
                          <span className={styles.badgePerfil}>{usuario.perfilRotulo}</span>
                        </td>
                        <td className={styles.celulaMono}>
                          {usuario.fkPerfil === PERFIL_ID.DENTISTA
                            ? usuario.cro || '—'
                            : '—'}
                        </td>
                        <td>
                          <span
                            className={`${styles.badgeStatus} ${
                              usuario.ativo ? styles.statusAtivo : styles.statusInativo
                            }`}
                          >
                            {usuario.status}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`${styles.badgeAcesso} ${
                              usuario.primeiroAcesso
                                ? styles.acessoPendente
                                : styles.acessoConcluido
                            }`}
                          >
                            {usuario.primeiroAcesso ? 'Pendente' : 'Concluído'}
                          </span>
                        </td>
                        <td className={styles.colunaAcoes}>
                          <div className={styles.grupoAcoes}>
                            <button
                              type="button"
                              className={styles.botaoAcaoTabela}
                              onClick={() => abrirModalEdicao(usuario)}
                              title={`Editar dados de ${usuario.nome}`}
                              aria-label={`Editar dados de ${usuario.nome}`}
                            >
                              <Pencil size={15} aria-hidden="true" />
                              <span>Editar</span>
                            </button>

                            {usuario.primeiroAcesso && usuario.ativo && (
                              <button
                                type="button"
                                className={styles.botaoAcaoTabela}
                                onClick={() => handleReenviarAcesso(usuario)}
                                disabled={Boolean(reenviandoId)}
                                title={`Reenviar e-mail com senha provisória para ${usuario.nome}`}
                              >
                                <Send size={14} aria-hidden="true" />
                                <span>{reenviandoEste ? 'Enviando...' : 'Reenviar acesso'}</span>
                              </button>
                            )}

                            {usuario.ativo && !ehProprioUsuario && (
                              <button
                                type="button"
                                className={`${styles.botaoAcaoTabela} ${styles.botaoDesativar}`}
                                onClick={() => {
                                  setErroStatus('');
                                  setModalStatus({ usuario, acao: 'desativar' });
                                }}
                                title={`Desativar ${usuario.nome}`}
                              >
                                <Ban size={14} aria-hidden="true" />
                                <span>Desativar</span>
                              </button>
                            )}

                            {!usuario.ativo && (
                              <button
                                type="button"
                                className={`${styles.botaoAcaoTabela} ${styles.botaoReativar}`}
                                onClick={() => {
                                  setErroStatus('');
                                  setModalStatus({ usuario, acao: 'reativar' });
                                }}
                                title={`Reativar ${usuario.nome}`}
                              >
                                <RotateCcw size={14} aria-hidden="true" />
                                <span>Reativar</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className={styles.listaMobile}>
              {usuarios.map((usuario) => {
                const ehProprioUsuario =
                  usuarioLogadoId != null && String(usuario.id) === String(usuarioLogadoId);
                const reenviandoEste = reenviandoId === usuario.id;

                return (
                  <article key={usuario.id} className={styles.cardMobile}>
                    <div className={styles.cardMobileTopo}>
                      <span className={styles.avatar} aria-hidden="true">
                        {iniciaisDoNome(usuario.nome)}
                      </span>
                      <div className={styles.cardMobileCabecalhoInfo}>
                        <div className={styles.cardMobileLinhaNome}>
                          <h2 className={styles.cardMobileNome}>{usuario.nome}</h2>
                          {ehProprioUsuario && <span className={styles.tagVoce}>Você</span>}
                        </div>
                        <div className={styles.cardMobileBadges}>
                          <span className={styles.badgePerfil}>{usuario.perfilRotulo}</span>
                          <span
                            className={`${styles.badgeStatus} ${
                              usuario.ativo ? styles.statusAtivo : styles.statusInativo
                            }`}
                          >
                            {usuario.status}
                          </span>
                          <span
                            className={`${styles.badgeAcesso} ${
                              usuario.primeiroAcesso
                                ? styles.acessoPendente
                                : styles.acessoConcluido
                            }`}
                          >
                            1º acesso: {usuario.primeiroAcesso ? 'Pendente' : 'Concluído'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className={styles.cardMobileCorpo}>
                      <div className={styles.infoMobileLinha}>
                        <Mail size={14} aria-hidden="true" />
                        <span>{usuario.email || '—'}</span>
                      </div>
                      <div className={styles.infoMobileDupla}>
                        <span>CPF: {ofuscarCpf(usuario.cpf)}</span>
                        {usuario.fkPerfil === PERFIL_ID.DENTISTA && (
                          <span>CRO: {usuario.cro || '—'}</span>
                        )}
                      </div>
                    </div>

                    <div className={styles.cardMobileAcoes}>
                      <button
                        type="button"
                        className={styles.botaoAcaoTabela}
                        onClick={() => abrirModalEdicao(usuario)}
                      >
                        <Pencil size={14} aria-hidden="true" />
                        Editar
                      </button>

                      {usuario.primeiroAcesso && usuario.ativo && (
                        <button
                          type="button"
                          className={styles.botaoAcaoTabela}
                          onClick={() => handleReenviarAcesso(usuario)}
                          disabled={Boolean(reenviandoId)}
                        >
                          <Send size={14} aria-hidden="true" />
                          {reenviandoEste ? 'Enviando...' : 'Reenviar acesso'}
                        </button>
                      )}

                      {usuario.ativo && !ehProprioUsuario && (
                        <button
                          type="button"
                          className={`${styles.botaoAcaoTabela} ${styles.botaoDesativar}`}
                          onClick={() => {
                            setErroStatus('');
                            setModalStatus({ usuario, acao: 'desativar' });
                          }}
                        >
                          <Ban size={14} aria-hidden="true" />
                          Desativar
                        </button>
                      )}

                      {!usuario.ativo && (
                        <button
                          type="button"
                          className={`${styles.botaoAcaoTabela} ${styles.botaoReativar}`}
                          onClick={() => {
                            setErroStatus('');
                            setModalStatus({ usuario, acao: 'reativar' });
                          }}
                        >
                          <RotateCcw size={14} aria-hidden="true" />
                          Reativar
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}

        {!loading && !error && pageInfo.totalElements > 0 && (
          <footer className={styles.paginationBar} aria-label="Paginação de usuários">
            <div className={styles.paginationInfo}>
              <span>
                Mostrando{' '}
                <strong>
                  {pageInfo.offset + 1}–
                  {Math.min(pageInfo.offset + usuarios.length, pageInfo.totalElements)}
                </strong>{' '}
                de <strong>{pageInfo.totalElements}</strong> usuários
              </span>

              <label className={styles.pageSizeSelector}>
                <span>Por página:</span>
                <select
                  value={itensPorPagina}
                  onChange={(e) => {
                    setItensPorPagina(Number(e.target.value));
                    setPaginaAtual(0);
                  }}
                  aria-label="Quantidade de usuários por página"
                >
                  {OPCOES_TAMANHO_PAGINA.map((qtd) => (
                    <option key={qtd} value={qtd}>
                      {qtd}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <Pagination
              paginaAtual={paginaAtual}
              totalPages={pageInfo.totalPages}
              onChange={setPaginaAtual}
            />
          </footer>
        )}
      </section>

      {(modalCriarAberto || usuarioEmEdicao) && (
        <ModalUsuarioForm
          modo={usuarioEmEdicao ? 'editar' : 'criar'}
          usuario={usuarioEmEdicao}
          salvando={salvandoForm}
          erro={erroForm}
          erroCampos={erroCamposForm}
          onCancelar={fecharModalForm}
          onSalvar={usuarioEmEdicao ? handleSalvarEdicao : handleCadastrar}
        />
      )}

      {modalStatus && (
        <ModalStatusUsuario
          usuario={modalStatus.usuario}
          acao={modalStatus.acao}
          processando={processandoStatus}
          erro={erroStatus}
          onCancelar={() => {
            if (!processandoStatus) {
              setModalStatus(null);
              setErroStatus('');
            }
          }}
          onConfirmar={handleConfirmarStatus}
        />
      )}
    </div>
  );
}

export default EquipePage;
