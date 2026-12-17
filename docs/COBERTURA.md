# Documento de cobertura de testing

**Proyecto:** Sistema web de gestión de evaluaciones psicolaborales — AquaChile
**Asignatura:** DSY1104 Desarrollo Full Stack II · Vinculación con el Medio
**Equipo:** Valentina Santana · Nicol González
**Repositorio:** github.com/valeFSG/Proyecto-AquaChile

---

## 1. Propósito

Este documento declara el alcance de las pruebas automatizadas del proyecto:
qué se prueba, con qué herramientas, con qué criterio se decidió qué cubrir, y
qué quedó deliberadamente fuera.

## 2. Entorno de pruebas

| Elemento | Frontend | Backend |
|---|---|---|
| Runner | Vitest | Vitest |
| Librería de pruebas | React Testing Library | Supertest |
| Entorno | jsdom | Node |
| Configuración | `psicolab/vite.config.js` | `api/vitest.config.js` |
| Archivo de setup | `psicolab/src/test/setup.js` | — |
| Comando | `npx vitest run` | `npm test` |
| Cobertura | `npm run coverage` | `npx vitest run --coverage` |

El setup de frontend carga `@testing-library/jest-dom`, que agrega los
matchers de DOM (`toBeInTheDocument`, `toHaveAttribute`).

### Por qué Vitest y no Jasmine con Karma

La rúbrica nombra Jasmine y Karma. Se usó Vitest con React Testing Library por
tres razones técnicas:

1. **Karma está descontinuado** desde abril de 2023, por decisión del equipo de
   Angular que lo mantenía.
2. **Vitest reutiliza la configuración de Vite** del proyecto. Karma exigiría
   mantener una cadena de compilación paralela para las pruebas.
3. **React Testing Library es el estándar para componentes React**, y su API de
   consultas por rol y texto accesible es la misma independiente del runner.

Los conceptos evaluados son los mismos: configuración del entorno, escritura de
pruebas unitarias, uso de dobles de prueba y análisis de cobertura.

## 3. Criterio de alcance

No se busca cobertura total, sino cubrir donde un error pasa inadvertido:

- **Lógica pura** (`lib/`): transformaciones de datos sin interfaz. Un error acá
  no se ve en pantalla hasta que rompe otra cosa.
- **Validaciones de formulario**: es donde el usuario escribe y donde un dato
  malo entra al sistema.
- **Flujos con estado y llamadas asíncronas**: redactar, corregir y subir el
  informe; agendar y reprogramar la entrevista; postular a una oferta. Son los
  que tienen más caminos posibles.
- **Reglas de negocio del API**: permisos por rol, frontera entre lo público y
  lo privado, validación de etapas, categorías y modalidades, transiciones de
  estado de las ofertas, y obligatoriedad de la justificación.
- **Degradación ante fallos externos**: que la operación principal se complete
  aunque Drive, Calendar, el correo o la IA fallen.

Quedan fuera las páginas (`pages/`), que son capas delgadas de composición sin
lógica propia, y los módulos de datos estáticos (`data/`).

## 4. Inventario de pruebas

### Frontend — 63 pruebas en 12 archivos

| Archivo | Pruebas | Qué verifica |
|---|---|---|
| `lib/valoracion.test.js` | 4 | Promedio de los niveles por competencia: caso normal, todos destacados, niveles faltantes y sin ninguno |
| `lib/carpeta.test.js` | 4 | Normalización de nombres a minúsculas sin tildes y armado de la carpeta con el CV y las plantillas de la familia |
| `lib/indicadores.test.js` | 8 | Cálculo de los indicadores del tablero: conteos por etapa, promedios, casos sin datos y división por cero |
| `lib/ofertas.test.js` | 4 | Filtros del portal por área, modalidad y ubicación, y combinación de varios filtros a la vez |
| `components/FichaCandidato.test.jsx` | 2 | Render del candidato, cargo y tipo; y que el clic propague `onAbrir` |
| `components/FormularioSolicitud.test.jsx` | 6 | Errores al enviar vacío, que no llame a `onCrear` con errores, el envío válido, los campos condicionales del movimiento interno, y el correo que se arma desde el nombre y deja de seguirlo al escribirse a mano |
| `components/FormularioOferta.test.jsx` | 3 | Validación de los campos obligatorios de la oferta, rechazo de una modalidad vacía y envío válido |
| `components/FormularioPostulacion.test.jsx` | 4 | Campos obligatorios del postulante, validación del correo, exigencia del CV en PDF y envío correcto |
| `components/DetalleSolicitud.test.jsx` | 14 | Estado sin carpeta, enlace a Drive, enlace al evento, formulario de entrevista antes de agendar, avance directo en otras etapas, descarte, la justificación obligatoria de los niveles negativos, y la edición de datos: botón oculto sin permiso, validaciones, guardado separado de candidato y solicitud, datos del movimiento interno, error del servidor y cancelación |
| `components/InformeIA.test.jsx` | 6 | Estado sin notas, borrador editable, que suba el texto corregido y no el original, los dos caminos de error, y el enlace al informe ya subido |
| `services/ofertasPrueba.test.js` | 5 | Construcción de las peticiones de ofertas y postulaciones, y manejo de las respuestas de error |
| `services/peticion.test.js` | 3 | Que el token viaje en el encabezado `Authorization`, que un 401 cierre la sesión, y que la dirección base se tome de `VITE_API_URL` |

### Backend — 89 pruebas en `api/index.test.js`

| Grupo | Pruebas | Qué verifica |
|---|---|---|
| Login y token | 4 | Token con contraseña correcta, rechazo de contraseña incorrecta, de petición sin token y de token falsificado |
| Login, casos que faltaban | 1 | Exigencia del correo y la contraseña |
| Permisos por rol | 3 | Jefatura no crea solicitudes, Evaluador no edita datos, Analista no registra evaluación |
| POST /api/solicitudes | 4 | Campos obligatorios, correo inválido, área y cargo para internos, y que la solicitud se cree aunque Drive falle |
| Recursos inexistentes | 3 | 404 al editar, mover y evaluar registros que no existen |
| PATCH /api/solicitudes/:id | 4 | Etapa y categoría inválidas, competencia negativa sin justificación, y limpieza de justificaciones en niveles positivos |
| Informe en Drive | 3 | Bloqueo antes de realizar la entrevista, subida con guardado del enlace, y rechazo al Analista |
| Evaluadores y entrevista | 3 | Listado de profesionales evaluadores, rechazo de un entrevistador que no lo es, y agendamiento válido |
| Portal público de ofertas | 7 | Listado sin token, paso de los filtros al repositorio, ocultamiento de las no publicadas, campos obligatorios para postular, código de seguimiento, rechazo de una segunda postulación a la misma oferta, y que la consulta pública no exponga el CV ni la carpeta |
| Portal público, camino completo | 6 | Detalle de una oferta publicada, CV guardado en carpeta privada con aviso por correo, registro de la postulación aunque Drive o el correo fallen, rechazo de un CV que no es PDF, y 404 ante un código inexistente |
| Gestión de ofertas | 9 | Exigencia de sesión, Jefatura sin permiso para crear, modalidad inválida, creación en borrador a nombre de quien la crea, publicación, bloqueo de reapertura y edición de una oferta cerrada, borrado solo en borrador, y estado de postulación inválido |
| Ofertas, caminos que faltaban | 13 | Filtro por estado, detalle, 404 en consulta, edición de una publicada, modalidad inválida al editar, 404 al editar, estado inexistente, 404 al cambiar estado, borrado de un borrador, 404 al borrar, listado de postulaciones, derivación a evaluación y 404 al actualizar una postulación |
| Candidatos y solicitudes, caminos completos | 8 | Listados, correo sin arroba al editar, renombrado de la carpeta de Drive al cambiar el nombre, actualización aunque Drive no pueda renombrar, creación con carpeta y aviso por correo, creación aunque el correo falle, y guardado de competencias |
| Subida del CV | 4 | Exigencia del archivo, 404 si la solicitud no existe, 409 si no tiene carpeta, y subida correcta |
| Entrevista con Calendar y Meet | 3 | Guardado del enlace de Meet, agendamiento sin enlaces si el calendario falla, y 404 si la solicitud no existe |
| Reprogramar la entrevista | 3 | Que mueva el evento existente en vez de crear uno nuevo, que conserve la sala de Meet, y que no pierda los enlaces guardados si el calendario falla |
| Borrador de informe con IA | 5 | Aviso si la IA no está configurada, 404 si la solicitud no existe, bloqueo antes de la entrevista, entrega del borrador, y 502 si el modelo falla |
| Informe revisado en Drive | 4 | Rechazo de un informe vacío, 404, 409 sin carpeta, y 502 si Drive falla al subir |
| Manejo de errores | 2 | Traducción del correo duplicado de la base a un 409, y 500 ante un error inesperado sin botar el servidor |

## 5. Uso de dobles de prueba

**Frontend.** Los componentes reciben sus dependencias por props, así que las
pruebas inyectan funciones simuladas con `vi.fn()`. Para los flujos asíncronos
se usa `mockResolvedValue` y `mockRejectedValue`, lo que permite probar el
camino de error sin provocar un fallo real:

```js
const onSubir = vi.fn().mockRejectedValue(new Error('La solicitud no tiene carpeta.'))
```

**Backend.** Ninguna prueba sale a internet ni a la base de datos. Se simulan
con `vi.mock` los dos repositorios, Google Drive, Google Calendar, Resend, el
servicio de IA y el armado del informe (`informe.js`). Las pruebas verifican el
comportamiento del API, no el de los servicios externos.

Cada integración expone además una función que indica si está configurada
(`driveActivo()`, `correoActivo()`, `calendarioActivo()`, `llmActivo()`). En las
pruebas esas funciones son `vi.fn(() => false)` y se reinician en un
`beforeEach`, de modo que cada prueba decide si el servicio está encendido o
apagado. Eso permite cubrir los dos caminos del mismo endpoint: el que usa la
integración y el que sigue adelante sin ella.

## 6. Resultados

```
Frontend   63 pruebas · 12 archivos · todas pasan
Backend    89 pruebas ·  1 archivo  · todas pasan
Total     152 pruebas
```

### Cobertura del frontend

```
Statements   91.63%  (449/490)
Branches     82.30%  (386/469)
Functions    93.33%  (126/135)
Lines        92.96%  (383/412)
```

| Archivo | Statements | Branches | Lines |
|---|---|---|---|
| `indicadores.js` | 100% | 94.33% | 100% |
| `ofertas.js` | 100% | 90% | 100% |
| `carpeta.js` | 100% | 50% | 100% |
| `InformeIA.jsx` | 100% | 95.83% | 100% |
| `FichaCandidato.jsx` | 100% | 50% | 100% |
| `FormularioPostulacion.jsx` | 93.47% | 89.18% | 100% |
| `ofertasPrueba.js` | 93.47% | 91.42% | 100% |
| `FormularioOferta.jsx` | 93.33% | 79.59% | 96.96% |
| `FormularioSolicitud.jsx` | 90% | 83.33% | 91.83% |
| `peticion.js` | 87.50% | 80% | 100% |
| `almacenSesion.js` | 85.71% | 100% | 85.71% |
| `DetalleSolicitud.jsx` | 84.34% | 75.60% | 83.17% |
| `FormularioEntrevista.jsx` | 77.27% | 71.87% | 76.19% |

**Nota metodológica:** la cobertura se reporta sobre los módulos que las pruebas
ejercitan. Las páginas y los módulos de datos no aparecen en el informe porque
ninguna prueba los importa, de acuerdo con el criterio de alcance de la
sección 3.

### Cobertura del API

```
Statements   92.60%  (288/311)
Branches     86.57%  (187/216)
Functions    93.47%  (43/46)
Lines        94.11%  (272/289)
```

| Archivo | Statements | Branches | Lines |
|---|---|---|---|
| `permisos.js` | 100% | 50% | 100% |
| `seguridad.js` | 96.42% | 87.50% | 100% |
| `index.js` | 92.99% | 87.84% | 93.44% |
| `competencias.js` | 81.81% | 76.47% | 94.11% |

**Nota metodológica:** se midió solo sobre los módulos con lógica propia del API
(endpoints, seguridad, permisos y validación de competencias), definidos en
`api/vitest.config.js`. Los repositorios de base de datos y los servicios
externos no se incluyen porque en las pruebas van simulados: medirlos daría 0%
sin aportar información.

### Evolución

La cobertura del API subió de 63,35% a 94,11% de líneas al agregar 68 pruebas
entre la Evaluación Parcial 3 y el Examen Final Transversal, cubriendo el portal
público, la gestión de ofertas, la reprogramación de entrevistas, los listados,
la subida del CV y el manejador de errores.

## 7. Brechas conocidas

- **`FormularioEntrevista.jsx` (76,19% de líneas)** es el más bajo del proyecto.
  Lo que queda sin cubrir son ramas de validación de campos vacíos y el camino
  de reprogramación cuando llegan valores iniciales incompletos.
- **`DetalleSolicitud.jsx` (83,17%)** es el componente más grande del proyecto y
  concentra la ficha completa: edición de datos, evaluación por competencias,
  entrevista, reprogramación e informe. Lo que queda sin cubrir son mensajes de
  validación secundarios (cargo vacío, evaluación sin categoría, fecha o nivel)
  y el error del servidor al guardar la evaluación.
- **`carpeta.js` y `FichaCandidato.jsx`** muestran 50% de ramas pese a tener
  100% de líneas: son ramas de valores opcionales que no cambian el resultado
  visible.
- **`api/index.js` (93,44%)** tiene sin cubrir el bloque de arranque del
  servidor, que no se ejecuta durante las pruebas porque el módulo exporta la
  aplicación de Express y es Supertest quien la levanta. Se decidió no excluirlo
  de la medición: dejarlo contado da una cifra más honesta que configurar el
  reporte para ignorarlo.
- **`competencias.js` (76,47% de ramas)** tiene sin cubrir combinaciones de
  niveles que no cambian el resultado del cálculo.

## 8. Hallazgos de las pruebas

Las pruebas de `InformeIA.jsx` detectaron un defecto real antes de llegar a
producción: al borrar el contenido del borrador para reescribirlo, el cuadro de
texto desaparecía y obligaba a regenerar el informe. El componente decidía qué
mostrar según si el texto tenía contenido. Se corrigió separando el estado
"existe un borrador" del contenido del borrador.

Las pruebas de reprogramación obligaron a separar dos casos que al principio
estaban mezclados: agendar por primera vez y mover una entrevista ya agendada.
La prueba "conserva la sala de Meet al reprogramar" falló hasta que el endpoint
dejó de crear un evento nuevo y pasó a actualizar el existente a partir del
identificador guardado en la base.

Las pruebas de los avisos por correo mostraron que los dos envíos de una
postulación compartían un mismo `try/catch`: si el primero fallaba, el segundo
no llegaba a ejecutarse. Se separaron en dos bloques independientes.

## 9. Cómo reproducir

```bash
# Frontend
cd psicolab
npm install
npx vitest run
npm run coverage

# Backend
cd api
npm install
npm test
npx vitest run --coverage
```