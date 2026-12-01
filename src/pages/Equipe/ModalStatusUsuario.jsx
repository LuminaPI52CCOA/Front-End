import { useEffect, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '../../components/Button';
import { PERFIL_ID, userService } from '../../services/userService';
import styles from './styles.module.css';

export function ModalStatusUsuario({
  usuario,
  acao,
  processando = false,
  erro = '',
  onCancelar,
  onConfirmar,
}) {
  const cancelarRef = useRef(null);
  const confirmarRef = useRef(null);
  const ehDesativacao = acao === 'desativar';
  const ehDentista = usuario?.fkPerfil === PERFIL_ID.DENTISTA;

  const [estadoConsultas, setEstadoConsultas] = useState({
    verificadoParaId: null,
    quantidade: null,
  });

  useEffect(() => {
    if (!ehDesativacao || !ehDentista || !usuario?.id) return undefined;

    let ativo = true;
    userService.contarConsultasFuturasDentista(usuario.id).then((qtd) => {
      if (ativo) {
        setEstadoConsultas({
          verificadoParaId: usuario.id,
          quantidade: qtd,
        });
      }
    });

    return () => {
      ativo = false;
    };
  }, [ehDesativacao, ehDentista, usuario?.id]);

  useEffect(() => {
    cancelarRef.current?.focus();

    const aoTeclar = (evento) => {
      if (evento.key === 'Escape' && !processando) {
        onCancelar();
        return;
      }
      if (evento.key !== 'Tab') return;
      evento.preventDefault();
      if (document.activeElement === confirmarRef.current) {
        cancelarRef.current?.focus();
      } else {
        confirmarRef.current?.focus();
      }
    };

    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
  }, [onCancelar, processando]);

  const verificandoConsultas =
    ehDesativacao && ehDentista && estadoConsultas.verificadoParaId !== usuario?.id;
  const consultasAfetadas =
    estadoConsultas.verificadoParaId === usuario?.id ? estadoConsultas.quantidade : null;

  return (
    <div
      className={styles.modalOverlay}
      role="presentation"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget && !processando) onCancelar();
      }}
    >
      <div
        className={styles.modalConfirmacao}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="titulo-status-usuario"
        aria-describedby="descricao-status-usuario"
      >
        <h2 id="titulo-status-usuario" className={styles.modalTitulo}>
          {ehDesativacao ? 'Desativar usuário?' : 'Reativar usuário?'}
        </h2>

        <p id="descricao-status-usuario" className={styles.modalTexto}>
          {ehDesativacao ? (
            <>
              O acesso de <strong>{usuario.nome}</strong> será bloqueado imediatamente e os registros históricos serão preservados.
            </>
          ) : (
            <>
              O perfil de <strong>{usuario.nome}</strong> voltará ao status <strong>Ativo</strong> e poderá acessar o sistema novamente.
            </>
          )}
        </p>

        {verificandoConsultas && (
          <p className={styles.infoVerificando} role="status">
            Verificando agendamentos futuros deste dentista...
          </p>
        )}

        {ehDesativacao && ehDentista && !verificandoConsultas && consultasAfetadas > 0 && (
          <div className={styles.alertaConsultasFuturas} role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>
              Atenção: este dentista possui{' '}
              <strong>
                {consultasAfetadas}{' '}
                {consultasAfetadas === 1 ? 'consulta futura ativa' : 'consultas futuras ativas'}
              </strong>{' '}
              na agenda. Lembre-se de remanejá-las ou avisar os pacientes.
            </span>
          </div>
        )}

        {erro && (
          <div className={styles.erroModal} role="alert">
            {erro}
          </div>
        )}

        <div className={styles.acoesModal}>
          <Button
            variant="outline"
            type="button"
            ref={cancelarRef}
            onClick={onCancelar}
            disabled={processando}
          >
            Cancelar
          </Button>
          <Button
            variant={ehDesativacao ? 'danger' : 'primary'}
            type="button"
            ref={confirmarRef}
            onClick={onConfirmar}
            disabled={processando}
          >
            {processando
              ? ehDesativacao
                ? 'Desativando...'
                : 'Reativando...'
              : ehDesativacao
                ? 'Confirmar desativação'
                : 'Confirmar reativação'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ModalStatusUsuario;
