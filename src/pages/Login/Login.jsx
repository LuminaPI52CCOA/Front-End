import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { SuccessOverlay } from '../../components/SuccessOverlay';
import { authService } from '../../services/authService';
import { isPrimeiroAcesso } from '../../utils/sessao';
import { prefetchRotasAutenticadas } from '../../routes/paginasLazy';
import styles from './Login.module.css';
import logo from '../../assets/logo.png';

function Login() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [mostrarAjudaSenha, setMostrarAjudaSenha] = useState(false);

  const navigate = useNavigate();

  if (!isSuccess && !loading && authService.isAuthenticated()) {
    return (
      <Navigate
        to={isPrimeiroAcesso() ? '/redefinir-senha' : '/dashboard'}
        replace
      />
    );
  }

  async function fazerLogin(e) {
    if (e && e.preventDefault) e.preventDefault();

    if (!email.trim() || !senha) {
      setErro('Por favor, preencha todos os campos.');
      return;
    }

    setLoading(true);
    setErro('');

    try {
      const sessao = await authService.login(email, senha);
      const exigeTrocaSenha = Boolean(sessao?.primeiroAcesso || isPrimeiroAcesso());

      if (exigeTrocaSenha) {
        navigate('/redefinir-senha', { replace: true });
        return;
      }

      setIsSuccess(true);
      prefetchRotasAutenticadas();

      setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 1500);
    } catch (error) {
      setErro(error.message || 'Erro ao fazer login. Verifique suas credenciais.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.container}>
      {isSuccess && (
        <SuccessOverlay
          title="Login bem-sucedido!"
          subtitle="Aguarde, estamos preparando tudo..."
        />
      )}

      <div className={styles.card}>
        <img
          src={logo}
          alt="Logo Lumina"
          className={styles.logo}
          decoding="async"
        />

        <h1 className={styles.title}>Login</h1>

        <p className={styles.subtitulo}>Portal Clínico Lumina</p>

        {erro && (
          <div className={styles.erroMensagem} role="alert">
            {erro}
          </div>
        )}

        <form onSubmit={fazerLogin} noValidate>
          <Input
            id="email"
            label="Email:"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="lumina@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
          />

          <Input
            id="senha"
            label="Senha:"
            name="senha"
            type="password"
            autoComplete="current-password"
            placeholder="********"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            disabled={loading}
          />

          <Button
            className={styles.button}
            full
            type="submit"
            disabled={loading}
          >
            {loading ? 'Entrando...' : 'Acessar'}
          </Button>
        </form>

        <div className={styles.footerLinks}>
          <button
            type="button"
            className={styles.esqueceu}
            aria-expanded={mostrarAjudaSenha}
            onClick={() => setMostrarAjudaSenha((atual) => !atual)}
          >
            Esqueceu a sua senha?
          </button>

          {mostrarAjudaSenha && (
            <div className={styles.orientacaoAcesso} role="status">
              Solicite um novo acesso ou o reenvio de senha provisória diretamente à recepção da clínica.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Login;
