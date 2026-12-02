import { useEffect, useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, X } from 'lucide-react';
import {
  editarUsuarioSchema,
  novoUsuarioSchema,
  OPCOES_PERFIL_CADASTRO,
} from '../../schemas/usuarioSchema';
import { PERFIL_ID } from '../../services/userService';
import { ofuscarCpf } from '../../utils/formatar';
import { FormInput } from '../../components/PatientRegistration/FormInput/FormInput';
import { Select } from '../../components/Select';
import { Button } from '../../components/Button';
import styles from './styles.module.css';

export function ModalUsuarioForm({
  modo = 'criar',
  usuario = null,
  salvando = false,
  erro = '',
  erroCampos = null,
  onCancelar,
  onSalvar,
}) {
  const ehEdicao = modo === 'editar' && Boolean(usuario);
  const schema = ehEdicao ? editarUsuarioSchema : novoUsuarioSchema;

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: ehEdicao
      ? {
          fkPerfil: String(usuario.fkPerfil),
          nome: usuario.nome ?? '',
          email: usuario.email ?? '',
          cro: usuario.cro ?? '',
        }
      : {
          fkPerfil: String(PERFIL_ID.RECEPCIONISTA),
          nome: '',
          cpf: '',
          email: '',
          cro: '',
        },
  });

  const fecharRef = useRef(null);
  const perfilSelecionado = useWatch({ control, name: 'fkPerfil' });
  const ehDentista = Number(perfilSelecionado) === PERFIL_ID.DENTISTA;

  useEffect(() => {
    fecharRef.current?.focus();

    const aoTeclar = (evento) => {
      if (evento.key === 'Escape' && !salvando) onCancelar();
    };

    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
  }, [onCancelar, salvando]);

  const enviar = async (dados) => {
    const fkNumerico = Number(dados.fkPerfil);
    const payload = {
      fkPerfil: fkNumerico,
      nome: dados.nome.trim(),
      email: dados.email.trim(),
      cro: fkNumerico === PERFIL_ID.DENTISTA ? dados.cro?.trim() ?? '' : undefined,
    };

    if (!ehEdicao) {
      payload.cpf = dados.cpf.replace(/\D/g, '');
    }

    await onSalvar(payload);
  };

  return (
    <div
      className={styles.modalOverlay}
      role="presentation"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget && !salvando) onCancelar();
      }}
    >
      <div
        className={styles.modalDialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-usuario"
      >
        <header className={styles.modalTopo}>
          <h2 id="titulo-modal-usuario" className={styles.modalTitulo}>
            {ehEdicao ? 'Editar Usuário' : 'Novo Usuário'}
          </h2>
          <button
            ref={fecharRef}
            type="button"
            className={styles.botaoFecharModal}
            onClick={onCancelar}
            disabled={salvando || isSubmitting}
            aria-label="Fechar janela"
          >
            <X size={20} />
          </button>
        </header>

        {!ehEdicao && (
          <div className={styles.avisoSenhaProvisoria}>
            <Mail size={16} aria-hidden="true" />
            <span>
              Nenhuma senha é informada aqui. O sistema enviará uma senha provisória segura por e-mail e exigirá a troca no primeiro login.
            </span>
          </div>
        )}

        {erro && (
          <div className={styles.erroModal} role="alert">
            {erro}
          </div>
        )}

        <form onSubmit={handleSubmit(enviar)} noValidate>
          <div className={styles.gradeModal}>
            {!ehEdicao ? (
              <div className={styles.campoFull}>
                <Select
                  id="perfil-usuario"
                  label="Perfil de acesso"
                  options={OPCOES_PERFIL_CADASTRO}
                  disabled={salvando || isSubmitting}
                  {...register('fkPerfil')}
                />
              </div>
            ) : (
              <div className={styles.resumoSomenteLeitura}>
                <div>
                  <span className={styles.rotuloResumo}>Perfil</span>
                  <strong>{usuario.perfilRotulo}</strong>
                </div>
                <div>
                  <span className={styles.rotuloResumo}>CPF</span>
                  <strong>{ofuscarCpf(usuario.cpf)}</strong>
                </div>
              </div>
            )}

            <div className={styles.campoFull}>
              <Controller
                name="nome"
                control={control}
                render={({ field }) => (
                  <FormInput
                    {...field}
                    label="Nome completo"
                    placeholder="Ex.: Dra. Ana Beatriz Costa"
                    disabled={salvando || isSubmitting}
                    error={errors.nome?.message || erroCampos?.nome}
                  />
                )}
              />
            </div>

            {!ehEdicao && (
              <Controller
                name="cpf"
                control={control}
                render={({ field }) => (
                  <FormInput
                    {...field}
                    label="CPF"
                    placeholder="000.000.000-00"
                    mask="000.000.000-00"
                    disabled={salvando || isSubmitting}
                    error={errors.cpf?.message || erroCampos?.cpf}
                  />
                )}
              />
            )}

            <div className={ehEdicao ? styles.campoFull : undefined}>
              <Controller
                name="email"
                control={control}
                render={({ field }) => (
                  <FormInput
                    {...field}
                    type="email"
                    label="E-mail"
                    placeholder="nome@lumina.com"
                    disabled={salvando || isSubmitting}
                    error={errors.email?.message || erroCampos?.email}
                  />
                )}
              />
            </div>

            {ehDentista && (
              <div className={styles.campoFull}>
                <Controller
                  name="cro"
                  control={control}
                  render={({ field }) => (
                    <FormInput
                      {...field}
                      label="CRO"
                      placeholder="Ex.: SP-CD-12345"
                      disabled={salvando || isSubmitting}
                      error={errors.cro?.message || erroCampos?.cro}
                    />
                  )}
                />
              </div>
            )}
          </div>

          <div className={styles.acoesModal}>
            <Button
              variant="outline"
              type="button"
              onClick={onCancelar}
              disabled={salvando || isSubmitting}
            >
              Cancelar
            </Button>
            <Button
              variant="primary"
              type="submit"
              disabled={salvando || isSubmitting}
            >
              {salvando || isSubmitting
                ? 'Salvando...'
                : ehEdicao
                  ? 'Salvar alterações'
                  : 'Salvar'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ModalUsuarioForm;
