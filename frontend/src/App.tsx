import React, { useEffect, useState } from 'react';
import { QrCode, ShieldCheck, Users } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './hooks/useAuth';
import { Navbar } from './components/layout/Navbar';
import { LoginForm } from './components/auth/LoginForm';
import { RegisterForm } from './components/auth/RegisterForm';
import { UserDashboard } from './components/dashboard/UserDashboard';
import { QrPaymentConfirmScreen } from './components/aportes/QrPaymentConfirmScreen';
import './App.css';
import './components/grupos/groups.css';
import './components/turnos/turns.css';
import './components/rondas/rondas.css';
import './components/aportes/aportes.css';
import './components/recordatorios/reminders.css';

const QR_PAY_HASH_PATTERN = /^#\/pagar-qr\/([^/]+)\/?$/;

const getQrReferenceFromHash = (): string | null => {
  const match = QR_PAY_HASH_PATTERN.exec(window.location.hash);
  return match ? decodeURIComponent(match[1]) : null;
};

/** Panel ilustrativo de la pantalla de acceso (solo presentación, datos de ejemplo). */
const AuthShowcase: React.FC = () => (
  <section className="auth-showcase" aria-label="Qué es Pasanaku Digital">
    <h1>Tu pasanaku, claro y en orden.</h1>
    <p>
      Organiza el ahorro rotativo con tu familia o amigos: cuotas, turnos y pagos con QR
      en un solo lugar.
    </p>
    <div className="wallet-card auth-showcase__card" aria-hidden="true">
      <span className="wallet-card__label">Fondo de la ronda 3 de 10</span>
      <p className="wallet-card__greeting">Bs 3.500</p>
      <span className="wallet-card__label">de Bs 5.000 · 7 de 10 aportes</span>
      <div className="wallet-card__foot">
        <span className="wallet-card__stat">
          Tu turno
          <strong>Ronda 6</strong>
        </span>
        <span className="wallet-card__stat">
          Aportaste
          <strong>Bs 1.500</strong>
        </span>
      </div>
    </div>
    <ul className="auth-showcase__points">
      <li>
        <Users size={18} aria-hidden="true" /> Turnos únicos sorteados para cada
        integrante
      </li>
      <li>
        <QrCode size={18} aria-hidden="true" /> Pagos y uniones con código QR
      </li>
      <li>
        <ShieldCheck size={18} aria-hidden="true" /> Cada aporte queda registrado y
        validado
      </li>
    </ul>
  </section>
);

const MainContent: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const [authView, setAuthView] = useState<'login' | 'register'>('login');
  const [qrReference, setQrReference] = useState<string | null>(getQrReferenceFromHash);

  useEffect(() => {
    const handleHashChange = () => {
      setQrReference(getQrReferenceFromHash());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  if (qrReference) {
    return <QrPaymentConfirmScreen qrReference={qrReference} />;
  }

  if (isLoading) {
    return (
      <div className="loading-state">
        <div className="spinner"></div>
        <p>Cargando información de sesión...</p>
      </div>
    );
  }

  if (isAuthenticated) {
    return <UserDashboard />;
  }

  return (
    <div className="auth-wrapper">
      <AuthShowcase />
      {authView === 'login' ? (
        <LoginForm onSwitchToRegister={() => setAuthView('register')} />
      ) : (
        <RegisterForm onSwitchToLogin={() => setAuthView('login')} />
      )}
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <div className="app-root">
        <Navbar />
        <main className="main-viewport">
          <MainContent />
        </main>
      </div>
    </AuthProvider>
  );
}
