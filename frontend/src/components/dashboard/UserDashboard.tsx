import React, { useEffect, useState } from 'react';
import { CalendarClock, HandCoins, Users } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useGroups } from '../../hooks/useGroups';
import { GroupList } from '../grupos/GroupList';
import { PublicGroupsList } from '../grupos/PublicGroupsList';
import { GroupDetail } from '../grupos/GroupDetail';
import { GroupForm } from '../grupos/GroupForm';
import { JoinGroupForm } from '../grupos/JoinGroupForm';
import { QrJoinScreen } from '../grupos/QrJoinScreen';
import { LoadingSpinner } from '../ui/LoadingSpinner';

type DashboardView =
  | { screen: 'list' }
  | { screen: 'public' }
  | { screen: 'detail'; groupId: number }
  | { screen: 'qr-join'; qrToken: string }
  | { screen: 'create' }
  | { screen: 'join' };

const GROUP_HASH_PATTERN = /^#\/grupos\/(\d+)\/?$/;
const QR_JOIN_HASH_PATTERN = /^#\/unirse-qr\/([^/]+)\/?$/;

/** Lee la vista inicial desde la URL: `#/grupos/:id` o `#/unirse-qr/:token` */
const viewFromHash = (): DashboardView => {
  const qrMatch = QR_JOIN_HASH_PATTERN.exec(window.location.hash);
  if (qrMatch) {
    return { screen: 'qr-join', qrToken: decodeURIComponent(qrMatch[1]) };
  }
  const match = GROUP_HASH_PATTERN.exec(window.location.hash);
  return match ? { screen: 'detail', groupId: Number(match[1]) } : { screen: 'list' };
};

/**
 * UserDashboard — orquestador principal de vistas post-login.
 * Gestiona la navegación entre: listado, detalle, crear y unirse.
 * El detalle de grupo se refleja en la URL (`#/grupos/:id`), lo que permite
 * recargar la página, usar el botón "atrás" y abrir un grupo por enlace.
 * El acceso lo valida el backend: un usuario ajeno recibe 403 (PDF Sec. 10, E2E 07).
 * No hace llamadas HTTP directas: delega a hooks y componentes especializados.
 */
export const UserDashboard: React.FC = () => {
  const { user } = useAuth();
  const {
    groups,
    page,
    totalCount,
    hasNext,
    hasPrevious,
    setPage,
    isLoading,
    error,
    fetchGroups,
    clearError,
  } = useGroups();
  const [view, setView] = useState<DashboardView>(viewFromHash);

  // Sincronizar la vista -> URL
  const detailGroupId = view.screen === 'detail' ? view.groupId : null;
  const isQrJoinView = view.screen === 'qr-join';
  useEffect(() => {
    if (isQrJoinView) return;
    if (detailGroupId !== null) {
      const hash = `#/grupos/${detailGroupId}`;
      if (window.location.hash !== hash) window.location.hash = hash;
    } else if (
      GROUP_HASH_PATTERN.test(window.location.hash) ||
      QR_JOIN_HASH_PATTERN.test(window.location.hash)
    ) {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
      );
    }
  }, [detailGroupId, isQrJoinView]);

  // Sincronizar URL -> vista (botones atrás/adelante o enlace pegado)
  useEffect(() => {
    const handleHashChange = () => {
      const next = viewFromHash();
      setView((prev) => {
        if (next.screen === 'qr-join') {
          return prev.screen === 'qr-join' && prev.qrToken === next.qrToken ? prev : next;
        }
        if (next.screen === 'detail') {
          return prev.screen === 'detail' && prev.groupId === next.groupId ? prev : next;
        }
        return prev.screen === 'detail' || prev.screen === 'qr-join' ? next : prev;
      });
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      // Al cerrar sesión se desmonta el dashboard: no dejar el grupo abierto en la URL
      if (GROUP_HASH_PATTERN.test(window.location.hash)) {
        window.history.replaceState(
          null,
          '',
          window.location.pathname + window.location.search
        );
      }
    };
  }, []);

  if (!user) return null;

  if (view.screen === 'qr-join') {
    return (
      <QrJoinScreen
        qrToken={view.qrToken}
        onJoined={(groupId) => {
          window.location.hash = `#/grupos/${groupId}`;
          setView({ screen: 'detail', groupId });
          fetchGroups();
        }}
        onCancel={() => {
          window.history.replaceState(
            null,
            '',
            window.location.pathname + window.location.search
          );
          setView({ screen: 'list' });
        }}
      />
    );
  }

  if (view.screen === 'detail') {
    return (
      <GroupDetail
        groupId={view.groupId}
        onBack={() => {
          setView({ screen: 'list' });
          fetchGroups();
        }}
        onLeft={() => {
          setView({ screen: 'list' });
          fetchGroups();
        }}
      />
    );
  }

  if (view.screen === 'create') {
    return (
      <div className="dashboard-container" data-testid="create-group-screen">
        <div className="dashboard-header">
          <h2>Crear grupo de pasanaku</h2>
          <p>
            Configura los datos de tu nuevo pasanaku. Podrás editarlos mientras esté en
            borrador.
          </p>
        </div>
        <div className="dashboard-card">
          <GroupForm
            onSuccess={() => {
              setView({ screen: 'list' });
              fetchGroups();
            }}
            onCancel={() => setView({ screen: 'list' })}
          />
        </div>
      </div>
    );
  }

  if (view.screen === 'join') {
    return (
      <div className="dashboard-container" data-testid="join-group-screen">
        <div className="dashboard-card">
          <JoinGroupForm
            onSuccess={() => {
              setView({ screen: 'list' });
              fetchGroups();
            }}
            onCancel={() => setView({ screen: 'list' })}
          />
        </div>
      </div>
    );
  }

  if (view.screen === 'public') {
    return (
      <div className="dashboard-container">
        <PublicGroupsList
          onBack={() => {
            setView({ screen: 'list' });
            fetchGroups();
          }}
          onSelectGroup={(id) => setView({ screen: 'detail', groupId: id })}
          onJoinedDirect={() => fetchGroups()}
        />
      </div>
    );
  }

  // ─── Vista principal: listado ─────────────────────────────────────────────
  // Los conteos por estado solo son exactos si todos los grupos caben en una página
  const isSinglePage = !hasNext && !hasPrevious;
  const countByStatus = (status: string) =>
    groups.filter((g) => g.status === status).length;

  return (
    <div className="dashboard-container" data-testid="dashboard-list-screen">
      <header className="wallet-hero">
        <div className="wallet-card">
          <span className="wallet-card__label">Tu billetera de pasanakus</span>
          <h2 className="wallet-card__greeting">
            ¡Hola, {user.first_name || user.username}!
          </h2>
          <span className="wallet-card__label">
            Gestiona tus grupos de ahorro rotativo.
          </span>
          <div className="wallet-card__foot">
            <span className="wallet-card__stat">
              Grupos
              <strong data-testid="wallet-total-groups">{totalCount}</strong>
            </span>
            {isSinglePage && (
              <>
                <span className="wallet-card__stat">
                  En curso
                  <strong>{countByStatus('INICIADO')}</strong>
                </span>
                <span className="wallet-card__stat">
                  En borrador
                  <strong>{countByStatus('BORRADOR')}</strong>
                </span>
              </>
            )}
          </div>
        </div>
        <aside className="wallet-side" aria-label="Cómo funciona">
          <h3>Cómo funciona</h3>
          <ol className="wallet-side__steps">
            <li>
              <span className="wallet-side__icon">
                <Users size={16} aria-hidden="true" />
              </span>
              Crea un grupo o únete con un código o QR.
            </li>
            <li>
              <span className="wallet-side__icon">
                <CalendarClock size={16} aria-hidden="true" />
              </span>
              Sortea los turnos e inicia el pasanaku.
            </li>
            <li>
              <span className="wallet-side__icon">
                <HandCoins size={16} aria-hidden="true" />
              </span>
              Aporta cada ronda; el pozo va al beneficiario.
            </li>
          </ol>
        </aside>
      </header>

      {isLoading && groups.length === 0 ? (
        <LoadingSpinner message="Cargando tus grupos..." />
      ) : (
        <GroupList
          groups={groups}
          page={page}
          totalCount={totalCount}
          hasNext={hasNext}
          hasPrevious={hasPrevious}
          onPageChange={setPage}
          isLoading={isLoading}
          error={error}
          onSelectGroup={(id) => setView({ screen: 'detail', groupId: id })}
          onCreateGroup={() => setView({ screen: 'create' })}
          onJoinGroup={() => setView({ screen: 'join' })}
          onExplorePublic={() => setView({ screen: 'public' })}
          onDismissError={clearError}
        />
      )}
    </div>
  );
};
