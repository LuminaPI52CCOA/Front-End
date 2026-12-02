import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { Check, Circle, LogOut, ShieldCheck } from 'lucide-react';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { SuccessOverlay } from '../../components/SuccessOverlay';
import { authService } from '../../services/authService';
import { userService } from '../../services/userService';
import { atualizarSessaoUsuario, getUsuarioSessao } from '../../utils/sessao';
import { prefetchRotasAutenticadas } from '../../routes/paginasLazy';
import {
  avaliarRegrasSenha,
  redefinirSenhaSchema,
} from '../../schemas/redefinirSenhaSchema';
import logo from '../../assets/logo.png';
import styles from './styles.module.css';

export function RedefinirSenhaPage() {
  const navigate = useNavigate();
  const sessao = getUsuarioSessao();
  const [erroApi, setErroApi] = useState('');
  const [concluido, setConcluido] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(redefinirSenhaSchema),
    mode: 'onChange',
    defaultValues: {
      senhaAtual: '',
      novaSenha: '',
      confirmacaoSenha: '',
    },
  });

  const valores = useWatch({ control });
  const avaliacao = avaliarRegrasSenha(
    valores.novaSenha,
    valores.senhaAtual,
    valores.confirmacaoSenha,
  );

  const onSubmit = async (dados) => {
    setErroApi('');
    try {
      await userService.redefinirSenhaPrimeiroAcesso({
        senhaAtual: dados.senhaAtual,
        novaSenha: dados.novaSenha,
        confirmacaoSenha: dados.confirmacaoSenha,
      });

      atualizarSessaoUsuario({ primeiroAcesso: false });
      setConcluido(true);
      prefetchRotasAutenticadas();

      setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 1500);
    } catch (error) {
      if (error?.campos && typeof error.campos === 'object') {
        Object.entries(error.campos).forEach(([campo, mensagem]) => {
          if (['senhaAtual', 'novaSenha', 'confirmacaoSenha'].includes(campo)) {
            setError(campo, { type: 'server', message: String(mensagem) });
          }
        });
      }
      setErroApi(
        error?.message || 'Não foi possível atualizar sua senha. Verifique os dados informados.',
      );
    }
  };

  const handleSair = async () => {
    await authService.logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className={styles.container}>
      {concluido && (
        <SuccessOverlay
          title="Senha atualizada!"
          subtitle="Seu acesso foi liberado. Redirecionando para o painel..."
        />
      )}

      <div className={styles.card}>
        <img
          src={logo}
          alt="Logo Lumina"
          className={styles.logo}
          decoding="async"
        />

        <div className={styles.badgeSeguranca}>
          <ShieldCheck size={15} aria-hidden="true" />
          <span>Primeiro acesso obrigatório</span>
        </div>

        <h1 className={styles.titulo}>Defina sua nova senha</h1>
        <p className={styles.subtitulo}>
          {sessao?.nome ? `Olá, ${sessao.nome}. ` : ''}
          Por segurança, substitua a senha provisória recebida por e-mail antes de acessar o sistema.
        </p>

        {erroApi && (
          <div className={styles.erroBanner} role="alert">
            {erroApi}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <Input
            id="senhaAtual"
            label="Senha provisória (atual):"
            type="password"
            autoComplete="current-password"
            placeholder="Digite a senha recebida por e-mail"
            disabled={isSubmitting || concluido}
            error={errors.senhaAtual?.message}
            {...register('senhaAtual')}
          />

          <Input
            id="novaSenha"
            label="Nova senha:"
            type="password"
            autoComplete="new-password"
            placeholder="Crie uma senha forte"
            disabled={isSubmitting || concluido}
            error={errors.novaSenha?.message}
            {...register('novaSenha')}
          />

          <div className={styles.blocoForca} aria-live="polite">
            <div className={styles.forcaCabecalho}>
              <span>Força da senha</span>
              <strong className={styles[`textoForca_${avaliacao.nivel}`]}>
                {avaliacao.rotuloForca}
              </strong>
            </div>
            <div className={styles.barraTrilha} aria-hidden="true">
              <div
                className={`${styles.barraPreenchimento} ${styles[`barra_${avaliacao.nivel}`]}`}
                style={{ width: `${avaliacao.percentual}%` }}
              />
            </div>
          </div>

          <Input
            id="confirmacaoSenha"
            label="Confirmar nova senha:"
            type="password"
            autoComplete="new-password"
            placeholder="Repita a nova senha"
            disabled={isSubmitting || concluido}
            error={errors.confirmacaoSenha?.message}
            {...register('confirmacaoSenha')}
          />

          <ul className={styles.listaRegras} aria-label="Requisitos da nova senha">
            {avaliacao.regras.map((regra) => (
              <li
                key={regra.id}
                className={`${styles.itemRegra} ${
                  regra.cumprida ? styles.regraCumprida : ''
                }`}
              >
                {regra.cumprida ? (
                  <Check size={14} className={styles.iconeOk} aria-hidden="true" />
                ) : (
                  <Circle size={13} className={styles.iconePendente} aria-hidden="true" />
                )}
                <span>{regra.rotulo}</span>
              </li>
            ))}
          </ul>

          <Button
            full
            type="submit"
            disabled={isSubmitting || concluido}
            className={styles.botaoSalvar}
          >
            {isSubmitting ? 'Atualizando senha...' : 'Salvar nova senha e continuar'}
          </Button>
        </form>

        <button
          type="button"
          className={styles.botaoSair}
          onClick={handleSair}
          disabled={isSubmitting}
        >
          <LogOut size={15} aria-hidden="true" />
          <span>Sair desta conta</span>
        </button>
      </div>
    </div>
  );
}

export default RedefinirSenhaPage;
