import { apiRequest } from './apiClient';
import type {
  Contribution,
  PaymentMethod,
  QrPaymentDetails,
  PayContributionResponse,
  ValidateContributionResponse,
} from '../types/contributions';

export const contributionsService = {
  /** GET /rounds/:id/contributions/ — Listar las cuotas de una ronda */
  async getRoundContributions(roundId: number): Promise<Contribution[]> {
    return apiRequest<Contribution[]>(`/rounds/${roundId}/contributions/`);
  },

  /**
   * POST /contributions/:id/pay/ — Reportar el pago de una cuota por el participante
   * La app registra pagos fuera de la plataforma (no hace transferencias reales).
   */
  async reportPayment(
    contributionId: number,
    notes: string = '',
    paymentMethod: PaymentMethod = 'EFECTIVO'
  ): Promise<PayContributionResponse> {
    return apiRequest<PayContributionResponse>(`/contributions/${contributionId}/pay/`, {
      method: 'POST',
      body: JSON.stringify({ payment_method: paymentMethod, notes }),
    });
  },

  /** POST /contributions/:id/qr/generate/ — Generar referencia QR para pago en vivo */
  async generateQrPayment(contributionId: number): Promise<QrPaymentDetails> {
    return apiRequest<QrPaymentDetails>(`/contributions/${contributionId}/qr/generate/`, {
      method: 'POST',
    });
  },

  /** GET /payments/qr/:qrReference/ — Consultar detalle público de pago QR (AllowAny) */
  async getQrPaymentDetails(qrReference: string): Promise<QrPaymentDetails> {
    return apiRequest<QrPaymentDetails>(
      `/payments/qr/${encodeURIComponent(qrReference)}/`
    );
  },

  /** POST /payments/qr/:qrReference/confirm/ — Confirmar pago QR desde celular (AllowAny) */
  async confirmQrPayment(
    qrReference: string
  ): Promise<QrPaymentDetails & { message: string }> {
    return apiRequest<QrPaymentDetails & { message: string }>(
      `/payments/qr/${encodeURIComponent(qrReference)}/confirm/`,
      { method: 'POST' }
    );
  },

  /**
   * POST /contributions/:id/validate/ — Validar cuota como PAGADA (Solo Administrador)
   */
  async validatePayment(contributionId: number): Promise<ValidateContributionResponse> {
    return apiRequest<ValidateContributionResponse>(
      `/contributions/${contributionId}/validate/`,
      {
        method: 'POST',
      }
    );
  },

  /**
   * GET /users/me/contributions/?group_id=X — Mis cuotas pendientes y pagadas.
   * Si se indica groupId, filtra solo las cuotas de ese grupo.
   */
  async getMyContributions(groupId?: number): Promise<Contribution[]> {
    const query = groupId ? `?group_id=${groupId}` : '';
    return apiRequest<Contribution[]>(`/users/me/contributions/${query}`);
  },
};
