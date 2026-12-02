# Guia Simple de Defensa — Como Funciona Pasanaku Digital

Esta guia explica de forma directa y sin tecnicismos innecesarios el diagrama [arquitectura_capas_pasanaku.jpg](./arquitectura_capas_pasanaku.jpg) para que todo el equipo pueda exponerlo frente al docente.

---

## La idea central en 10 segundos

El sistema corre en **4 contenedores Docker** conectados entre si:
1. **`pasanaku_frontend` (Nginx + React):** muestra la pantalla al usuario y reenvia las peticiones.
2. **`pasanaku_backend` (Django + Uvicorn):** procesa las reglas del pasanaku y los WebSockets en tiempo real.
3. **`pasanaku_db` (PostgreSQL):** guarda todos los datos de forma segura.
4. **`pasanaku_redis` (Redis):** reparte los avisos en vivo (WebSockets) para que nadie tenga que recargar la pagina.

---

## Recorrido por las 5 Capas del Diagrama

### Capa 1: Actores UML (Quienes usan el sistema)
Solo hay **2 roles de negocio**:
- **Administrador:** crea el grupo, muestra el codigo o QR, aprueba solicitudes si hace falta, sortea turnos, inicia el pasanaku, valida pagos en efectivo y cierra rondas.
- **Socio (Participante):** se une al grupo (por codigo, grupo publico o QR), ve su turno, reporta su pago en efectivo o paga escaneando un QR desde el celular.

> **Pregunta tipica del docente: ¿Por que el pago QR del celular no pide login (`AllowAny`)?**  
> Porque simula la confirmacion externa de una billetera movil o QR bancario en la misma red LAN. La laptop genera un codigo unico (`qr_reference`), el celular lo escanea y al confirmar, el backend avisa por WebSocket a la laptop para que la cuota cambie a `PAGADA` al instante.

---

### Capa 2: Gateway Nginx y Frontend SPA (Patron MVVM)
1. **Nginx (`:3000`):** es la puerta de entrada unica.
   - Si pides la pagina (`/`), entrega la aplicacion React.
   - Si la pagina llama a `/api/*` o `/ws/*`, Nginx lo pasa internamente al backend (`:8000`) sin problemas de CORS.
2. **React (MVVM):** esta dividido en 3 piezas para mantener el orden:
   - **View (`src/components/`):** solo dibuja botones, tablas y codigos QR. Nunca hace `fetch` directo.
   - **ViewModel (`src/hooks/`):** guarda el estado de la pantalla, maneja la paginacion y escucha los WebSockets (`useGroupWebSocket` y `useUserWebSocket`).
   - **Model (`src/services/` + `apiClient.ts`):** es el unico que habla con el backend. Pega automaticamente el token JWT en cada llamada y si vence (`401`), lo renueva solo.

---

### Capa 3: Backend API REST y WebSockets ASGI (Patron Service Layer)
El backend separa claramente quien recibe la peticion, quien escribe reglas y quien solo lee:
1. **Views y Serializers (`views.py`):** reciben el HTTP, validan los datos de entrada y aplican paginacion (`page_size=6`).
2. **Services (`services.py`):** es el corazon del negocio y el **unico lugar que modifica la base de datos**. Todo corre dentro de `@transaction.atomic`: si algo falla a mitad de camino, se revierte todo. Aqui viven las reglas criticas:
   - No editar grupo despues de iniciarlo.
   - No duplicar usuarios ni turnos (1 a N exacto).
   - **Bloqueo por deuda:** no se puede cerrar una ronda si falta aunque sea 1 cuota por pagar.
3. **Selectors (`selectors.py`):** solo hacen consultas `SELECT` rapidas y verifican aislamiento (`403 Forbidden` si alguien ajeno intenta ver un grupo privado).
4. **Channels ASGI (`consumers.py` + `realtime.py`):** manejan los WebSockets (`/ws/groups/<id>/` y `/ws/users/me/`). Solo envian avisos despues de que la base de datos guardo los cambios (`transaction.on_commit`), evitando avisar algo que luego fallo.

---

### Capa 4: Persistencia y Mensajeria
- **PostgreSQL 16 (`pasanaku_db`):** guarda usuarios (con su nivel de reputacion `BAJA`/`MEDIA`/`ALTA`), grupos, membresias, solicitudes, turnos, rondas, aportes y recordatorios. Tiene reglas estrictas en la propia base de datos (`UNIQUE`) para impedir duplicados.
- **Redis 7 (`pasanaku_redis`):** funciona como tablon de anuncios rapido en memoria. Cuando un servicio confirma un pago QR o cierra una ronda, publica el evento en Redis y todos los navegadores conectados a ese grupo lo reciben al instante.

---

### Capa 5: Calidad y CI/CD (GitHub Actions)
Cada cambio antes de llegar a `main` pasa automaticamente por dos pipelines en GitHub:
- **Backend CI:** corre 66 pruebas (unitarias, E2E y WebSockets) exigiendo al menos 90% de cobertura (logrado: **95.00%**).
- **Frontend CI:** revisa estilo (ESLint y Prettier), compila TypeScript y ejecuta **13 pruebas reales en navegador Chromium con Playwright** (`00-*` a `09-*`), levantando Django real por detras.

---

## Ejemplo de Flujo Completo para Explicar en Vivo (Pago QR)

Si el docente pide seguir una flecha de punta a punta:
1. El **Socio** pulsa "Reportar pago" y elige **QR** en la **View** (`ReportPaymentModal`).
2. El **Model** (`contributionsService`) llama `POST /api/v1/contributions/<id>/qr/generate/` pasando por **Nginx**.
3. El **Service** genera un `qr_reference` unico en **PostgreSQL** y devuelve la URL `#/pagar-qr/<ref>`.
4. El **Socio** escanea ese QR desde su celular (sin login), ve el monto y pulsa **Confirmar Pago** (`POST /api/v1/payments/qr/<ref>/confirm/`).
5. El **Service** marca la cuota como `PAGADA` en **PostgreSQL** y, tras el `commit`, **realtime.py** publica el evento `contribution_validated` en **Redis**.
6. **Channels** envia ese evento por **WebSocket** a `useGroupWebSocket` en la laptop del Socio y del Admin, quienes ven cambiar el estado a `PAGADA` en vivo sin recargar la pagina.
