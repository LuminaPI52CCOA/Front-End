import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Suspense } from 'react';
import Layout from './components/Layout';
import RouteFallback from './components/RouteFallback';
import ChunkErrorBoundary from './components/ChunkErrorBoundary';
import {
  RequireAuth,
  RequireFirstAccess,
  RequireManageUsers,
} from './components/RouteGuards';
import {
  LoginPage,
  RedefinirSenhaPage,
  ConfirmarConsultaPage,
  AgendaPage,
  NovoAgendamentoPage,
  PatientList,
  PatientRegistrationPage,
  PatientProfileOverview,
  DentistasPage,
  DoctorProfileOverview,
  EquipePage,
  LuminaDashboard,
} from './routes/paginasLazy';

import './App.css';

function App() {
  return (
    <BrowserRouter>
      <ChunkErrorBoundary>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/login/*" element={<Navigate to="/login" replace />} />
            <Route
              path="/redefinir-senha"
              element={
                <RequireFirstAccess>
                  <RedefinirSenhaPage />
                </RequireFirstAccess>
              }
            />
            <Route path="/confirmar-consulta" element={<ConfirmarConsultaPage />} />

            <Route element={<RequireAuth />}>
              <Route element={<Layout />}>
                <Route path="/agenda" element={<AgendaPage />} />
                <Route path="/novo-agendamento" element={<NovoAgendamentoPage />} />
                <Route path="/pacientes" element={<PatientList />} />
                <Route path="/pacientes/novo" element={<PatientRegistrationPage />} />
                <Route path="/pacientes/:id" element={<PatientProfileOverview />} />
                <Route path="/dentistas" element={<DentistasPage />} />
                <Route path="/dentistas/:id" element={<DoctorProfileOverview />} />
                <Route
                  path="/equipe"
                  element={
                    <RequireManageUsers>
                      <EquipePage />
                    </RequireManageUsers>
                  }
                />
                <Route path="/dashboard" element={<LuminaDashboard />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </Suspense>
      </ChunkErrorBoundary>
    </BrowserRouter>
  );
}

export default App;
