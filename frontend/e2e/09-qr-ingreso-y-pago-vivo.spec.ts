import { expect, test } from '@playwright/test';
import {
  contributionRowOf,
  futureDate,
  gotoGroup,
  newRegisteredUser,
  openGroupByName,
  raffleAndStart,
  uniqueSuffix,
} from './helpers';

/**
 * E2E 09 — Ingreso directo por QR (omite reputación) y Pago QR en vivo sin login:
 * - Admin crea grupo con reputación mínima ALTA.
 * - Socio con reputación MEDIA abre el enlace del QR (#/unirse-qr/<qr_token>) y entra directo.
 * - Admin sortea turnos e inicia el pasanaku.
 * - Socio elige método de pago QR en ReportPaymentModal y obtiene el enlace #/pagar-qr/<qr_reference>.
 * - Un contexto de celular sin sesión JWT abre #/pagar-qr/<qr_reference> y presiona "Confirmar Pago".
 * - La cuota queda PAGADA.
 */
test('E2E 09 - ingreso directo por QR omitiendo reputacion y confirmacion de pago QR sin login', async ({
  browser,
}) => {
  const admin = await newRegisteredUser(browser, 'admin_qr');
  const groupName = `Pasanaku QR ${uniqueSuffix()}`;

  await admin.page.getByTestId('create-group-btn').click();
  await admin.page.getByTestId('group-name-input').fill(groupName);
  await admin.page.getByTestId('group-quota-input').fill('250');
  await admin.page.getByTestId('group-periodicity-select').selectOption('MENSUAL');
  await admin.page.getByTestId('group-start-date-input').fill(futureDate());
  await admin.page.getByTestId('group-members-input').fill('2');
  await admin.page.getByTestId('group-min-reputation-select').selectOption('ALTA');
  await admin.page.getByTestId('group-form-submit-btn').click();

  await expect(admin.page.getByTestId('dashboard-list-screen')).toBeVisible();
  await openGroupByName(admin.page, groupName);

  const groupId = Number(/#\/grupos\/(\d+)/.exec(admin.page.url())?.[1]);
  await expect(admin.page.getByTestId('invite-qr-svg')).toBeVisible();
  const qrJoinUrl = (await admin.page.getByTestId('invite-qr-url').innerText()).trim();
  expect(qrJoinUrl).toContain('#/unirse-qr/');

  // Socio con reputación MEDIA escanea/abre la URL del QR y entra directo sin solicitud
  const socio = await newRegisteredUser(browser, 'socio_qr');
  await socio.page.goto(qrJoinUrl);
  await expect(socio.page.getByTestId('group-detail')).toBeVisible();
  await expect(socio.page.getByTestId('group-detail-members')).toHaveText('2/2');

  // Admin sortea turnos e inicia el pasanaku
  await raffleAndStart(admin.page, groupId);

  // Socio abre su cuota pendiente y selecciona método de pago QR
  await gotoGroup(socio.page, groupId);
  const myRow = contributionRowOf(socio.page, socio.username);
  await myRow.locator('[data-testid^="pay-contribution-btn-"]').click();
  await expect(socio.page.getByTestId('report-payment-modal')).toBeVisible();

  await socio.page.getByTestId('payment-method-select').selectOption('QR');
  await expect(socio.page.getByTestId('payment-qr-svg')).toBeVisible();
  const qrPayUrl = (await socio.page.getByTestId('payment-qr-url').innerText()).trim();
  expect(qrPayUrl).toContain('#/pagar-qr/');

  // Contexto limpio de celular (sin login JWT) abre el enlace del QR y confirma el pago
  const mobileContext = await browser.newContext();
  const mobilePage = await mobileContext.newPage();
  await mobilePage.goto(qrPayUrl);

  await expect(mobilePage.getByTestId('qr-payment-confirm-screen')).toBeVisible();
  await expect(mobilePage.getByTestId('qr-payment-group-name')).toHaveText(groupName);
  await expect(mobilePage.getByTestId('qr-payment-amount')).toContainText('Bs 250.00');
  await mobilePage.getByTestId('qr-payment-confirm-btn').click();
  await expect(mobilePage.getByTestId('qr-payment-confirmed-alert')).toBeVisible();
  await expect(
    mobilePage.getByTestId('qr-payment-status').getByTestId('status-badge-pagada')
  ).toBeVisible();

  // Verificar que la cuota del socio figura como PAGADA
  await gotoGroup(socio.page, groupId);
  await expect(
    contributionRowOf(socio.page, socio.username).getByTestId('status-badge-pagada')
  ).toBeVisible();
  await mobileContext.close();
});
