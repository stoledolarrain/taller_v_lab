import React, { useEffect, useRef, useState } from 'react';
import { groupsService } from '../../services/groupsService';
import { ApiError } from '../../services/apiClient';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { ErrorMessage } from '../ui/ErrorMessage';

interface QrJoinScreenProps {
  qrToken: string;
  onJoined: (groupId: number) => void;
  onCancel: () => void;
}

export const QrJoinScreen: React.FC<QrJoinScreenProps> = ({
  qrToken,
  onJoined,
  onCancel,
}) => {
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const attemptedRef = useRef<string | null>(null);

  useEffect(() => {
    if (attemptedRef.current === qrToken) return;
    attemptedRef.current = qrToken;

    let cancelled = false;
    (async () => {
      try {
        const res = await groupsService.joinGroupByQr(qrToken);
        if (cancelled) return;
        setMessage(res.message);
        onJoined(res.group.id);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError('No se pudo unir al grupo mediante el código QR.');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [qrToken, onJoined]);

  return (
    <div className="dashboard-container" data-testid="qr-join-screen">
      <div className="dashboard-card">
        <h2>Ingreso directo por QR</h2>
        {!error && !message && (
          <LoadingSpinner message="Validando código QR e ingresando al pasanaku..." />
        )}
        {message && (
          <div className="success-alert" role="status" data-testid="qr-join-success">
            <span>{message}</span>
          </div>
        )}
        {error && (
          <>
            <ErrorMessage message={error} />
            <button
              type="button"
              className="secondary-btn"
              onClick={onCancel}
              data-testid="qr-join-back-btn"
            >
              ← Volver a Mis Pasanakus
            </button>
          </>
        )}
      </div>
    </div>
  );
};
