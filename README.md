# Sistema de Evaluaciones Psicolaborales — AquaChile

MVP web para la gestión del proceso de evaluación psicolaboral del área de
Reclutamiento y Selección. Centraliza ofertas, postulaciones, candidatos,
solicitudes y evaluaciones, y automatiza la preparación documental de cada
postulante: la carpeta en Google Drive, el agendamiento de la entrevista con
sala de Meet, los avisos por correo y la redacción del informe.

Proyecto de Vinculación con el Medio — DSY1104 Desarrollo Full Stack II, Duoc UC.

**Equipo:** Valentina Santana · Nicol González

### Aplicación desplegada

| | |
|---|---|
| Aplicación web | https://proyecto-aqua-chile-liard.vercel.app |
| API | https://aquachile-api-h7ar.onrender.com |
| Documentación de la API (Swagger) | https://aquachile-api-h7ar.onrender.com/api/docs |

> La API está en el plan gratuito de Render, que suspende el servicio tras 15
> minutos sin uso. La primera petición después de ese tiempo puede demorar
> alrededor de medio minuto mientras el servicio vuelve a levantar.

---

## Qué hace

**Portal público**, sin necesidad de iniciar sesión:

- Listado de las ofertas laborales publicadas, con filtros por área, modalidad
  y ubicación.
- Postulación en línea con carga del currículum en PDF. Cada postulación queda
  en una carpeta privada de Google Drive y devuelve un código de seguimiento.
- Consulta del estado de la postulación con ese código, sin exponer el
  currículum ni el enlace a la carpeta.
- Aviso por correo al postulante y al área de reclutamiento.

**Aplicación interna**, con sesión y permisos por rol:

- Gestión de ofertas: creación en borrador, publicación, cierre y reapertura,
  con las transiciones de estado validadas en la API.
- Revisión de las postulaciones recibidas y derivación a evaluación.
- Registro de solicitudes de evaluación para postulantes externos y para
  trabajadores que buscan cambiar de área o cargo.
- Tablero por etapas con el estado de cada proceso e indicadores generales.
- Ficha de candidato con edición de datos y evaluación por competencias, con
  justificación obligatoria para los niveles negativos.
- Vista de informes con filtro por resultado.
- Acceso diferenciado por rol: analista, evaluador y jefatura, validado en la API.
- Creación automática en Google Drive de la carpeta del candidato, con su
  currículum y las plantillas de informe y pauta según la familia del cargo.
- Agendamiento de la entrevista con evento en Google Calendar y sala de Google
  Meet, incluyendo los antecedentes y el enlace a la carpeta. La entrevista se
  puede reprogramar: el sistema mueve el evento existente en vez de crear uno
  nuevo, de modo que se conserva la sala y los invitados reciben la
  actualización.
- Aviso automático por correo al candidato y al área de reclutamiento cuando
  ingresa una solicitud.
- Redacción asistida del informe psicolaboral: el sistema propone un borrador a
  partir de las notas y los niveles por competencia, la profesional lo revisa y
  corrige en pantalla, y al aprobarlo se publica como documento editable en la
  carpeta del candidato.

## Estructura del repositorio

```
api/        Backend: Node.js + Express, base de datos e integraciones externas
  bd/         Esquema, migraciones y repositorios de consultas
  servicios/  Integraciones externas, una por archivo
  openapi.js  Especificación OpenAPI 3.1 que alimenta Swagger UI
psicolab/   Frontend: React + Vite + Bootstrap 5
docs/       Especificación de requisitos, cobertura de testing y manual de usuario
```

## Requisitos previos

- Node.js 20 o superior
- Una base de datos PostgreSQL (el proyecto usa Neon, que tiene plan gratuito)

## Instalación

### 1. Clonar el repositorio

```bash
git clone https://github.com/valeFSG/Proyecto-AquaChile.git
cd Proyecto-AquaChile
```

### 2. Backend

```bash
cd api
npm install
```

Crea el archivo `api/.env` tomando como base `api/.env.example`:

```
DATABASE_URL=postgresql://usuario:clave@host/basededatos?sslmode=require

JWT_SECRET=

DRIVE_CLIENT_ID=
DRIVE_CLIENT_SECRET=
DRIVE_REFRESH_TOKEN=
DRIVE_CARPETA_RAIZ=

RESEND_API_KEY=
CORREO_RECLUTAMIENTO=

GEMINI_API_KEY=
```

`DATABASE_URL` es la única obligatoria. `JWT_SECRET` firma las sesiones; para
generarla al azar, dentro de `api`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

y pegar el resultado después del `=`. Si falta, la API arranca igual, pero las
sesiones se cierran cada vez que se reinicia.

Las variables de Drive, Calendar, correo e IA son **opcionales**. Sin ellas la
aplicación funciona igual: cada servicio verifica si sus credenciales existen y,
si no, simplemente no se ofrece esa automatización. Las de Drive y Calendar son
las mismas, porque comparten el cliente de OAuth.

Para crear las tablas y cargar los datos de ejemplo:

```bash
npm run bd:iniciar
```

> Este comando **borra todo** y deja únicamente los datos de ejemplo. No lo
> ejecutes sobre una base con información que quieras conservar.

Si la base ya existe, se actualiza sin perder datos con las migraciones. Son
idempotentes: se pueden volver a ejecutar sin riesgo.

```bash
node bd/migracion-entrevista.js
node bd/migracion-informe.js
node bd/migracion-competencias.js
node bd/migracion-usuarios.js
node bd/migracion-evaluadores.js
node bd/migracion-meet.js
node bd/migracion-ofertas.js
node bd/migracion-reprogramar.js
```

Levantar el servidor:

```bash
npm run dev
```

La API queda en `http://localhost:3000`. Al arrancar informa si Drive está
conectado o apagado.

### 3. Frontend

En otra terminal:

```bash
cd psicolab
npm install
npm run dev
```

La aplicación queda en `http://localhost:5173`.

`psicolab/.env` admite dos variables, ambas opcionales:

- `VITE_API_URL` — dirección de la API. Si no está, el frontend usa
  `http://localhost:3000/api`. En el despliegue apunta a la API de Render.
- `VITE_DOMINIO_DEMO` — dominio ficticio. Cuando está definido, el formulario
  arma el correo del candidato a partir de su nombre, de modo que cada uno
  tenga el suyo. Si se escribe el correo a mano, deja de seguir al nombre.

## Usuarios de prueba

| Correo | Contraseña | Rol |
|---|---|---|
| analista@aquachile.demo | analista123 | Analista de Reclutamiento |
| evaluador@aquachile.demo | evaluador123 | Profesional Evaluador |
| jefatura@aquachile.demo | jefatura123 | Jefatura (solo lectura) |

Los usuarios viven en la tabla `usuario` de la base, con la contraseña guardada
solo como hash bcrypt. El login (`POST /api/login`) entrega un token JWT que
dura 8 horas; el frontend lo manda en cada petición y, si vence, vuelve al login.

La API valida el token y el permiso del rol en cada endpoint: sin token responde
401 y con un rol sin permiso responde 403. Los permisos están en
`api/permisos.js` y `psicolab/src/lib/sesion.js`.

Las rutas del portal público (`/api/publico/...`) se declaran antes del
middleware de autenticación, de modo que son las únicas accesibles sin token.

## Documentación de la API

La API está documentada con **OpenAPI 3.1** y se puede explorar y probar desde
Swagger UI:

- En el despliegue: https://aquachile-api-h7ar.onrender.com/api/docs
- En local: `http://localhost:3000/api/docs`

La especificación está escrita a mano en `api/openapi.js` y cubre las 24
operaciones de la API, agrupadas en cinco etiquetas: Autenticación, Portal
público, Ofertas, Candidatos y Solicitudes.

Para probar un endpoint interno hay que autenticarse primero: ejecutar
`POST /api/login` con uno de los usuarios de prueba, copiar el token de la
respuesta, pulsar **Authorize** arriba a la derecha y pegarlo. Sin ese paso,
los endpoints internos responden 401, que es el comportamiento esperado.

## Pruebas

El proyecto tiene **152 pruebas automatizadas**: 89 en la API y 63 en el
frontend, y todas pasan. La cobertura de líneas es de 94,11% en la API y 92,96%
en el frontend. El alcance, el uso de mocks y la cobertura por archivo están
documentados en [`docs/COBERTURA.md`](docs/COBERTURA.md).

Backend (la base y los servicios externos van simulados):

```bash
cd api
npm test              # una ejecución
npx vitest run --coverage   # con reporte de cobertura
```

Frontend:

```bash
cd psicolab
npm test          # modo interactivo
npx vitest run    # una ejecución
npm run coverage  # con reporte de cobertura
```

## Integraciones externas (opcionales)

Las integraciones están aisladas en `api/servicios/`, una por archivo, y
ninguna bloquea la operación principal: cada llamada va dentro de un
`try/catch`, de modo que si el servicio falla, el registro se crea igual y el
error queda en consola. Cada servicio expone además una función que indica si
está configurado, y la API la consulta antes de intentar usarlo.

### Google Drive y Google Calendar

Comparten el mismo cliente de OAuth 2.0.

1. Crear un proyecto en Google Cloud y habilitar las APIs de **Google Drive**,
   **Google Calendar** y **Google Meet** (esta última se activa al pedir una
   sala desde Calendar).
2. Configurar la pantalla de consentimiento de OAuth y crear un cliente de tipo
   **Aplicación de escritorio**.
3. Crear en Google Drive una carpeta raíz y, dentro de ella, una subcarpeta
   llamada `Plantillas` con los archivos `informe-<familia>.xlsx` y
   `pauta-<familia>.docx`.
4. Completar `DRIVE_CLIENT_ID`, `DRIVE_CLIENT_SECRET` y `DRIVE_CARPETA_RAIZ` en
   el `.env`.
5. Obtener el token de acceso:

```bash
cd api
node autorizar-drive.js
```

Abrir `http://localhost:5566`, autorizar con la cuenta dueña de la carpeta, y
copiar la línea `DRIVE_REFRESH_TOKEN=` que imprime la terminal al `.env`.

> Mientras la aplicación de OAuth esté en modo de prueba, Google caduca el
> refresh token cada 7 días. Para renovarlo basta con volver a ejecutar
> `node autorizar-drive.js`.

Para verificar la conexión:

```bash
node quien-soy.js     # muestra con qué cuenta quedó autorizado
node probar-drive.js  # crea una carpeta y sube un archivo de prueba
```

### Correo transaccional

Se usa Resend. Completar `RESEND_API_KEY` y `CORREO_RECLUTAMIENTO` en el `.env`.

> En el plan gratuito, Resend solo entrega correos a la dirección dueña de la
> cuenta. En una demostración, entonces, de los dos avisos que genera una
> postulación solo llega el que apunta a esa dirección; el otro queda
> registrado como error en consola y el proceso continúa igual.

### Redacción asistida

Se usa la API de Gemini. Obtener una clave en Google AI Studio y completar
`GEMINI_API_KEY`. Opcionalmente, `GEMINI_MODELO` permite fijar otro modelo.

El servicio reintenta ante saturación y cambia a modelos de respaldo antes de
rendirse, de modo que una caída puntual del proveedor no interrumpa la
redacción.

Para probarlo sin pasar por la interfaz:

```bash
node probar-modelos.js  # lista qué modelos responden y en cuánto tiempo
node probar-llm.js      # redacta un informe de ejemplo en la terminal
```

## Despliegue

| Capa | Proveedor | Configuración |
|---|---|---|
| Frontend | Vercel | Directorio raíz `psicolab`, preset Vite. Variables `VITE_API_URL` y `VITE_DOMINIO_DEMO`. El archivo `psicolab/vercel.json` reescribe todas las rutas a `index.html`, necesario para que el enrutado del lado del cliente funcione al recargar o al entrar directo a una dirección. |
| API | Render | Directorio raíz `api`, build `npm install`, inicio `node index.js`. Las variables del `.env` se cargan en el panel del servicio. El puerto lo asigna el proveedor y la API lo lee de `process.env.PORT`. |
| Base de datos | Neon | PostgreSQL gestionado. La cadena de conexión va en `DATABASE_URL`. |

## Documentación

- [`docs/ERS.md`](docs/ERS.md) — Especificación de requisitos, alcance
  implementado, desviaciones respecto del anexo y funcionalidades pendientes.
- [`docs/COBERTURA.md`](docs/COBERTURA.md) — Documento de cobertura de testing:
  entorno, alcance, inventario de pruebas, uso de mocks y resultados.
- [`docs/Manual_Usuario_AquaChile.docx`](docs/Manual_Usuario_AquaChile.docx) —
  Manual de usuario.

## Capturas

### Inicio de sesión
![Inicio de sesión](docs/capturas/login.png)

### Dashboard
![Dashboard](docs/capturas/dashboard.png)

### Candidatos
![Candidatos](docs/capturas/candidatos.png)

### Nueva solicitud
![Nueva solicitud](docs/capturas/solicitar.png)

### Detalle de la solicitud
![Detalle](docs/capturas/detalle.png)

### Informes
![Informes](docs/capturas/informes.png)

### Carpeta generada en Google Drive
![Carpeta en Drive](docs/capturas/drive.png)

### Pruebas unitarias
![Pruebas](docs/capturas/pruebas.png)

## Consideraciones

- Todos los datos del proyecto son ficticios. No se utilizan nombres, RUT,
  teléfonos, correos ni currículums reales de candidatos o trabajadores de
  AquaChile.
- Ninguna credencial se versiona en el repositorio. `api/.env.example` documenta
  las variables necesarias, vacías.
- Los informes redactados con apoyo de inteligencia artificial son borradores:
  ninguno se publica sin revisión y aprobación de la profesional evaluadora, y
  cada documento declara su origen.
- Este MVP es un prototipo académico. No constituye un sistema productivo ni una
  herramienta oficial de reclutamiento de la empresa.