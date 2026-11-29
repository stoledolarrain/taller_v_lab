# Arquitectura y Diseño del Sistema — Pasanaku Digital

![Diagrama de Arquitectura por Capas](./arquitectura_capas_pasanaku.jpg)

## 1. Visión General
Pasanaku Digital es una plataforma web para digitalizar la organización y trazabilidad del ahorro rotativo tradicional en Bolivia, asegurando inmutabilidad en las rondas, bloqueo por deuda, transparencia, reputación y sincronización en tiempo real mediante WebSockets.

## 2. Arquitectura por Capas (Resumen para Defensa)
1. **Capa 1 — Dispositivos Cliente y Actores (Red LAN / Navegador):**
   - **Laptop / Desktop:** Gestión del pasanaku autenticada con JWT y conectada a salas WebSocket (`ws/groups/<id>/` y `ws/users/me/`).
   - **Celular en Red LAN (Ingreso QR):** Escanea `#/unirse-qr/<qr_token>` y ejecuta `POST /api/v1/groups/join-qr/` omitiendo reputación y aprobación previa.
   - **Celular en Red LAN (Pago QR en Vivo):** Escanea `#/pagar-qr/<qr_reference>` sin requerir login JWT (`AllowAny`), confirma el pago y dispara el evento WebSocket `contribution_validated` hacia la laptop.
2. **Capa 2 — Gateway Nginx y Frontend SPA (MVVM — React 19 + TypeScript + Vite 6):**
   - **Nginx (`pasanaku_frontend`, puerto `:3000`):** Sirve la SPA y actúa como proxy inverso para `/api/*` y `/ws/*`.
   - **View (`src/components/`):** Componentes puros sin llamadas HTTP directas + renderizado SVG de códigos QR (`qrcode.react`).
   - **ViewModel (`src/hooks/` & `src/context/`):** Hooks reactivos (`useGroups`, `usePublicGroups`, `useGroupDetail`, `useCurrentRound`, `useGroupWebSocket`, `useUserWebSocket`).
   - **Model (`src/services/` & `src/types/`):** `apiClient.ts` con inyección automática de Bearer JWT y rotación transparente de refresh token ante `401`.
3. **Capa 3 — Backend API REST y WebSockets ASGI (Patrón Service Layer — Django 5.2 + DRF + Channels + Uvicorn):**
   - **Views & Serializers:** Validación de entrada, paginación `GroupPagination (page_size=6)` y manejo centralizado de excepciones (`config/exception_handler.py`).
   - **Services (`services.py`):** Única capa de escritura con `@transaction.atomic` y emisión post-commit (`transaction.on_commit`).
   - **Selectors (`selectors.py`):** Consultas optimizadas sin efectos secundarios y aislamiento de grupos (`403 Forbidden`).
   - **Consumers ASGI (`consumers.py`):** `GroupConsumer` y `UserNotificationsConsumer` autenticados por `JWTAuthMiddleware`.
4. **Capa 4 — Persistencia y Mensajería (`pasanaku_db` + `pasanaku_redis`):**
   - **PostgreSQL 16 Alpine (`:5432`):** Integridad relacional y constraints únicos (`unique_user_in_group`, `unique_turn_number_per_group`, `qr_token`).
   - **Redis 7 Alpine (`:6379`):** Broker Pub/Sub para `channels_redis` (con fallback a `InMemoryChannelLayer` en desarrollo sin Redis).
5. **Capa 5 — Calidad, Auditoría y CI/CD (GitHub Actions en `ubuntu-24.04`):**
   - **Backend CI:** 66 pruebas unitarias, E2E y WebSockets con **95.00%** de cobertura (`fail_under = 90`).
   - **Frontend CI:** ESLint, Prettier, TypeScript/Vite build y **13 pruebas E2E reales en Playwright Chromium** (`00-*` a `09-*`).

## 3. Diagrama de Estados del Grupo de Pasanaku

```text
 [BORRADOR] ───────────────> [INICIADO] ───────────────> [FINALIZADO]
 (Configuración editable,    (Reglas congeladas,         (Todos los turnos
  inscripción de miembros,    turnos fijados,             fueron cobrados y
  solicitudes y QR activo)    rondas y pagos QR/Efectivo) rondas cerradas)
```

## 4. Modelo de Entidades Principales
- **User:** Integrante del sistema con C.I., teléfono únicos y nivel de reputación (`BAJA`, `MEDIA`, `ALTA`; solo lectura, `MEDIA` por defecto).
- **PasanakuGroup:** Grupo con cuota en Bs, periodicidad (`SEMANAL`, `QUINCENAL`, `MENSUAL`), cupos, visibilidad (`is_public`), reputación mínima (`min_reputation`), `invite_code` y `qr_token`.
- **GroupMembership:** Relación unívoca entre un Usuario y un Grupo con rol (`ADMIN` o `PARTICIPANTE`).
- **GroupJoinRequest:** Solicitud de ingreso pendiente (`PENDIENTE`, `APROBADA`, `RECHAZADA`) cuando la reputación del usuario es menor a `min_reputation`.
- **PasanakuTurn (Módulo 3):** Asignación estricta 1:1 de turno a cada miembro (manual o por sorteo).
- **Round (Módulo 4 y 5):** Ciclo periódico de recaudación con un beneficiario asignado (`ACTIVA` o `CERRADA`).
- **Contribution (Módulo 4 y 5):** Cuota individual por miembro (`PENDIENTE` o `PAGADA`), método de pago (`EFECTIVO` o `QR`) y referencia pública `qr_reference`.
- **InternalReminder (Módulo 5):** Recordatorios internos enviados por el administrador a los deudores de la ronda activa.

## 4. Reglas Críticas del Negocio
1. Monto de cuota siempre mayor a 0.
2. Cupo mínimo de 2 integrantes.
3. Un usuario no puede estar duplicado en el mismo grupo.
4. Un beneficiario por turno (sin vacíos ni repetidos).
5. Prohibido cerrar una ronda con cuotas pendientes.
6. Aislamiento de seguridad: usuarios no miembros reciben `403 Forbidden` al consultar información del grupo.

## 5. Autenticación y Seguridad de la API
- **Esquema de Autenticación:** JSON Web Tokens (JWT) gestionados mediante `djangorestframework-simplejwt`.
- **Flujo de Acceso:**
  1. `POST /api/v1/auth/login/` devuelve un par de tokens: `access` (duración: 1 día) y `refresh` (duración: 7 días).
  2. Cada petición autenticada envía la cabecera `Authorization: Bearer <access_token>`.
  3. `POST /api/v1/auth/token/refresh/` permite regenerar el `access_token` sin requerir reingreso de credenciales.
- Para más detalles sobre la configuración, despliegue y resolución de incidencias del backend, consultar [backend.md](./backend.md).
