import { expect, test } from '@playwright/test';
import { futureDate, gotoGroup, newRegisteredUser, uniqueSuffix } from './helpers';

/**
 * E2E 08 — Paginación de grupos, Pasanakus públicos, filtro de reputación y solicitudes:
 * - Usuario ve su badge de reputación en el navbar (Media por defecto).
 * - Si crea > 6 grupos, aparecen controles de paginación (Anterior / Siguiente).
 * - Al crear un pasanaku público con reputación mínima ALTA, un usuario con reputación MEDIA
 *   queda en espera de aprobación (202 Accepted) y el administrador aprueba la solicitud.
 */
test('E2E 08 - paginacion de grupos, pasanakus publicos y aprobacion de solicitudes por reputacion', async ({
  browser,
}) => {
  const admin = await newRegisteredUser(browser, 'admin_pub');
  await expect(admin.page.getByTestId('navbar-reputation-badge')).toContainText(
    'Reputación: Media'
  );

  // Crear un grupo público con reputación mínima ALTA
  const publicGroupName = `Publico Alta ${uniqueSuffix()}`;
  await admin.page.getByTestId('create-group-btn').click();
  await admin.page.getByTestId('group-name-input').fill(publicGroupName);
  await admin.page.getByTestId('group-quota-input').fill('150');
  await admin.page.getByTestId('group-periodicity-select').selectOption('MENSUAL');
  await admin.page.getByTestId('group-start-date-input').fill(futureDate());
  await admin.page.getByTestId('group-members-input').fill('3');
  await admin.page.getByTestId('group-is-public-checkbox').check();
  await admin.page.getByTestId('group-min-reputation-select').selectOption('ALTA');
  await admin.page.getByTestId('group-form-submit-btn').click();
  await expect(admin.page.getByTestId('dashboard-list-screen')).toBeVisible();

  // Crear 6 grupos adicionales (total 7) para activar la paginación (page_size=6)
  for (let i = 1; i <= 6; i += 1) {
    await admin.page.getByTestId('create-group-btn').click();
    await admin.page
      .getByTestId('group-name-input')
      .fill(`Grupo Pag ${i} ${uniqueSuffix()}`);
    await admin.page.getByTestId('group-quota-input').fill('100');
    await admin.page.getByTestId('group-start-date-input').fill(futureDate());
    await admin.page.getByTestId('group-members-input').fill('2');
    await admin.page.getByTestId('group-form-submit-btn').click();
    await expect(admin.page.getByTestId('dashboard-list-screen')).toBeVisible();
  }

  // Verificar controles de paginación: página 1 de 2 (7 total)
  await expect(admin.page.getByTestId('groups-pagination')).toBeVisible();
  await expect(admin.page.getByTestId('pagination-page-info')).toContainText(
    'Página 1 de 2'
  );
  await admin.page.getByTestId('pagination-next-btn').click();
  await expect(admin.page.getByTestId('pagination-page-info')).toContainText(
    'Página 2 de 2'
  );

  // Abrir el grupo público creado (que quedó en la página 2)
  await admin.page
    .getByRole('button', { name: `Ver detalle del grupo ${publicGroupName}` })
    .click();
  await expect(admin.page.getByTestId('group-detail')).toBeVisible();
  const groupId = Number(/#\/grupos\/(\d+)/.exec(admin.page.url())?.[1]);
  expect(groupId).toBeGreaterThan(0);

  // Usuario con reputación MEDIA explora grupos públicos, filtra por ALTA y solicita unirse
  const solicitante = await newRegisteredUser(browser, 'solicitante');
  await solicitante.page.getByTestId('explore-public-groups-btn').click();
  await expect(solicitante.page.getByTestId('public-groups-screen')).toBeVisible();
  await solicitante.page.getByTestId('public-reputation-filter').selectOption('ALTA');

  const joinBtn = solicitante.page.getByTestId(`public-group-join-btn-${groupId}`);
  await expect(joinBtn).toBeVisible();
  await joinBtn.click();

  // Recibe confirmación de solicitud enviada (202 Accepted)
  await expect(solicitante.page.getByTestId('public-groups-status-alert')).toContainText(
    'Solicitud enviada al administrador'
  );

  // Administrador ve la solicitud pendiente y la aprueba
  await gotoGroup(admin.page, groupId);
  const requestsPanel = admin.page.getByTestId('join-requests-panel');
  await expect(requestsPanel).toContainText(solicitante.username);
  await requestsPanel.locator('[data-testid^="approve-join-request-btn-"]').click();

  // El solicitante pasa a ser miembro del grupo (2/3)
  await expect(admin.page.getByTestId('group-detail-members')).toHaveText('2/3');
  await expect(admin.page.getByTestId('members-list')).toContainText(
    solicitante.username
  );
});
