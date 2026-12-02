import React from 'react';
import { LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { NotificationsBell } from './NotificationsBell';
import { formatearReputacion } from '../../types/groups';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const rep = user?.reputation ?? 'MEDIA';
  const displayName = user?.first_name
    ? `${user.first_name} ${user.last_name}`
    : (user?.username ?? '');
  const initials =
    (user?.first_name?.[0] ?? user?.username?.[0] ?? '?').toUpperCase() +
    (user?.last_name?.[0] ?? '').toUpperCase();

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <span className="brand-logo" aria-hidden="true">
          P
        </span>
        <span className="brand-title">Pasanaku Digital</span>
      </div>

      <div className="navbar-user">
        {isAuthenticated && user ? (
          <div className="user-info-badge">
            <NotificationsBell />
            <span
              className={`reputation-badge reputation-badge--${rep.toLowerCase()}`}
              data-testid="navbar-reputation-badge"
              aria-label={`Reputación: ${formatearReputacion(rep)}`}
            >
              Reputación: {formatearReputacion(rep)}
            </span>
            <div className="user-chip">
              <span className="user-avatar" aria-hidden="true">
                {initials}
              </span>
              <span className="user-chip__text">
                <span className="user-name">{displayName}</span>
                <span className="user-tag">@{user.username}</span>
              </span>
            </div>
            <button className="logout-btn" onClick={logout} aria-label="Cerrar Sesión">
              <LogOut size={16} aria-hidden="true" />
              <span className="logout-btn__text">Salir</span>
            </button>
          </div>
        ) : (
          <span className="guest-badge">
            <ShieldCheck size={14} aria-hidden="true" style={{ verticalAlign: '-2px' }} />{' '}
            Acceso seguro
          </span>
        )}
      </div>
    </nav>
  );
};
