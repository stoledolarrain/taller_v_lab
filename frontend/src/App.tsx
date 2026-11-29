import React, { useEffect, useState } from 'react';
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
