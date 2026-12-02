import { useEffect, useRef, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { dentistaEdicaoSchema } from '../../schemas/dentistaEdicaoSchema';
import { FormInput } from '../PatientRegistration/FormInput/FormInput';
import { Button } from '../Button';
import styles from './styles.module.css';

const IconeFechar = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 6L6 18M6 6l12 12" />
  </svg>
);

const valoresIniciaisDe = (dentista) => ({
  nomeCompleto: dentista?.nome ?? '',
  email: dentista?.email ?? '',
  cro: dentista?.cro ?? '',
});

export function ModalEditarDentista({ dentist, onCancelar, onSalvar }) {
  const [erroSalvar, setErroSalvar] = useState('');
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(dentistaEdicaoSchema),
    defaultValues: valoresIniciaisDe(dentist),
    mode: 'onTouched',
  });

  const fecharRef = useRef(null);

  useEffect(() => {
    fecharRef.current?.focus();

    const aoTeclar = (evento) => {
      if (evento.key === 'Escape' && !isSubmitting) onCancelar();
    };

    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
  }, [onCancelar, isSubmitting]);

  const enviar = async (dados) => {
    setErroSalvar('');
    try {
      await onSalvar({
        id: dentist.id,
        nome: dados.nomeCompleto.trim(),
        email: dados.email.trim(),
        cro: dados.cro.trim(),
      });
    } catch (err) {
      setErroSalvar(err?.message || 'Não foi possível salvar os dados do dentista.');
    }
  };

  return (
    <div
      className={styles.overlay}
      role="presentation"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget && !isSubmitting) onCancelar();
      }}
    >
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-editar-dentista"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className={styles.topo}>
          <h2 id="titulo-editar-dentista" className={styles.titulo}>
            Editar Perfil do Dentista
          </h2>
          <button
            ref={fecharRef}
            type="button"
            className={styles.botaoFechar}
            onClick={onCancelar}
            disabled={isSubmitting}
            aria-label="Fechar edição de perfil"
          >
            <IconeFechar />
          </button>
        </header>

        <form onSubmit={handleSubmit(enviar)} noValidate>
          {erroSalvar && (
            <p role="alert" style={{ color: 'var(--cor-erro)', fontSize: '13px', marginBottom: '12px' }}>
              {erroSalvar}
            </p>
          )}

          <div className={styles.bloco}>
            <h3 className={styles.blocoTitulo}>Dados cadastrais</h3>
            <div className={styles.grade}>
              <Controller
                name="nomeCompleto"
                control={control}
                render={({ field }) => (
                  <FormInput
                    {...field}
                    label="Nome completo"
                    placeholder="Nome do dentista"
                    disabled={isSubmitting}
                    error={errors.nomeCompleto?.message}
                  />
                )}
              />

              <Controller
                name="email"
                control={control}
                render={({ field }) => (
                  <FormInput
                    {...field}
                    type="email"
                    label="E-mail profissional"
                    placeholder="email@exemplo.com"
                    disabled={isSubmitting}
                    error={errors.email?.message}
                  />
                )}
              />

              <Controller
                name="cro"
                control={control}
                render={({ field }) => (
                  <FormInput
                    {...field}
                    label="CRO"
                    placeholder="SP-CD-12345"
                    disabled={isSubmitting}
                    error={errors.cro?.message}
                  />
                )}
              />
            </div>
          </div>

          <div className={styles.acoes}>
            <Button
              variant="outline"
              type="button"
              onClick={onCancelar}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button variant="primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Salvando...' : 'Salvar alterações'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ModalEditarDentista;
