import React, { useState, useEffect, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import type {
  Contribution,
  PaymentMethod,
  QrPaymentDetails,
} from '../../types/contributions';
import { contributionsService } from '../../services/contributionsService';
import { ApiError } from '../../services/apiClient';
import { CurrencyDisplay } from '../ui/CurrencyDisplay';
import { ErrorMessage } from '../ui/ErrorMessage';

interface ReportPaymentModalProps {
  isOpen: boolean;
  contribution: Contribution | null;
  isLoading: boolean;
  onConfirm: (notes: string, paymentMethod: PaymentMethod) => Promise<void>;
  onCancel: () => void;
}

/**
 * ReportPaymentModal — modal accesible para que el participante reporte su cuota
 * en EFECTIVO o genere un QR para confirmarlo en vivo desde el celular.
 */
export const ReportPaymentModal: React.FC<ReportPaymentModalProps> = ({
  isOpen,
  contribution,
  isLoading,
  onConfirm,
  onCancel,
}) => {
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('EFECTIVO');
  const [qrDetails, setQrDetails] = useState<QrPaymentDetails | null>(null);
  const [isGeneratingQr, setIsGeneratingQr] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  const handleMethodChange = async (method: PaymentMethod) => {
    setPaymentMethod(method);
    if (method === 'QR' && contribution && !qrDetails) {
      setIsGeneratingQr(true);
      setQrError(null);
      try {
        const res = await contributionsService.generateQrPayment(contribution.id);
        setQrDetails(res);
      } catch (err) {
        setQrError(
          err instanceof ApiError ? err.message : 'Error al generar el código QR de pago.'
        );
      } finally {
        setIsGeneratingQr(false);
      }
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onCancel();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen || !contribution) return null;

  const qrPayUrl = qrDetails
    ? `${window.location.origin}/#/pagar-qr/${encodeURIComponent(qrDetails.qr_reference)}`
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentMethod === 'QR') {
      handleCancel();
      return;
    }
    await onConfirm(notes.trim(), paymentMethod);
    setNotes('');
    setPaymentMethod('EFECTIVO');
    setQrDetails(null);
    setQrError(null);
  };

  const handleCancel = () => {
    setNotes('');
    setPaymentMethod('EFECTIVO');
    setQrDetails(null);
    setQrError(null);
    onCancel();
  };

  return (
    <div
      className="modal-overlay"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleCancel();
      }}
      data-testid="report-payment-modal-overlay"
    >
      <div
        ref={dialogRef}
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-modal-title"
        data-testid="report-payment-modal"
      >
        <h2 id="report-modal-title" className="modal-title">
          Reportar Pago de Cuota
        </h2>

        <p className="modal-description">
          Ronda #{contribution.round_number} — Monto:{' '}
          <strong>
            <CurrencyDisplay amount={contribution.amount} />
          </strong>
        </p>

        <div className="external-payment-notice" role="note">
          <strong>Importante:</strong> Pasanaku Digital registra aportes realizados fuera
          de la plataforma (QR, efectivo, transferencia externa).
        </div>

        <form onSubmit={handleSubmit} className="report-payment-form">
          <div className="form-group">
            <label htmlFor="payment-method-select">Método de pago:</label>
            <select
              id="payment-method-select"
              value={paymentMethod}
              onChange={(e) => handleMethodChange(e.target.value as PaymentMethod)}
              disabled={isLoading || isGeneratingQr}
              data-testid="payment-method-select"
            >
              <option value="EFECTIVO">
                Efectivo / Transferencia (validación manual)
              </option>
              <option value="QR">QR en Vivo (escanear desde celular)</option>
            </select>
          </div>

          {paymentMethod === 'EFECTIVO' ? (
            <div className="form-group">
              <label htmlFor="payment-notes">Comprobante o Detalle (opcional):</label>
              <input
                ref={inputRef}
                id="payment-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej. Transferencia BNB #89214 o Pago en efectivo"
                disabled={isLoading}
                maxLength={255}
                data-testid="payment-notes-input"
              />
            </div>
          ) : (
            <div className="qr-payment-panel" data-testid="qr-payment-panel">
              {qrError && <ErrorMessage message={qrError} />}
              {isGeneratingQr && <p>Generando código QR...</p>}
              {qrPayUrl && qrDetails && (
                <div>
                  <p className="form-hint">
                    Escanea este QR con tu celular en la misma red y presiona{' '}
                    <strong>Confirmar Pago</strong>. La pantalla se actualizará en vivo:
                  </p>
                  <div data-testid="payment-qr-svg">
                    <QRCodeSVG value={qrPayUrl} size={172} />
                  </div>
                  <code className="form-hint" data-testid="payment-qr-url">
                    {qrPayUrl}
                  </code>
                </div>
              )}
            </div>
          )}

          <div className="modal-actions">
            <button
              type="button"
              className="secondary-btn"
              onClick={handleCancel}
              disabled={isLoading}
              data-testid="report-payment-cancel-btn"
            >
              {paymentMethod === 'QR' ? 'Cerrar' : 'Cancelar'}
            </button>
            {paymentMethod === 'EFECTIVO' && (
              <button
                type="submit"
                className="submit-btn"
                disabled={isLoading}
                aria-busy={isLoading}
                data-testid="report-payment-confirm-btn"
              >
                {isLoading ? 'Registrando...' : 'Confirmar Reporte'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
