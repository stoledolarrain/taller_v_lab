import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { groupsService } from '../../services/groupsService';
import { ApiError } from '../../services/apiClient';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { ErrorMessage } from '../ui/ErrorMessage';

interface QrJoinScreenProps {
  qrToken: string;
  onJoined: (groupId: number) => void;
  onCancel: () => void;
}

const inFlightQrJoins = new Map<string, Promise<{ message: string; groupId: number }>>();

export const QrJoinScreen: React.FC<QrJoinScreenProps> = ({
  qrToken,
  onJoined,
  onCancel,
}) => {
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const onJoinedRef = useRef(onJoined);

  useEffect(() => {
    onJoinedRef.current = onJoined;
  }, [onJoined]);

  useEffect(() => {
    let cancelled = false;
    let promise = inFlightQrJoins.get(qrToken);
    if (!promise) {
      promise = groupsService
        .joinGroupByQr(qrToken)
        .then((res) => ({ message: res.message, groupId: res.group.id }))
        .finally(() => {
          inFlightQrJoins.delete(qrToken);
        });
      inFlightQrJoins.set(qrToken, promise);
    }

    promise
      .then((res) => {
        if (cancelled) return;
        setMessage(res.message);
        onJoinedRef.current(res.groupId);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError('No se pudo unir al grupo mediante el código QR.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [qrToken]);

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
              <ArrowLeft size={16} aria-hidden="true" /> Volver a Mis Pasanakus
            </button>
          </>
        )}
      </div>
    </div>
  );
};
