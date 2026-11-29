import React, { useEffect, useState } from 'react';
import { contributionsService } from '../../services/contributionsService';
import { ApiError } from '../../services/apiClient';
import type { QrPaymentDetails } from '../../types/contributions';
import { CurrencyDisplay } from '../ui/CurrencyDisplay';
import { StatusBadge } from '../ui/StatusBadge';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { ErrorMessage } from '../ui/ErrorMessage';

interface QrPaymentConfirmScreenProps {
  qrReference: string;
}

export const QrPaymentConfirmScreen: React.FC<QrPaymentConfirmScreenProps> = ({
  qrReference,
}) => {
  const [details, setDetails] = useState<QrPaymentDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isConfirming, setIsConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmMessage, setConfirmMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await contributionsService.getQrPaymentDetails(qrReference);
        if (!cancelled) {
          setDetails(res);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'La referencia de pago QR no es válida.'
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [qrReference]);

  const handleConfirm = async () => {
    setIsConfirming(true);
    setError(null);
    try {
      const res = await contributionsService.confirmQrPayment(qrReference);
      setDetails(res);
      setConfirmMessage(res.message);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo confirmar el pago QR.'
      );
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <div className="auth-wrapper" data-testid="qr-payment-confirm-screen">
      <div className="auth-card">
        <div className="auth-header">
          <h2>Pago QR — Pasanaku Digital</h2>
          <p>Confirmación de pago en tiempo real</p>
        </div>

        {error && <ErrorMessage message={error} />}

        {confirmMessage && (
          <div
            className="success-alert"
            role="status"
            data-testid="qr-payment-confirmed-alert"
          >
            <span>{confirmMessage}</span>
          </div>
        )}

        {isLoading ? (
          <LoadingSpinner message="Consultando referencia de pago QR..." />
        ) : (
          details && (
            <div className="user-details" data-testid="qr-payment-details">
              <div className="detail-row">
                <span className="label">Grupo:</span>
                <span className="val" data-testid="qr-payment-group-name">
                  {details.group_name}
                </span>
              </div>
              <div className="detail-row">
                <span className="label">Ronda:</span>
                <span className="val">#{details.round_number}</span>
              </div>
              {details.payer_name && (
                <div className="detail-row">
                  <span className="label">Participante:</span>
                  <span className="val">{details.payer_name}</span>
                </div>
              )}
              <div className="detail-row">
                <span className="label">Monto:</span>
                <span className="val" data-testid="qr-payment-amount">
                  <CurrencyDisplay amount={details.amount} />
                </span>
              </div>
              <div className="detail-row">
                <span className="label">Estado:</span>
                <span className="val" data-testid="qr-payment-status">
                  <StatusBadge status={details.status} />
                </span>
              </div>

              {details.status === 'PENDIENTE' && (
                <button
                  type="button"
                  className="submit-btn"
                  onClick={handleConfirm}
                  disabled={isConfirming}
                  data-testid="qr-payment-confirm-btn"
                >
                  {isConfirming ? 'Confirmando...' : 'Confirmar Pago'}
                </button>
              )}
            </div>
          )
        )}
      </div>
    </div>
  );
};
