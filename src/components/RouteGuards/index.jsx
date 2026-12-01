import { Navigate, Outlet } from 'react-router-dom';
import { authService } from '../../services/authService';
import { isPrimeiroAcesso, podeGerenciarUsuarios } from '../../utils/sessao';
import { ConsultasProvider } from '../../context/ConsultasContexto';
import { BloqueiosProvider } from '../../context/BloqueiosContexto';

export function RequireAuth() {
  if (!authService.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  if (isPrimeiroAcesso()) {
    return <Navigate to="/redefinir-senha" replace />;
  }

  return (
    <ConsultasProvider>
      <BloqueiosProvider>
        <Outlet />
      </BloqueiosProvider>
    </ConsultasProvider>
  );
}

export function RequireFirstAccess({ children }) {
  if (!authService.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  if (!isPrimeiroAcesso()) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export function RequireManageUsers({ children }) {
  if (!podeGerenciarUsuarios()) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
