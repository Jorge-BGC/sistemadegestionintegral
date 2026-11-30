# Sistema de Gestión Integral — Documentación técnica

> Documento de referencia para desarrollo, operación y auditoría.
> Se actualiza con cada cambio del sistema (ver [Historial de cambios](#16-historial-de-cambios)).
>
> **Última actualización:** 2026-11-30

## Contenido

1. [Propósito y alcance](#1-propósito-y-alcance)
2. [Módulos del sistema](#2-módulos-del-sistema)
3. [Tecnologías utilizadas](#3-tecnologías-utilizadas)
4. [Arquitectura](#4-arquitectura)
5. [Estructura de carpetas](#5-estructura-de-carpetas)
6. [Navegación](#6-navegación)
7. [Modelo de datos](#7-modelo-de-datos)
8. [Reglas de cálculo y colores](#8-reglas-de-cálculo-y-colores)
9. [Seguridad y control de acceso](#9-seguridad-y-control-de-acceso)
10. [Flujo de borrador y publicación](#10-flujo-de-borrador-y-publicación)
11. [Migraciones de base de datos](#11-migraciones-de-base-de-datos)
12. [Datos de prueba](#12-datos-de-prueba)
13. [Configuración, despliegue y operación](#13-configuración-despliegue-y-operación)
14. [Procedimientos frecuentes](#14-procedimientos-frecuentes)
15. [Verificación y control de calidad](#15-verificación-y-control-de-calidad)
16. [Historial de cambios](#16-historial-de-cambios)
17. [Observaciones y pendientes](#17-observaciones-y-pendientes)

---

## 1. Propósito y alcance

Aplicación web para administrar las matrices del Sistema de Gestión Integral (SGI) de la planta:

- **Matriz de Riesgos** por proceso.
- **Evaluación de Oportunidades** por proceso.
- **Matriz de Aspectos e Impactos Ambientales** por área.
- **Política Integral**, **Misión, Visión y Valores** y **Partes Interesadas:** el documento vigente de cada uno (imagen o PDF).
- **Certificados:** ISO 14001 2015 e ISO 9001 2015, cada uno en Inglés, Español y Portugués (imagen o PDF).

Cada matriz tiene una **tabla editable** (para editores autorizados) y un panel de **Información Visual** con indicadores y gráficas.

**Quién la usa:**

| Perfil | Qué puede hacer | Cómo entra |
|---|---|---|
| Visitante (consulta) | Ver tablas y paneles con la información **publicada**. No puede crear, editar ni borrar. | Abre la dirección del sitio. No hay inicio de sesión. |
| Editor autorizado | Crear, editar y borrar registros en un **borrador**; publicar los cambios para que los vean los visitantes. | Abre `sitio/#editar` e inicia sesión con correo y contraseña. |

---

## 2. Módulos del sistema

### 2.1 Matriz de Riesgos

Una matriz por proceso. Todas comparten la misma estructura; cambia el proceso (fijo) y el catálogo de actividades.

| Botón | Proceso (en `procesos_riesgos`) | Catálogo de actividades |
|---|---|---|
| Manufactura EPS | Manufactura EPS | `actividad_riesgos_meps` |
| Entrega de Producto al Cliente | Entrega de Producto al Cliente | `actividad_riesgos_epc` |
| Desarrollo Tecnológico | Desarrollo Tecnológico | `actividad_riesgos_dt` |
| Programación de la Cadena | Programación de la Cadena | `actividad_riesgos_pc` |
| Comercialización EPS | Comercialización EPS | `actividad_riesgos_ceps` |
| Generación de Valor Clientes | Generación de Valor Clientes | `actividad_riesgo_gvc` |
| TI | TI | `actividad_riesgos_ti` |
| Admon Proyectos | Admon Proyectos | `actividad_riesgo_ap` |
| Mantenimiento | Mantenimiento | `actividad_riesgos_m` |
| Cadena de Suministro | **Cadena Suministro** (sin "de") | `actividad_riesgos_cs` |
| Capital Humano | Capital Humano | `actividad_riesgos_ch` |
| Administración Financiera | Administración Financiera | `actividad_riesgos_af` |
| MASH | MASH | `actividad_riesgos_mash` |
| Gestión de Calidad | Gestión de Calidad | `actividad_riesgos_gc` |
| Sustentabilidad & ESG | Sustentabilidad & ESG | `actividad_riesgos_sesg` |

Configuración en `src/config/matricesRiesgos.ts`.

**Columnas del dashboard**, en orden:

| Grupo | Columnas |
|---|---|
| Evento | N., Proceso, Fecha de incorporación, Tipo de riesgo |
| Identificación de riesgos | Fuente / Actividad, Evento / Riesgo, Causa, Consecuencia / Impacto, Control |
| Análisis de riesgo | S (severidad), P (probabilidad) |
| Valoración de riesgo | Nivel de riesgo (calculado) |
| Tratamiento de Riesgo | Folio (acciones), Efectividad en el Periodo, Recurrencia |

**Comportamiento de los campos:**

- **Proceso:** se llena solo con el proceso de la matriz y no se puede cambiar.
- **Fecha de incorporación:** muestra "NA" hasta que se elige una fecha.
- **Campos con sugerencias del catálogo** (se pueden escribir libremente): Fuente/Actividad, Causa y Consecuencia.
- **Control:** se escribe separando con comas y se muestra como lista.
- **S y P:** tienen un botón "i" que abre la tabla de niveles con su descripción.
- **P automática:** si el riesgo tiene ocurrencias, la probabilidad la calcula la base de datos (sección 8.5): queda en 5 mientras sus **acciones estén abiertas** y, desde que se validan cerradas, baja sola con el tiempo. En la tabla aparece como "Automática · ocurrió dd/mm/aaaa · acciones abiertas" o "Automática · acciones cerradas dd/mm/aaaa" y no se puede cambiar a mano. Si se quitan las ocurrencias, vuelve sola a la probabilidad capturada a mano.
- **Folio (acciones):** muestra el folio y, si tiene uno (distinto de NA), el estado de sus acciones: "Acciones abiertas" o "Cerradas el dd/mm/aaaa" (visible para todos). Con acciones abiertas, los editores ven **"¿Cerrar acciones?"** con una casilla a la derecha; al marcarla se pide confirmación ("Esta acción validará que las acciones del folio X han sido cerradas…", Aceptar / Cancelar). Al aceptar, ese día es el día 1 desde el que baja la probabilidad (función `cerrar_acciones_riesgo`). Sin folio no se pueden cerrar.
- **Efectividad en el Periodo:** Efectivo / No Efectivo / En Proceso. Cambia sola (sección 8.7):
  - al cambiar el folio → "En Proceso";
  - cuando la probabilidad automática baja de 5 (a 4, un mes después del cierre de acciones) → "Efectivo";
  - con cada ocurrencia nueva → "No Efectivo" si el riesgo ya tenía folio (las acciones no lo evitaron) o "En Proceso" si no tenía (NA).
- **Pendientes (solo editores):** arriba de la tabla aparece la lista "Pendientes" con un renglón "Actualizar las Acciones y el Folio del Riesgo N. x" por cada riesgo del proceso que se materializó y necesita acciones, con el motivo (por ejemplo "Se materializó el aspecto ambiental N. 137 (20/11/2026)"). Se marcan como hechos solos al cambiar el folio del riesgo (en la fila o en "¿Se materializó?"). El modo lectura no los ve.
- **Recurrencia:** contador de las veces que se ha materializado el riesgo (empieza en 0). Suma todas sus ocurrencias:
  1. las registradas directamente en el riesgo con "¿Se materializó?" (casilla a la derecha de la pregunta, modal con fecha, nota y **Folio de Acciones** opcional, solo editores). Un folio nuevo se guarda en la columna Folio (efectividad "En Proceso", sin pendiente); vacío o igual al actual, deja el pendiente y la efectividad según la sección 8.7;
  2. las materializaciones de los aspectos ambientales relacionados con el riesgo;
  3. los aspectos relacionados "porque ya se materializó" (cada relación suma 1; criterio confirmado el 2026-11-26).
  - "N veces" abre un **modal** con el registro (fecha, nota, quién lo capturó y, si viene de un aspecto, de cuál), con letra más grande para leerlo cómodo. Solo las directas se borran desde aquí (las de aspectos, en la matriz de aspectos).
  - Las directas también son fuente de ocurrencia: suben la P (sección 8.5) y, al borrarlas, se recalcula.

### 2.2 Evaluación de Oportunidades

Una tabla (`oportunidades`) dividida **por proceso**, como la Matriz de Riesgos: el menú tiene los **mismos 15 botones** que la Matriz de Riesgos (se derivan de `MATRICES_RIESGOS`) e **Información Visual**. Cada dashboard muestra solo las oportunidades de su proceso y las filas nuevas ya traen ese proceso.

**Columnas:**

- N.
- Proceso (fijo: el del dashboard, con el nombre de la matriz de riesgos, p. ej. "TI").
- Enfoque (catálogo `tipo`).
- Fecha de Incorporación.
- Antecedentes.
- Origen (sugerencias de `origen_eo`).
- Riesgo y/o Aspecto Relacionado: se elige en un modal (como Actividad/Evento en aspectos) con los botones **"Relacionar riesgo"** y **"Relacionar aspecto ambiental"**. Solo ofrece riesgos de la matriz de riesgos del mismo proceso y aspectos del área de aspectos cuyo `procesoRiesgos` es ese proceso. Se puede relacionar un riesgo, un aspecto o ambos. **Relacionar no modifica nada** del riesgo ni del aspecto (probabilidad, frecuencia, recurrencia, etc.): solo guarda `riesgo_id` / `aspecto_id`.
- ¿Cuál es la Oportunidad?
- Impacto Positivo Esperado (beneficios, separados por comas).
- I (impacto) y T (tiempo), con botón "i".
- Clasificación (calculada).
- Nivel de viabilidad (calculado).
- Folio asignado ("NA" si aún no se toma).
- Vigencia de OP: **automática**, un año después de la Fecha de Incorporación (NA si no hay fecha). La guarda la base con un *trigger*; en edición se muestra calculada. El 29/02 pasa al 28/02.

Configuración: `src/config/oportunidades.tsx` (`crearModuloOportunidades(proceso, areaAspectos)`) y `src/config/matricesOportunidades.ts` (un módulo por proceso). Componentes: `RelacionOportunidad` (celda), `CampoRelacion` (celda en edición) y `SelectorRelacion` (modal).

### 2.3 Matriz de Aspectos e Impactos Ambientales

Una matriz por área (16). Todas comparten la tabla `aspectos_ambientales`; la columna `area` separa los registros de cada una. El menú tiene un botón por área y, debajo de una línea separadora, **Información Visual**.

| Botón (clave `area`) | Columna Proceso | Actividades | Riesgos relacionables (matriz) |
|---|---|---|---|
| Manufactura de EPS (`meps`) | Lista `procesos_aia_meps` | `actividad_aia_meps` | Manufactura EPS |
| Gestión de Capital Humano (`gch`) | Lista `procesos_aia_gch` | `actividad_aia_gch` | Capital Humano |
| Gestión de Calidad (`gc`) | Fijo: "Gestión de Calidad" | `actividad_aia_gc` | Gestión de Calidad |
| Entrega de Producto al Cliente (`epc`) | Lista `procesos_aia_epc` | `actividad_aia_epc` | Entrega de Producto al Cliente |
| Programación de la Cadena Productiva (`pcp`) | Interruptor Altamira / CDMX | `actividad_aia_pcp` | Programación de la Cadena |
| Comercialización de EPS (`ceps`) | Fijo: "Comercialización de Poliestireno expandible (CDMX)" | `actividad_aia_ceps` | Comercialización EPS |
| Administración Financiera (`af`) | Interruptor Altamira / CDMX | `actividad_aia_af` | Administración Financiera |
| MASH (`mash`) | Lista `procesos_aia_mash` | `actividad_aia_mash` | MASH |
| Desarrollo Tecnológico (`dt`) | Lista `procesos_aia_dt` | `actividad_aia_dt` | Desarrollo Tecnológico |
| Admon Proyectos (`ap`) | Fijo: "Proyectos (Altamira)" | `actividad_aia_ap` | Admon Proyectos |
| Cadena de Suministro (`cs`) | Lista `procesos_aia_cs` | `actividad_aia_cs` | Cadena Suministro |
| Mantenimiento (`m`) | Fijo: "Mantenimiento" | `actividad_aia_m` | Mantenimiento |
| TI (`ti`) | Interruptor Altamira / CDMX | `actividad_aia_ti` | TI |
| Sustentabilidad & ESG (`sesg`) | Fijo: "Sustentabilidad & ESG (CDMX)" | `actividad_aia_sesg` | Sustentabilidad & ESG |
| Generación de Valor a Clientes (`gvc`) | Interruptor Altamira / CDMX | `actividad_aia_gvc` | Generación de Valor Clientes |
| Servicios Generales (`sg`) | Interruptor "Todos los procesos" Altamira / CDMX | `actividad_aia_sg` | — (sin matriz de riesgos: no se ofrece "Relacionar riesgo") |

Configuración en `src/config/aspectos.tsx`. La columna Proceso se llena de tres formas posibles:

- **`tabla`**: lista desplegable de una tabla de procesos.
- **`fijo`**: ya viene puesto y no se cambia.
- **`opciones`**: interruptor entre pocos valores; el primero viene elegido.

**Columnas del dashboard:**

| Grupo | Columnas |
|---|---|
| Identificación | N., Proceso, Actividad/Evento, Estado del proceso (normal/anormal/emergencia), Aspecto ambiental (causa), ¿Real o potencial?, Impacto ambiental (consecuencia), Tipo de impacto (benéfico/adverso) |
| Análisis | F (frecuencia), S (severidad), Significancia (calculada) |
| Tratamiento | Controles operacionales (lista por comas), Folio (NA por defecto), Efectividad |

**Reglas de llenado:**

- **N. y materializaciones:** debajo del número del aspecto aparece "¿Se materializó?" con una casilla a la derecha (solo para editores).
  - Cada clic abre un modal para registrar una materialización: fecha (hoy por defecto, sin fechas futuras) y una nota opcional.
  - La casilla se ve marcada solo mientras se confirma; al registrar (o cancelar) vuelve a quedar vacía, para indicar que se puede usar otra vez. Cada clic registra una materialización nueva.
  - El botón "N veces" abre un **modal** con el registro (fecha, nota y quién lo capturó). Todos lo ven; los editores pueden borrar un registro, con confirmación.
  - Al registrar una materialización no se abre la lista: aparece abajo al centro un aviso breve "Se registró la materialización del dd/mm/aaaa." que se va solo a los 4 segundos (lo mismo en riesgos).
  - Las materializaciones calculan la **F automática** (sección 8.6). Si el aspecto nunca se ha materializado, F es la que se capturó a mano.
  - Si el aspecto tiene riesgo relacionado, registrar una materialización cuenta como ocurrencia de ese riesgo en esa fecha (sección 8.5); borrarla la quita y la probabilidad se recalcula. El modal lo advierte.
- **Actividad/Evento** no se escribe a mano. El botón de lista abre un modal con dos selectores:
  1. Actividad principal, sin repetidos.
  2. Subactividad, solo las de esa principal.
  - Con ambos elegidos aparece **"Relacionar riesgo"** (opcional), que ofrece solo los riesgos de la matriz de riesgos del área.
  - **¿Cómo se relaciona?** Al elegir el riesgo hay que indicar si la relación es **preventiva** (no cambia la probabilidad del riesgo) o **porque ya se materializó** (cuenta como ocurrencia hoy: la probabilidad pasa a 5 y luego baja sola; sección 8.5). Confirmar se habilita hasta elegirlo, y el modal avisa el efecto. En el modal "Se relaciona con este riesgo" se muestra el tipo y, si es materializado, desde cuándo. Si la relación es preventiva pero el aspecto ya tiene materializaciones, no se muestra el aviso "no cambia la probabilidad" (en ninguno de los dos modales), porque esas materializaciones sí cuentan como ocurrencia.
  - En la tabla se muestra **Principal**: sub. Si hay riesgo relacionado, un botón "i" abre "Se relaciona con este riesgo" con su número y nombre.
- **Aspecto ambiental:** se elige de `aspecto_aia`, agrupado en Adversos y Benéficos.
  - El **Tipo de impacto se llena solo** con el tipo del aspecto elegido.
  - **Impacto ambiental** solo ofrece impactos de ese mismo tipo y queda deshabilitado mientras no haya aspecto.
  - Si se cambia a un aspecto de otro tipo, el impacto incompatible se limpia.

### 2.4 Paneles de Información Visual

| Panel | Componente | Filtro | Contenido |
|---|---|---|---|
| Matriz de Riesgos | `InformacionRiesgos` | Proceso | Indicadores (registrados, requieren atención = Extremo+Alto, controles efectivos, sin evaluar); mapa de calor S×P; distribución por nivel; riesgos por proceso; efectividad de controles; "Riesgos prioritarios": los 8 más recurrentes (solo riesgos materializados al menos una vez, de mayor a menor recurrencia y, en empate, el de nivel más grave; no se rellena con otros). |
| Aspectos Ambientales | `InformacionAspectos` | Área | Indicadores (registrados, significativos = valor F × S de 9 a 16, benéficos vs adversos, relacionados con un riesgo); aspectos por área con su desglose de significancia; perfil (tipo de impacto, estado del proceso, efectividad); aspectos más frecuentes; 8 más significativos. |
| Oportunidades | `InformacionOportunidades` | Proceso (los 15 de la Matriz de Riesgos) | Indicadores (registradas en cuántos procesos y beneficios, conviene abordar = Prioritaria+Destacada, tomadas = con folio, vigencia por atender); matriz Impacto×Tiempo; nivel de viabilidad; viabilidad por proceso (solo con "Todos"; clic filtra); viabilidad por enfoque; por origen; seguimiento (folio y vigencia); 8 oportunidades por abordar (columna Proceso solo con "Todos"). |

**Reglas comunes:**

- **Qué datos muestran:** el visitante ve lo **publicado**; el editor ve su **borrador**, y el panel lo indica con una etiqueta.
- **Filtrar con clic:** al hacer clic en el nombre de un proceso, área o enfoque en las barras apiladas, todo el panel se filtra por ese valor.
- **Colores de nivel:** las gráficas usan los colores oficiales de cada matriz (sección 8).
- **Colores de estado:** efectividad, vigencia y tipo de impacto usan colores validados para daltonismo y siempre van con su etiqueta y su cifra; el color nunca es la única pista.
- **Carga:** cada panel se descarga solo cuando alguien lo abre (carga diferida con `React.lazy`).
- **"Por vencer" en Oportunidades:** cuenta las que vencen en 30 días o menos (`DIAS_AVISO` en `src/utils/resumenOportunidades.ts`).

---

### 2.5 Documentos: Política Integral, Misión, Visión y Valores, Partes Interesadas y Certificados

Botones **Política Integral**, **Misión, Visión y Valores**, **Partes Interesadas** y **Certificados** en la portada. Todas las pantallas de documento funcionan igual: cada una muestra un solo archivo, una imagen (PNG, JPG, WEBP, GIF) o un PDF de hasta 20 MB.

- **Certificados** abre un menú con **ISO 14001 2015** e **ISO 9001 2015**; cada norma abre otro con **Inglés**, **Español** y **Portugués**; cada idioma es una pantalla de documento (título "ISO 14001 2015 · Español"). "Volver" regresa al menú anterior.

- **Modo lectura:** ve el archivo **publicado**. La imagen se muestra completa; el PDF, en un visor dentro de la página. Ambos con "Abrir en otra pestaña". Si no hay nada publicado: "La Política Integral todavía no se ha publicado."
- **Editores:** botón **Agregar archivo** (o **Reemplazar archivo** si ya hay uno) y **Quitar** (con confirmación). Ven el archivo del borrador, quién lo subió y cuándo. El cambio llega al modo lectura con **Publicar Cambios**, como el resto del sistema.
- **Validación:** el selector solo ofrece esos formatos; la app rechaza otros tipos o archivos de más de 20 MB con un mensaje, y el bucket de Storage vuelve a validar tipo y tamaño.
- **Piezas:** un solo componente, `DocumentoArchivo`, y un servicio, `src/services/documentos.ts`, para todos. Cada documento se define en `src/config/documentos.ts` (título, tabla, bucket, a qué menú regresa y, si la tabla guarda varios, su `fila`). Normas e idiomas de los certificados: `NORMAS` e `IDIOMAS` en ese mismo archivo. Migraciones `20261128000000_politica_integral` y `20261128010000_mision_vision_valores` (sección 7.3).
- **Agregar otro documento igual:** una entrada en `src/config/documentos.ts` y una migración como `20261128010000` (tablas, bucket, políticas y agregar la tabla a `publicar_cambios()` y `hay_cambios_sin_publicar()`).

## 3. Tecnologías utilizadas

| Herramienta | Versión | Para qué se usa |
|---|---|---|
| **React** | ^19.2.8 | Interfaz de usuario por componentes. |
| **React DOM** | ^19.2.8 | Dibuja los componentes en el navegador. |
| **TypeScript** | ~6.0.2 | Tipado estático del código. Configuración estricta (`noUnusedLocals`, `verbatimModuleSyntax`, `erasableSyntaxOnly`). |
| **Vite** | ^8.2.2 | Servidor de desarrollo y empaquetado para producción. |
| **@vitejs/plugin-react** | ^6.1.0 | Soporte de React/JSX en Vite. |
| **Supabase** (`@supabase/supabase-js`) | ^2.118.0 | Base de datos PostgreSQL alojada, API REST automática (PostgREST), autenticación de usuarios y control de acceso por filas (RLS). |
| **PostgreSQL** (vía Supabase) | Versión del proyecto Supabase | Almacenamiento de catálogos y registros; funciones `es_editor`, `publicar_cambios`, `hay_cambios_sin_publicar`. |
| **Oxlint** | ^1.79.0 | Revisión estática del código (reglas de React, TypeScript y Oxc; `.oxlintrc.json`). |
| **@types/node, @types/react, @types/react-dom** | ^24 / ^19 | Definiciones de tipos para TypeScript. |
| **Node.js** | 26.x (instalado en `%LOCALAPPDATA%\Programs\nodejs`) | Ejecutar npm, Vite y scripts. |
| **Git / GitHub** | — | Control de versiones. Remoto: `sistemadegestionintegral` → `github.com/Jorge-BGC/sistemadegestionintegral`. |
| **Vercel** | — | Hospedaje del sitio publicado. |
| **Microsoft Edge (headless)** | — | Solo para pruebas: abrir la app sin ventana, tomar capturas y verificar comportamiento. No forma parte de la app. |
| **PGlite** (`@electric-sql/pglite`) | 0.2.17 | Solo para pruebas: PostgreSQL real dentro de Node para ejecutar las migraciones y probar triggers y funciones sin tocar Supabase. Se instala en la carpeta de pruebas, no en el proyecto. |

**Sin dependencias adicionales.** No se usan librerías de gráficas, de componentes ni de estilos: las gráficas son HTML/CSS propios, y los estilos son CSS por componente con variables de tema. Así se reduce la superficie de dependencias de terceros.

---

## 4. Arquitectura

### 4.1 Principios

- **Un componente por carpeta**, con su `.tsx` y su `.css` propio (`src/components/<Nombre>/<Nombre>.tsx|css`). `App.tsx` solo compone pantallas.
- **Capas separadas:**

| Capa | Carpeta | Responsabilidad |
|---|---|---|
| Presentación | `components/` | Componentes visuales sin acceso directo a datos (salvo los paneles, que piden datos a `services/`). |
| Configuración | `config/` | Qué columnas tiene cada dashboard, cómo se ve y edita cada una, y qué áreas/procesos existen. |
| Estado | `hooks/` | Lógica de estado reutilizable: registros, sesión, publicación. |
| Acceso a datos | `services/` | Todas las llamadas a Supabase. |
| Tipos | `types/` | Tipos de TypeScript compartidos. |
| Utilidades | `utils/` | Funciones puras: cálculos de nivel, conversiones de formulario, resúmenes para gráficas, fechas. |

### 4.2 Módulo genérico de registros

Los tres tipos de dashboard (riesgos, oportunidades, aspectos) usan los **mismos componentes** (`PanelRegistros`, `TablaRegistros`, `FilaRegistro`, `FilaEdicion`) y el **mismo hook** (`useRegistros`). Cada uno se describe con un objeto `Modulo<R, I, B, C>` (`src/types/registros.ts`):

- `R` registro guardado, `I` datos que se envían a la base, `B` borrador del formulario (todo texto), `C` catálogos.
- Define: nombre, columnas agrupadas, sugerencias, `cargarCatalogos(publicados)`, `listar(publicados)`, `crear`, `actualizar`, `borrar`, `vacio`, `aBorrador`, `aDatos`, `faltantes` (validación) y el texto de confirmación de borrado.
- Cada columna define `ver(registro, catálogos, contexto)` y `editar(borrador, cambiar, catálogos)`. El contexto (`ContextoFila`) dice si quien mira puede editar y trae `recargar()`, para celdas con acciones propias (como registrar una materialización) que cambian datos en la base.
- Los constructores de campos (`texto`, `fecha`, `seleccion`, `escala`) están en `src/config/campos.tsx`.

Las matrices por proceso o área se crean con fábricas: `crearModuloRiesgos(proceso, tablaActividades)` y `crearModuloAspectos(area)`. Agregar una matriz nueva es una entrada de configuración (sección 14).

### 4.3 Acceso a datos

- `src/services/supabase.ts` crea el cliente con `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`.
- `src/services/registros.ts` — `tablaRegistros(tabla, columnas, filtro)`:
  - `listar(publicados)` lee de `<tabla>` (borrador) o de `<tabla>_publicados`.
  - `filtro` (por ejemplo `{ proceso }` o `{ area }`) se aplica al listar y **se agrega a cada fila nueva**.
- `src/services/catalogos.ts` tiene lectores genéricos:
  - `nombres`: catálogos de una columna.
  - `nombresConTipo`: catálogos con Benéfico/Adverso.
  - `escala`: tablas `valor`/`descripcion`.
  - `matriz`: tabla de dos ejes que devuelve un `Map` con clave `"eje1-eje2"`.
  - `rangos`: tablas "N al M".

### 4.4 Gráficas (Información Visual)

**Componentes genéricos compartidos por los tres paneles:**

| Componente | Qué muestra |
|---|---|
| `PanelVisual` | Esqueleto común: encabezado, filtro, contexto, estados de carga y vacío. |
| `TarjetaIndicador` | Cifra principal de un indicador. |
| `TarjetaGrafica` | Contenedor con título y descripción. |
| `MapaCalor` | Matriz de dos escalas cualquiera. |
| `BarrasNivel` | Una barra por nivel. |
| `NivelesPorGrupo` | Barras apiladas por grupo; con clic opcional para filtrar. |
| `BarraProporcion` | Reparto al 100% con su leyenda. |
| `BarrasConteo` | Ranking de una sola serie. |
| `Leyenda` | Muestras de color con su nombre. |
| `TablaDestacados` | Los registros más relevantes. |

**Cálculos sin React:**

- `src/utils/graficas.ts` tiene lo común: porcentajes, conteo por categoría y segmentos de efectividad.
- `src/utils/resumenRiesgos.ts`, `resumenAspectos.ts` y `resumenOportunidades.ts` tienen lo propio de cada panel.

### 4.5 Interfaz

- **Tema:** variables CSS en `src/index.css`, con tema claro y oscuro automáticos según el sistema operativo (`prefers-color-scheme`).
  - Color principal: verde corporativo `#1e7d43` en claro y `#6cc58a` en oscuro, tomado del logo.
- **Modales:**
  - Usan `<dialog>` nativo montado en `document.body` (`Modal`).
  - Enfocan el elemento marcado con `data-autofocus` o el primer campo.
  - Escape no cancela la fila en edición.
- **Confirmaciones:** son modales propios (`Confirmacion`), nunca `window.confirm`.
  - Las destructivas (borrar) ponen el botón en rojo y el foco en Cancelar.
- **Animaciones:** los botones principales se levantan e iluminan al pasar el cursor. Quien tenga activado "reducir movimiento" en su sistema no ve desplazamientos ni transiciones de desplazamiento (`src/utils/desplazamiento.ts`).
- **Matrices (todas las tablas):**
  - Al pulsar **+** (agregar), la página baja con una transición hasta la fila nueva (al final de la tabla), la centra en pantalla, regresa la tabla a su primera columna si estaba desplazada a un lado y enfoca el primer campo. Editar una fila existente no mueve la página.
  - **Volver al comienzo:** botón fijo abajo a la derecha con flecha hacia arriba; aparece al bajar en la página y sube con una transición hasta arriba (`VolverArriba`). El panel deja espacio abajo para que el botón no tape la última fila.
- **Campos con búsqueda (`CampoBuscable`):** en la Matriz de Aspectos, **Aspecto ambiental (causa)** e **Impacto ambiental (consecuencia)**, y en el modal de Actividad/Evento, **Actividad principal** y **Subactividad**. Se escribe para filtrar (autocompletado, sin importar acentos ni mayúsculas) o se abre la lista completa con la flecha; se elige con clic o con flechas + Enter. Solo acepta valores del catálogo: si lo escrito no es una opción, al salir regresa al valor anterior (vacío = sin valor). Con la lista abierta, Enter y Escape son de la lista (no guardan ni cancelan la fila, ni cierran el modal). La lista se muestra en la capa superior del navegador (*popover*), así no la recortan la tabla ni los modales. Mantiene los grupos Adversos/Benéficos y las reglas de siempre (el aspecto define el tipo de impacto y filtra los impactos).
- **Campos de texto con sugerencias (`CampoBuscable` en modo libre, `campo.sugerido`):** en la Matriz de Riesgos, **Fuente / Actividad**, **Causa** y **Consecuencia / Impacto**, y en Oportunidades, **Origen**. Igual que los anteriores (flecha para ver todas, escribir para filtrar), pero se puede escribir cualquier texto: la lista solo sugiere. Al escribir no queda ninguna sugerencia marcada, así que Enter cierra la lista y deja lo escrito; para tomar una sugerencia: clic, o flechas + Enter. Sustituyen a las listas `<datalist>` anteriores (que no tenían flecha).
- **Flecha de las listas:** verde con fondo suave (como los demás botones de acción de la tabla) para que se vea que se puede pulsar; se rellena al pasar el puntero.
- **Puntero quieto:** una opción solo se marca al mover el mouse de verdad (el navegador simula "entrar" cuando la lista aparece bajo un puntero quieto; si no, Enter podría elegir una opción sin querer).
- **Avisos breves:** al registrar una materialización aparece un aviso abajo al centro que se va solo (`role="status"`, lo anuncian los lectores de pantalla).
- **Pestaña del navegador:** el ícono es `src/assets/logo.png` (PNG con fondo transparente) y el título es "Sistema de Gestión Integral".

---

## 5. Estructura de carpetas

```
sistemadegestion/
├─ index.html                 Página base (idioma es, ícono, título)
├─ package.json               Dependencias y scripts
├─ vite.config.ts             Configuración de Vite
├─ tsconfig*.json             Configuración de TypeScript
├─ .oxlintrc.json             Reglas de Oxlint
├─ .env                       Variables de Supabase (NO se versiona)
├─ DOCUMENTACION.md           Este documento
├─ supabase/                  Migraciones y datos de prueba (NO se versiona; ver sección 17)
│  ├─ migrations/             Scripts SQL en orden de fecha
│  └─ seed_*_prueba.sql       Datos de prueba
└─ src/
   ├─ main.tsx                Punto de entrada
   ├─ App.tsx                 Navegación entre pantallas y sesión
   ├─ index.css               Tema, colores y estilos globales
   ├─ assets/logo.png         Logo / ícono de pestaña
   ├─ components/             Un componente por carpeta (.tsx + .css)
   ├─ config/                 campos, riesgos, matricesRiesgos, oportunidades, matricesOportunidades, aspectos, documentos
   ├─ hooks/                  useRegistros, useSesion, usePublicacion
   ├─ services/               supabase, registros, catalogos, riesgos, oportunidades, aspectos, documentos, sesion, publicacion
   ├─ types/                  registros, riesgos, oportunidades, aspectos, graficas
   └─ utils/                  nivel, lista, fecha, borrador*, graficas, resumen*, relaciones, acciones, usuario, color
```

---

## 6. Navegación

```
Sistema de Gestión Integral (portada)
├─ Matriz de Riesgos
│  ├─ 15 botones, uno por proceso → dashboard de esa matriz
│  └─ ── Información Visual
├─ Evaluación de Oportunidades
│  ├─ 15 botones, uno por proceso (los mismos de la Matriz de Riesgos) → dashboard de ese proceso
│  └─ ── Información Visual
├─ Matriz de Aspectos e Impactos Ambientales
│  ├─ 16 botones, uno por área → dashboard de esa área
│  └─ ── Información Visual
├─ Política Integral → imagen o PDF (editores: agregar / reemplazar / quitar)
├─ Misión, Visión y Valores → imagen o PDF (igual)
├─ Partes Interesadas → imagen o PDF (igual)
└─ Certificados
   ├─ ISO 14001 2015 → Inglés / Español / Portugués → imagen o PDF (igual)
   └─ ISO 9001 2015  → Inglés / Español / Portugués → imagen o PDF (igual)
```

- **Navegación interna:** se hace con el estado de React (`App.tsx`), no con rutas de URL.
- **"Modo editor" de los menús (solo editores):** en cada menú (portada y submenús) aparece abajo a la derecha el botón **Modo editor**. Al activarlo:
  - los botones principales se pueden **arrastrar** (o mover con las flechas del teclado) para cambiar su orden; se guarda con **Guardar orden** o se descarta con **Cancelar**;
  - cada botón (también Información Visual) y el **título** del menú muestran un **lápiz**. Abre un modal con **vista previa** para cambiar el nombre y, en botones, el color (verde original, 6 colores sugeridos u otro cualquiera; el texto del botón se pone blanco o negro según el color para que se lea) y un **icono** pequeño opcional a la izquierda del nombre (**Cargar icono** / **Cambiar icono** / **Quitar icono**; PNG, JPG, WEBP, GIF o SVG de hasta 1 MB, se muestra a 20 px). Se guarda o cancela en el modal; el icono se sube al guardar;
  - mientras dura, "Volver" se deshabilita y los botones no abren nada.
- **Sin cambios no hay nada que publicar:** guardar el mismo orden, o abrir el lápiz y guardar sin cambiar nada, **no escribe nada**. Si algo vuelve a su valor original (orden, nombre o color), se borra su registro. Las tablas no guardan quién ni cuándo, porque eso hacía que borrador y publicado difirieran sin cambios reales.
- **Identidad de los botones:** el orden y la personalización se guardan con el **nombre original** del botón (el del código), así que renombrar un botón no le hace perder su lugar. Renombrar un botón solo cambia el texto del menú; el título de la pantalla a la que lleva no cambia.
- **Publicación:** todo pasa por el borrador: el editor lo ve al guardar y los visitantes al **Publicar Cambios**. Un botón que no esté en el orden guardado (p. ej. uno nuevo) aparece al final.
- **Iconos:** se guardan en el bucket `iconos-menus` con nombre aleatorio. Al cambiarlo o quitarlo, el anterior se borra del bucket si lo publicado no lo usa (si lo usa, se queda hasta que se publique y deja de usarse; no se borra solo después).
- **Piezas:** `Bienvenida` (modo editor), `EditarElemento` (modal con vista previa), `useDisposicion`, `src/services/disposicion.ts`, `src/utils/color.ts`; migraciones `20261128030000` y `20261128040000`.
- **Botón "atrás":** vuelve al menú anterior y se deshabilita mientras hay una fila en edición.
- **Acceso de editores:** el único fragmento de URL que se usa es `#editar`, que abre el formulario de inicio de sesión.

---

## 7. Modelo de datos

Todas las tablas están en el esquema `public` de Supabase.

### 7.1 Tablas de registros (borrador) y sus copias publicadas

| Borrador (solo editores) | Publicada (lectura pública) | Contenido |
|---|---|---|
| `riesgos` | `riesgos_publicados` | Riesgos de todas las matrices; columna `proceso` distingue la matriz. |
| `oportunidades` | `oportunidades_publicados` | Oportunidades. |
| `aspectos_ambientales` | `aspectos_ambientales_publicados` | Aspectos de todas las áreas; columna `area` distingue el área. |

- **Estructura de la copia:** cada tabla publicada tiene la misma estructura que su borrador (`create table … (like … including defaults including constraints including indexes)`), sin identidad automática: el `id` se copia tal cual.
- **Cambiar columnas:** si se agrega o cambia una columna en un borrador, hay que hacer lo mismo y en la misma posición en su copia publicada. Si no, la publicación falla (sección 10).

**`riesgos`:**

- `id`, `proceso`, `fecha_incorporacion` (opcional), `tipo_riesgo` (FK a `tipo`).
- `fuente_actividad`, `evento_riesgo`, `causa`, `consecuencia_impacto`, `controles` (arreglo).
- `severidad` y `probabilidad` (1–5).
- `folio`, `efectividad` (Efectivo / No Efectivo / En Proceso, opcional), `created_at`.
- `fecha_ocurrencia` (opcional): última ocurrencia, **calculada** desde sus fuentes. Con valor, la probabilidad es automática (sección 8.5).
- `probabilidad_manual`: la probabilidad capturada a mano. Se usa cuando el riesgo no tiene ocurrencias.
- `acciones_cerradas` (opcional): día en que se validó el cierre de las acciones ("¿Cerrar acciones?"). Las acciones están cerradas si tiene fecha y no ha habido una ocurrencia posterior. No se envía al guardar la fila.

**`materializaciones_riesgo`** (registro de hechos; no pasa por borrador ni publicación):

- `id`, `riesgo_id` (FK a `riesgos.id`; se borran con el riesgo), `fecha` (no puede ser futura), `nota`, `folio` (Folio de Acciones escrito en el modal; '' si no), `registrado_por`, `created_at`.
- Lectura para todos; registrar y borrar solo editores (`es_editor()`).

**`pendientes_riesgo`** (lista de tareas de los editores; solo la leen los editores, nadie la escribe desde la app):

- `id`, `riesgo_id` (FK a `riesgos.id`, se borran con el riesgo), `motivo`, `fuente` (`a<id>` materialización de aspecto, `rel<id>` aspecto relacionado como materializado, `r<id>` materialización directa), `creado`, `resuelto`, `resuelto_por`.
- Los crean los *triggers* de ocurrencia; se resuelven (no se borran) al cambiar el folio del riesgo; si se borra su origen antes de resolverse, se borran.

**`historial_probabilidad`** (solo lo leen los editores; nadie lo escribe desde la app):

- `id`, `riesgo_id`, `fecha` (momento del cambio), `anterior`, `nueva`.
- `motivo`: "Alta del riesgo", "Edición manual", "Ocurrencia: aspecto ambiental N. x relacionado como materializado", "Cambio de relación con el aspecto ambiental N. x", "Ocurrencia: materialización del aspecto ambiental N. x (dd/mm/aaaa)", "Se borró la materialización del dd/mm/aaaa del aspecto ambiental N. x", "Cierre de acciones validado (folio X)" o "Disminución automática por tiempo desde el cierre de acciones" (antes de `20261127010000`: "…desde la última ocurrencia").
- `usuario`: correo del editor, o "sistema" en la tarea diaria.
- Registra cada cambio de probabilidad del **borrador** de riesgos, sea manual o automático.

**`oportunidades`:**

- `id`, `enfoque` (FK a `tipo`), `proceso`, `fecha_incorporacion`.
- `antecedentes`, `origen`, `oportunidad`, `beneficios` (arreglo).
- `impacto` y `tiempo` (1–5).
- `folio` (por defecto 'NA'), `vigencia` (= `fecha_incorporacion` + 1 año, la pone el *trigger* `oportunidad_vigencia`), `created_at`.
- `riesgo_id` (FK a `riesgos`) y `aspecto_id` (FK a `aspectos_ambientales`), opcionales; solo en el borrador tienen llave foránea, con `on delete set null`. Reemplazan al texto libre `riesgo_aspecto` (eliminado en `20261127000000`).
- `proceso`: nombre del proceso en la matriz de riesgos ("TI", "MASH", …).

**`aspectos_ambientales`:**

- `id`, `proceso`, `actividad_principal`, `actividad_sub`.
- `estado_proceso` (Normal / Anormal / Emergencia).
- `aspecto`, `real_potencial`, `impacto`, `tipo_impacto` (Benéfico / Adverso).
- `frecuencia` y `severidad` (1–4), `controles` (arreglo), `folio` (por defecto 'NA'), `efectividad`.
- `created_at`, `riesgo_id` (FK a `riesgos.id`; si se borra el riesgo queda `null`), `area` (clave del área, por defecto `meps`).
- `tipo_relacion`: "Preventiva" o "Materializado" (null sin riesgo). `fecha_relacion`: fecha en que quedó relacionado como materializado (la pone la base de datos).
- `frecuencia_manual`: la F capturada a mano. Se usa mientras el aspecto no tenga materializaciones y se recupera si se borran todas.

**`materializaciones_aspecto`** (registro de hechos; no pasa por borrador ni publicación):

- `id`, `aspecto_id` (FK a `aspectos_ambientales.id`; se borran con el aspecto), `fecha` (no puede ser futura), `nota`, `registrado_por` (correo del editor), `created_at`.
- Lectura para todos; registrar y borrar solo editores (`es_editor()`).

### 7.2 Catálogos

| Módulo | Tablas | Uso |
|---|---|---|
| Común | `tipo` | Tipo de riesgo / enfoque: Ambiental, Calidad, Integral. |
| Riesgos | `procesos_riesgos` | Procesos. |
| Riesgos | `actividad_riesgos_*` (15 tablas, columna `nombre`) | Sugerencias de Fuente / Actividad por proceso. |
| Riesgos | `causa_riesgo`, `consecuencia_riesgo` | Sugerencias de Causa y Consecuencia. |
| Riesgos | `severidad_riesgo`, `probabilidad_riesgo` | Escalas S y P (`valor` "N: nombre", `descripcion`). |
| Riesgos | `matriz_riesgo` (severidad, probabilidad, valor) | Valor 1–25 de cada combinación. |
| Riesgos | `evaluacion_riesgos` (rango, descripcion) | Nivel de riesgo por rango. |
| Oportunidades | `origen_eo` | Sugerencias de Origen. (`procesos_eo` ya no se usa desde `20261127000000`: el proceso lo pone cada dashboard.) |
| Oportunidades | `impacto_eo`, `tiempo_eo` | Escalas I y T. |
| Oportunidades | `matriz_eo` (impacto, tiempo, valor) | Clasificación 1–25. |
| Oportunidades | `evaluacion_oportunidades` | Nivel de viabilidad por rango. |
| Aspectos | `procesos_aia_*` (meps, gch, epc, mash, dt, cs) | Procesos de las áreas con lista. |
| Aspectos | `actividad_aia_*` (15 tablas; `principal`, `sub`) | Actividades por área. |
| Aspectos | `aspecto_aia` (nombre, tipo) | Aspectos ambientales clasificados (35 adversos, 11 benéficos). |
| Aspectos | `impacto_aia` (nombre, tipo) | Impactos ambientales clasificados (10 adversos, 8 benéficos). |
| Aspectos | `frecuencia_aia`, `severidad_aia` | Escalas F y S (1–4). |
| Aspectos | `matriz_aia` (frecuencia, severidad, valor) | Valor = F × S. |
| Aspectos | `evaluacion_aia` | Significancia por rango. |
| Seguridad | `editores` (email) | Correos autorizados para editar (sección 9). |

**Convención:** en las escalas, `valor` empieza con el número del nivel (por ejemplo "3: Moderada"). La app extrae ese número para calcular.

---

### 7.3 Documentos y archivos (Storage)

| Borrador (solo editores) | Publicada (lectura pública) | Bucket | Contenido |
|---|---|---|---|
| `politica_integral` | `politica_integral_publicados` | `politica-integral` | Política Integral |
| `mision_vision_valores` | `mision_vision_valores_publicados` | `mision-vision-valores` | Misión, Visión y Valores |
| `partes_interesadas` | `partes_interesadas_publicados` | `partes-interesadas` | Partes Interesadas |
| `certificados` | `certificados_publicados` | `certificados` | Los 6 certificados |

- **Una sola fila** (`id = 1`) por tabla, con el archivo vigente; salvo `certificados`, que tiene una fila por certificado con llave `clave` = `<norma>_<idioma>` (`iso14001_en`, `iso14001_es`, `iso14001_pt`, `iso9001_en`, `iso9001_es`, `iso9001_pt`; la base solo acepta esas 6).
- **Columnas:** `id` (siempre 1) o `clave` (certificados), `ruta` (dentro del bucket), `nombre` (nombre original), `tipo` (MIME), `subido_por` y `subido` (los pone en cada cambio la función `politica_integral_autor()`, usada por los *triggers* de las cuatro tablas).
- **Buckets** (Supabase Storage): **públicos** (se sirven por URL), límite 20 MB, tipos `application/pdf`, `image/png`, `image/jpeg`, `image/webp`, `image/gif`. Subir y borrar: solo editores (políticas "politica subir/borrar", "mision subir/borrar", "partes subir/borrar" y "certificados subir/borrar" en `storage.objects`).
- **Disposición de menús** (`disposicion_menus` / `disposicion_menus_publicados`): una fila por menú cuyo orden difiere del original (`menu` = `inicio`, `riesgos`, `ambiental`, `oportunidades_menu`, `certificados`, `certificados_iso14001`, `certificados_iso9001`) con `orden` (nombres originales de los botones). Solo editores escriben el borrador.
- **Personalización de menús** (`personalizacion_menus` / `_publicados`): una fila por elemento cambiado, llave (`menu`, `elemento`); `elemento` = nombre original del botón o `#titulo`; `texto` (null = original), `color` (`#rrggbb`, null = verde corporativo) e `icono` (ruta en el bucket `iconos-menus`, null = sin icono). La base exige que haya texto, color o icono y que el color tenga ese formato.
- **Bucket `iconos-menus`:** público, solo imágenes (PNG, JPG, WEBP, GIF, SVG), hasta 1 MB; subir y borrar solo editores (políticas "iconos subir" y "iconos borrar").
- **Nombres de archivo:** `aaaa-mm-dd-<uuid>.<extensión>`; nunca se sobrescribe un archivo.
- **Limpieza:** al reemplazar o quitar, la app borra del bucket el archivo anterior del borrador **si no es el publicado**. El archivo publicado anterior queda en el bucket después de publicar uno nuevo (ver sección 17).

## 8. Reglas de cálculo y colores

El nivel de cada registro **no se guarda**: se calcula al mostrarlo con `calcularNivel(matriz, rangos, eje1, eje2)` (`src/utils/nivel.ts`). Primero busca el valor de la matriz y luego el rango donde cae. El nombre del nivel es lo que va antes de ":" en su descripción, sin espacios ni acentos ("No significativo: …" → `nosignificativo`), y define su color.

### 8.1 Riesgos — matriz S × P (valor 1–25; **menor = más grave**)

| Rango | Nivel | Color |
|---|---|---|
| 1 al 8 | Extremo — es necesario establecer acciones | Rojo `#ff0000` |
| 9 al 13 | Alto — es necesario establecer acciones | Naranja `#e36c0a` |
| 14 al 16 | Importante — al menos un control documentado o acciones | Durazno `#fac090` |
| 17 al 20 | Moderado — no es necesario establecer acciones | Amarillo `#ffff00` |
| 21 al 25 | Bajo — no se requieren acciones | Blanco |

### 8.2 Oportunidades — matriz I × T (valor 1–25; **menor = más conveniente**)

```
        T1  T2  T3  T4  T5
  I5    15   8   6   4   1
  I4    16  14   7   5   2
  I3    20  19  13  11   3
  I2    24  22  18  12   9
  I1    25  23  21  17  10
```

| Rango | Viabilidad | Color |
|---|---|---|
| 1 al 8 | Prioritaria | Verde `#00ff00` |
| 9 al 13 | Destacada | Verde claro `#b7f7b7` |
| 14 al 16 | Adecuada | Durazno `#fbdcc8` |
| 17 al 20 | Factible | Amarillo `#ffff00` |
| 21 al 25 | Intrascendente | Blanco |

### 8.3 Aspectos — matriz F × S (valor = F × S, 1–16; **mayor = más significativo**)

Solo hay dos niveles. El valor F × S se conserva y ordena la prioridad dentro de cada nivel; por ejemplo, la tabla de "Aspectos más significativos" los ordena de 16 hacia abajo.

| Rango | Significancia | Color |
|---|---|---|
| 1 al 8 | No significativo — no es necesario establecer acciones; comunicar los impactos y mantener los controles existentes | Verde `#00b050` |
| 9 al 16 | Significativo — medidas de intervención con al menos un control operacional; si los controles no mitigan el impacto, establecer acciones | Rojo `#ff0000` |

Hasta el 2026-11-25 eran cuatro niveles: Bajo (1–4) y Medio (6–8) eran "No significativos"; Alto (9–12) y Crítico (13–16), "Significativos". El corte en 9 se conserva.

### 8.4 Colores de estado (paneles)

| Uso | Claro | Oscuro |
|---|---|---|
| Bien (Efectivo, Normal, Benéfico, Vigente, Tomada) | `#1f8a52` | `#25945a` |
| En proceso (En Proceso, Anormal, Por vencer) | `#c08a1a` | `#c99320` |
| Mal (No Efectivo, Emergencia, Adverso, Vencida) | `#cf3f2e` | `#e04a3a` |
| Neutro (Sin evaluar, Sin dato, Sin folio) | `#c3c9d1` | `#454d55` |

Los tres colores con tono se validaron con el script de la guía de visualización para tres cosas: separación para daltonismo, separación con visión normal y contraste. Donde quedaron en el límite, se compensa con etiqueta y cifra visibles junto a cada color.

### 8.5 Probabilidad de riesgos por ocurrencia y cierre de acciones

**Desde `20261127010000`** (función `probabilidad_riesgo(ocurrencia, cierre)`):

- **Sin ocurrencias:** la capturada a mano.
- **Con ocurrencias y acciones abiertas** (sin cierre, o la última ocurrencia es posterior al cierre): **5**.
- **Con acciones cerradas** después de la última ocurrencia: baja con el tiempo **desde el día del cierre** (el cierre es el día 1), con los plazos de la tabla.
- Una ocurrencia con fecha **del mismo día** del cierre o anterior no reabre las acciones (solo una posterior).

Los plazos salen de las descripciones de `probabilidad_riesgo` (antes de `20261127010000` se contaban desde la última ocurrencia):

| Tiempo desde el cierre de acciones | Probabilidad |
|---|---|
| Hasta 1 mes | 5 · Casi Seguro |
| Más de 1 y hasta 3 meses | 4 · Probable |
| Más de 3 y hasta 6 meses | 3 · Creíble |
| Más de 6 meses y hasta 1 año | 2 · Improbable |
| Más de 1 año | 1 · Raro |

**La fecha de ocurrencia se calcula desde sus fuentes** (migración `20261126000000`, función `fecha_ocurrencia_fuentes`). No es un dato que se sobrescriba, así que todo es reversible.

**Fuentes de ocurrencia de un riesgo** (cuenta la más reciente):

1. **Materializaciones directas** del riesgo (`materializaciones_riesgo`, migración `20261126030000`), registradas con "¿Se materializó?" en la matriz de riesgos.
2. Aspectos ambientales relacionados con el riesgo **"porque ya se materializó"** (`tipo_relacion = 'Materializado'`). Cuentan con la fecha en que quedaron relacionados así (`fecha_relacion`, la pone la base de datos).
3. **Materializaciones** registradas en los aspectos relacionados con el riesgo, con cualquier tipo de relación, incluida la preventiva.

**Reglas:**

- **Con fuentes:** `probabilidad = probabilidad_riesgo(fecha, acciones_cerradas)` (ver arriba). No se puede cambiar a mano.
- **Sin fuentes:** la probabilidad es la capturada a mano (`probabilidad_manual`).
- **Al perder la última fuente** (se borra la materialización, la relación pasa a preventiva o se quita, o se borra el aspecto), la probabilidad **regresa sola a la manual**. Si quedan otras fuentes, se recalcula con la siguiente más reciente.
- **Relación preventiva:** no es fuente y no cambia la probabilidad.

**Mecanismo:**

- **Triggers:**
  - `aspecto_tipo_relacion`, antes de guardar un aspecto, fija el tipo y la fecha de la relación.
  - `aspecto_recalcula_riesgo`, después de guardar o borrar un aspecto, recalcula el riesgo anterior y el nuevo.
  - `materializacion_recalcula_riesgo`, al registrar o borrar una materialización, recalcula el riesgo del aspecto.
  - `riesgo_probabilidad_por_fuentes`, en cada guardado de un riesgo del borrador, aplica las reglas.
- **`recalcular_riesgo(riesgo, motivo)`:** el borrador se calcula con los aspectos del borrador y la publicada con los aspectos publicados.
  - Las materializaciones (hechos) se reflejan en ambos al momento.
  - Una relación nueva del borrador llega a lo publicado con **Publicar Cambios**.
- **Disminución diaria:** la tarea `actualizar-probabilidades` (`pg_cron`, 06:05 UTC = 00:05 del centro de México) aplica `probabilidad_riesgo` en borrador y publicada por igual. Es un ajuste automático, no editorial, así que no aparece como "cambio sin publicar".
- **Historial:** cada subida y cada regreso queda en `historial_probabilidad` con su motivo, por ejemplo "Ocurrencia: materialización del aspecto ambiental N. 7 (06/10/2026)" o "Se borró la materialización del 25/11/2026 del aspecto ambiental N. 7".

**Datos previos a la migración `20261126000000`:**

- Las relaciones que ya habían marcado ocurrencia (constaba en el historial) quedaron como "Materializado", con esa fecha; las demás, como "Preventiva".
- La probabilidad manual de cada riesgo se tomó de su valor anterior a la primera ocurrencia automática.

**Datos previos a la migración `20261127010000`:** los riesgos que ya tenían ocurrencias quedaron con `acciones_cerradas` = su última ocurrencia, para conservar su probabilidad (siguen bajando como antes). Sus nuevas ocurrencias ya siguen la regla de acciones.

### 8.6 Frecuencia de aspectos por materializaciones

Se cuentan las materializaciones del aspecto en los **últimos 12 meses**:

| Materializaciones en 12 meses | Frecuencia | Base |
|---|---|---|
| Ninguna, pero hubo antes | 1 · Esporádica | "menor a una vez por año" |
| 1 a 3 | 2 · Ocasional | "entre 1 y 3 veces por año" |
| 4 a 11 | 3 · Periódica | Corte propuesto (recurrente, menos que mensual) |
| 12 o más | 4 · Continua | Corte propuesto (aprox. mensual o más) |
| Nunca se ha materializado | La capturada a mano (`frecuencia_manual`) | No materializarse no significa que el evento no pueda ocurrir |

**Cómo funciona (migración `20261125020000`):**

1. Registrar o borrar una materialización dispara `recalcular_frecuencia(aspecto)`, que aplica `frecuencia_por_materializaciones()` en borrador y publicada por igual (ajuste automático, no editorial).
2. Con materializaciones, F no se puede capturar a mano: un *trigger* en el borrador la reemplaza por la calculada. En la tabla aparece como "Automática · N en 12 meses".
3. La tarea `actualizar-frecuencias` (`pg_cron`, diaria a las 06:10 UTC = 00:10 del centro de México) recalcula todos los aspectos con materializaciones, porque la ventana de 12 meses avanza y la F puede bajar sola.
4. Al cambiar F cambia el valor F × S y, con él, la significancia.

Los cortes 4–11 y 12+ no están definidos en `frecuencia_aia` y son una propuesta; se ajustan en la función `frecuencia_por_materializaciones()`.

---

### 8.7 Acciones de riesgos: efectividad y pendientes

Migración `20261127010000_acciones_riesgo`. Lo automático se aplica a borrador y publicada (como la probabilidad), salvo el cambio de folio hecho a mano en la fila, que llega a lo publicado con **Publicar Cambios**.

| Evento | Efectividad | Pendiente para editores |
|---|---|---|
| Ocurrencia nueva y el riesgo **ya tenía folio** | No Efectivo | Sí |
| Ocurrencia nueva y el riesgo **sin folio** (NA) | En Proceso | Sí |
| "¿Se materializó?" en el riesgo **con un folio nuevo** | En Proceso (folio guardado) | No (y se resuelven los que hubiera) |
| Se cambia el folio (fila o modal) | En Proceso | Se resuelven todos los del riesgo |
| Se borra el origen de una ocurrencia (materialización o relación) | No se revierte | Se borra el suyo si no estaba resuelto |
| "¿Cerrar acciones?" | No cambia | — |
| La probabilidad automática baja de 5 (tarea diaria o recálculo) | Efectivo (solo en esa transición; las bajadas siguientes, 4 → 3…, no la tocan) | — |

- **Ocurrencia nueva:** materialización directa, materialización de un aspecto relacionado (cualquier relación) o aspecto relacionado "porque ya se materializó". Una relación preventiva no es ocurrencia.
- **Folio con valor:** no vacío y distinto de "NA" (`folio_valido`). Si la publicada todavía no tiene el folio (no se ha publicado), allí se evalúa con el suyo.
- **"Efectivo" al bajar de 5** (migración `20261127020000`): en el borrador lo hace `riesgo_probabilidad_por_fuentes` (por ahí pasan la tarea diaria y todos los recálculos); en la publicada, `recalcular_riesgo` y `actualizar_probabilidades`. Con probabilidad manual (sin ocurrencias) nunca se cambia.
- **Piezas:** `ocurrencia_acciones`, *triggers* `materializacion_riesgo_seguimiento`, `materializacion_seguimiento` (aspectos), `relacion_seguimiento` (aspectos) y `riesgo_folio_acciones` (cambio de folio); RPC `cerrar_acciones_riesgo` (solo editores; requiere folio y acciones abiertas).
- **Orden de los triggers:** los "…seguimiento" deben ejecutarse después de los que recalculan la probabilidad (PostgreSQL los ordena por nombre); si no, el historial perdería el motivo de la ocurrencia.
- **Frontend:** `FolioAcciones` (columna Folio), `PendientesRiesgo` (lista), `RecurrenciaRiesgo` (pide el folio), reglas en `src/utils/acciones.ts`. El módulo genérico admite `panel` (algo arriba de la tabla); con panel, la tabla se recarga después de guardar para que la lista se actualice.

## 9. Seguridad y control de acceso

### 9.1 Modelo

| Rol en Supabase | Quién | Permisos |
|---|---|---|
| `anon` | Cualquier visitante (la app usa la clave *publishable*, que es pública por diseño) | **Solo lectura** de catálogos y de tablas `_publicados`. Sin acceso a los borradores. |
| `authenticated` + correo en `editores` | Editor autorizado | Lee y escribe borradores; ejecuta `publicar_cambios()`. |
| `authenticated` sin correo en `editores` | Cuenta existente pero no autorizada | Igual que un visitante. La app la rechaza al iniciar sesión. |

**Control en dos capas:**

- **Base de datos (la protección real):** cada tabla tiene RLS activado. Las políticas de escritura exigen `es_editor()`, así que aunque alguien use la clave pública directamente contra la API, Supabase rechaza cualquier escritura.
- **Interfaz:** sin sesión de editor no se muestran el botón +, la columna Acciones ni la barra de publicación. Ocultarlos es comodidad, no la protección.

### 9.2 Piezas

- **Tabla `editores`:**
  - Guarda el correo en minúsculas.
  - Sin permisos para `anon` ni para `authenticated`: solo la lee la función `es_editor()`.
  - Primer autorizado: `becariogestion.calidad@styropek.com`.
- **Función `es_editor()`:**
  - `security definer` con `search_path` vacío.
  - Devuelve si el correo del token (`auth.jwt() ->> 'email'`) está en `editores`.
- **Políticas:** `crear/editar/borrar <tabla>` para `authenticated` con `(select public.es_editor())`. Lectura del borrador: solo editores. Lectura de publicados: todos.
- **Storage:** en los buckets `politica-integral`, `mision-vision-valores`, `partes-interesadas`, `certificados` e `iconos-menus` solo los editores suben y borran; leer es público por URL (sección 7.3).
- **Inicio de sesión:**
  - Con correo y contraseña (`signInWithPassword`) desde el formulario que abre `sitio/#editar`. El fragmento `#` no llega al servidor, así que funciona en cualquier hosting sin configuración.
  - La sesión la guarda Supabase en el navegador.
  - Si la cuenta no está en `editores`, la app cierra la sesión y muestra "Esta cuenta no está autorizada para editar".
- **Registro público:** debe estar **desactivado** en Supabase (Authentication → Sign In / Providers → "Allow new users to sign up"). Así solo existen las cuentas que crea el administrador.

### 9.3 Consideraciones

- **Dirección `#editar`:** solo esconde el acceso; no es una medida de seguridad. La seguridad está en la contraseña y en RLS.
- **Contraseñas:** Supabase exige mínimo 6 caracteres. Se recomienda una contraseña fuerte para cada editor.
- **Archivo `.env`:** contiene la URL y la clave *publishable*. No se versiona, aunque esa clave es visible en el navegador por diseño.
- **Clave `service_role`:** no se usa en la app y nunca debe ponerse en el frontend.

---

## 10. Flujo de borrador y publicación

1. **Edición:** el editor crea, edita o borra en el **borrador**. Los visitantes no ven esos cambios.
2. **Indicador de cambios pendientes:** después de cada guardado o borrado, la app llama a `hay_cambios_sin_publicar()`, que compara borrador y publicado con `EXCEPT` en ambos sentidos.
   - Si hay diferencias, el botón **Publicar Cambios** de la barra superior se activa en verde con un punto parpadeante.
   - Si no las hay, dice "Todo publicado" y queda deshabilitado.
3. **Confirmación:** el botón abre un modal propio de la app.
4. **Publicación:** al aceptar se ejecuta `publicar_cambios()` (`security definer`, verifica `es_editor()`). Para cada tabla de registros, borra el contenido de la publicada y copia el borrador completo: `delete … where true` y luego `insert … select *`.
5. **Alcance:** se publica **todo a la vez**: riesgos, oportunidades, aspectos, la Política Integral (desde `20261128000000`), Misión, Visión y Valores (desde `20261128010000`), los Certificados (desde `20261128020000`), el orden de los menús (desde `20261128030000`), sus nombres, colores y títulos (desde `20261128040000`) y Partes Interesadas (desde `20261130000000`).

**Requisito estructural:** como la copia usa `select *`, el borrador y su publicada deben tener las mismas columnas en el mismo orden. Las migraciones que cambian columnas aplican el mismo cambio a ambas tablas.

---

## 11. Migraciones de base de datos

- **Ubicación:** `supabase/migrations/`, con nombre `AAAAMMDDhhmmss_descripcion.sql`.
- **Cómo se aplican:** **manualmente, en orden**, en el SQL Editor de Supabase.
- **Se pueden repetir:** casi todas usan `if not exists`, `on conflict do nothing` o bloques `do $$ … $$` condicionales, así que ejecutarlas de nuevo no duplica datos.

| Migración | Propósito |
|---|---|
| `20261021000000_matriz_riesgos` | Esquema inicial: catálogos de riesgos, escalas, matriz, rangos, tabla `riesgos`. |
| `20261106000000_catalogos_causas_consecuencias` | Carga de causas y consecuencias (sin duplicados, comparación normalizada). |
| `20261106010000_procesos_y_fecha_opcional` | Procesos actualizados; fecha de incorporación opcional (NA). |
| `20261106020000_efectividad_riesgos` | Columna `efectividad` en riesgos. |
| `20261109000000_renombrar_tipo_y_procesos_riesgos` | Ajuste de llaves tras renombrar `tipo_riesgo`→`tipo` y `procesos`→`procesos_riesgos`. |
| `20261109010000_evaluacion_oportunidades` | Módulo de oportunidades: catálogos, escalas, matriz, rangos, tabla. |
| `20261109020000_aspectos_impactos_ambientales` | Módulo de aspectos: catálogos, escalas F/S, matriz, rangos, tabla. |
| `20261110000000_renombrar_catalogos` | Renombres: `fuente_actividad`→`actividad_riesgos_gc`, `causa`→`causa_riesgo`, `consecuencia_impacto`→`consecuencia_riesgo`, `severidad`→`severidad_riesgo`, `probabilidad`→`probabilidad_riesgo`, `impacto`→`impacto_eo`, `tiempo`→`tiempo_eo`. |
| `20261110010000` … `20261111090000` | Catálogos `actividad_riesgos_*` de cada proceso; `20261111080000` reemplaza las actividades de Gestión de Calidad. |
| `20261111100000_renombrar_procesos_aia_meps` | `procesos_aia` → `procesos_aia_meps`. |
| `20261112000000_solo_editores` | Tabla `editores`, función `es_editor()`, escritura solo para editores. |
| `20261112010000_publicar_cambios` | Tablas `_publicados`, funciones `publicar_cambios()` y `hay_cambios_sin_publicar()`, lectura de borradores solo para editores. |
| `20261119000000_aspectos_e_impactos_por_tipo` | `aspecto_aia` con tipo; columna `tipo` en `impacto_aia`; reemplazo de la lista de impactos. |
| `20261119010000_corregir_aspecto_remanentes` | Corrección ortográfica de un aspecto. |
| `20261119020000_actividad_y_riesgo_en_aspectos` | `actividad_aia`→`actividad_aia_meps`; columnas `actividad_principal`, `actividad_sub`, `riesgo_id`. |
| `20261119030000_aspectos_gestion_capital_humano` | Área GCH y columna `area` (borrador y publicada); quita la FK de proceso de aspectos. |
| `20261119040000` … `20261119160000` | Catálogos de las demás áreas de aspectos (GC, EPC, PCP, CEPS, AF, MASH, DT, AP, CS, M, TI, SESG, GVC). |
| `20261125000000_probabilidad_por_ocurrencia` | `fecha_ocurrencia` en riesgos (borrador y publicada); función `probabilidad_por_fecha`; *trigger* de ocurrencia al relacionar un aspecto; tabla y *trigger* `historial_probabilidad`; función `actualizar_probabilidades` y tarea diaria con `pg_cron`. |
| `20261125010000_significancia_dos_niveles` | `evaluacion_aia` pasa de 4 niveles a 2: No significativo (1–8) y Significativo (9–16). |
| `20261125020000_materializaciones_aspectos` | Tabla `materializaciones_aspecto`; `frecuencia_manual` en aspectos (borrador y publicada); F automática por materializaciones con *triggers* y tarea diaria `actualizar-frecuencias`. |
| `20261125030000_materializacion_marca_riesgo` | Registrar una materialización marca como ocurrido el riesgo relacionado con el aspecto y recalcula su probabilidad (borrador y publicada). |
| `20261126000000_ocurrencia_por_fuentes` | La ocurrencia del riesgo se calcula desde sus fuentes (relaciones "Materializado" y materializaciones) y es reversible; `probabilidad_manual`; `tipo_relacion` y `fecha_relacion` en aspectos; reemplaza los triggers de `20261125000000` y `20261125030000`. |
| `20261126010000_aspectos_servicios_generales` | Área Servicios Generales: tabla `actividad_aia_sg` (vacía). |
| `20261126020000_actividades_servicios_generales` | Actividades de Servicios Generales: "Servicios generales" con 2 subactividades (uso de sanitarios, uso de cocineta). |
| `20261126030000_materializaciones_riesgo` | Tabla `materializaciones_riesgo` ("¿Se materializó?" en riesgos); se agrega como fuente de ocurrencia en `fecha_ocurrencia_fuentes()`; *trigger* que recalcula el riesgo al registrar o borrar. |
| `20261127010000_acciones_riesgo` | Acciones de riesgos: `acciones_cerradas` (borrador y publicada), `folio` en `materializaciones_riesgo`, tabla `pendientes_riesgo`; probabilidad en 5 con acciones abiertas y baja desde el cierre (`probabilidad_riesgo`, reemplaza el cálculo de `riesgo_probabilidad_por_fuentes`, `recalcular_riesgo` y `actualizar_probabilidades`); efectividad y pendientes automáticos; RPC `cerrar_acciones_riesgo`. Requiere `20261126030000`. |
| `20261130000000_partes_interesadas` | Partes Interesadas: tablas `partes_interesadas` y `_publicados`, bucket `partes-interesadas` con sus políticas y *trigger* de autor; agregada a la publicación (la lista incluye todas las tablas anteriores). Requiere `20261128050000`. |
| `20261128050000_iconos_menus` | Icono de los botones: columna `icono` en `personalizacion_menus` (y _publicados), la regla "texto, color o icono" y el bucket `iconos-menus` con sus políticas. Requiere `20261128040000`. |
| `20261128040000_personalizacion_menus` | "Modo editor": quita `actualizado_por` y `actualizado` de `disposicion_menus` (y _publicados) y su *trigger* (activaban "Publicar cambios" sin cambios reales); tabla `personalizacion_menus` (y _publicados) para nombre y color de botones y texto de títulos; agregada a la publicación. Requiere `20261128030000`. |
| `20261128030000_disposicion_menus` | Orden de los botones de cada menú ("Editar disposición"): tablas `disposicion_menus` y `_publicados`, *trigger* de autor; agregada a la publicación. Requiere `20261128020000`. |
| `20261128020000_certificados` | Certificados (ISO 14001 2015 e ISO 9001 2015 × Inglés, Español, Portugués): tablas `certificados` y `_publicados` (una fila por certificado, llave `clave`), bucket `certificados` con sus políticas y *trigger* de autor; agregada a la publicación. Requiere `20261128010000`. |
| `20261128010000_mision_vision_valores` | Misión, Visión y Valores: tablas `mision_vision_valores` y `_publicados`, bucket `mision-vision-valores` con sus políticas y *trigger* de autor; `publicar_cambios()` y `hay_cambios_sin_publicar()` la incluyen. Requiere `20261128000000`. |
| `20261128000000_politica_integral` | Política Integral: tablas `politica_integral` y `politica_integral_publicados`, bucket `politica-integral` con sus políticas, *trigger* de autor; `publicar_cambios()` y `hay_cambios_sin_publicar()` la incluyen. |
| `20261127020000_efectividad_al_bajar` | Cuando la probabilidad automática baja de 5, la efectividad pasa a "Efectivo" (borrador y publicada). Redefine `riesgo_probabilidad_por_fuentes`, `recalcular_riesgo` y `actualizar_probabilidades`. Requiere `20261127010000`. |
| `20261127000000_oportunidades_por_proceso` | Oportunidades por proceso: `proceso` pasa al nombre de la matriz de riesgos (p. ej. "Tecnologías de la Información (TI)" → "TI"); se elimina `riesgo_aspecto` y se agregan `riesgo_id` y `aspecto_id`; *trigger* `oportunidad_vigencia` (vigencia = incorporación + 1 año) y recálculo de las vigencias existentes. En borrador y publicada. |

**Convenciones SQL:**

- Los apóstrofos dentro de un texto se escriben dobles (`'KPI''s'`); las comillas dobles se reservan para nombres de columna.
- Los renombres de tablas solo actúan si la tabla vieja existe y la nueva no, y también renombran la llave primaria.
- Las listas grandes de actividades se generaron con un script a partir del texto entregado por el área, con conteo de verificación (principales, subactividades, repetidas).

---

## 12. Datos de prueba

| Archivo | Carga | Cómo se identifica / se borra |
|---|---|---|
| `supabase/seed_riesgos_prueba.sql` | 5 riesgos por proceso, excepto Manufactura EPS (70 en total) | Folio `PRUEBA-<PROCESO>-0n` |
| `supabase/seed_aspectos_prueba.sql` | 75 aspectos (5 por área); 30 con riesgo relacionado; 1 benéfico por área | Folio `PRUEBA-AIA-<AREA>-0n` |
| `supabase/seed_oportunidades_prueba.sql` | 5 oportunidades, una por nivel de viabilidad; 2 sin folio, una por vencer y una vencida (por eso esas dos tienen fecha de incorporación de 2025); sin riesgo ni aspecto relacionado. Requiere `20261127000000`. | Por el texto de la oportunidad (listado en el archivo) |

- **Dónde se cargan:** en el **borrador**. Para verlos en modo lectura hay que publicarlos.
- **Volver a ejecutarlos:** primero borran sus propios datos de prueba, así que no duplican.
- **Valores válidos:** el archivo de aspectos se generó con un script que lee los catálogos reales de Supabase y verifica que cada aspecto e impacto exista con el tipo correcto.
- **Antes de producción:** hay que borrar los datos de prueba (sección 17).

---

## 13. Configuración, despliegue y operación

### 13.1 Variables de entorno (`.env`)

| Variable | Para qué |
|---|---|
| `VITE_SUPABASE_URL` | URL del proyecto Supabase. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Clave pública (rol `anon`). |

En Vercel se configuran en *Project Settings → Environment Variables*.

### 13.2 Comandos

| Comando | Qué hace |
|---|---|
| `npm install` | Instala dependencias. |
| `npm run dev` | Servidor local en `http://localhost:5173`. |
| `npm run build` | Revisa tipos (`tsc -b`) y genera `dist/` para producción. |
| `npm run lint` | Revisión con Oxlint. |
| `npm run preview` | Sirve `dist/` localmente. |

En esta máquina, Node está en `%LOCALAPPDATA%\Programs\nodejs`. En terminales nuevas, si no se reconoce `npm`, hay que agregarlo al `PATH`.

### 13.3 Despliegue

- **Vercel** compila con `npm run build` y publica `dist/`.
- **Rutas:** no se necesita configuración de rutas, porque la app no usa rutas de URL y el acceso de editores es por `#editar`.
- **Orden de despliegue:** aplicar primero las migraciones en Supabase y después subir el código. El código nuevo puede depender de tablas o columnas nuevas.
- **Tareas programadas:** dos tareas de `pg_cron`: `actualizar-probabilidades` (migración `20261125000000`, que también activa la extensión) y `actualizar-frecuencias` (migración `20261125020000`). Para revisar que exista: `select * from cron.job;`. Para ver sus ejecuciones: `select * from cron.job_run_details order by start_time desc limit 20;`.

---

## 14. Procedimientos frecuentes

**Dar acceso de edición a una persona:**

1. En Supabase, ir a Authentication → Users → Add user → Create new user. Escribir correo y contraseña (mínimo 6 caracteres) y marcar *Auto Confirm User*.
2. En el SQL Editor, ejecutar `insert into public.editores (email) values ('correo@styropek.com');`, con el correo en minúsculas.

**Quitar el acceso de edición** (la persona conserva su cuenta):
`delete from public.editores where email = 'correo@styropek.com';`

**Agregar una matriz de riesgos (proceso):**

1. Crear la tabla `actividad_riesgos_<clave>` (columna `nombre`), con RLS y política de lectura. Usar como plantilla cualquier migración `actividad_riesgos_*`.
2. Agregar una línea en `src/config/matricesRiesgos.ts`: `clave: matriz('Título del botón', 'Proceso exacto en procesos_riesgos', 'actividad_riesgos_<clave>')`.

**Agregar un área de aspectos:**

1. Crear `actividad_aia_<clave>` (`principal`, `sub`) y, si su proceso es una lista, `procesos_aia_<clave>` (`nombre`), con RLS y política de lectura.
2. En `src/config/aspectos.tsx`, crear el módulo con `crearModuloAspectos({ clave, procesos: { tabla } | { fijo } | { opciones }, actividades, procesoRiesgos })` y agregarlo a `MATRICES_ASPECTOS` con su `area` igual a `clave`.

**Cambiar columnas de una tabla de registros:** aplicar el mismo cambio, en el mismo orden, a la tabla `_publicados` (sección 10).

**Revisar la frecuencia automática de un aspecto:**

- Materializaciones: `select * from public.materializaciones_aspecto where aspecto_id = <N> order by fecha desc;`
- Calculada vs. manual: `select id, frecuencia, frecuencia_manual, public.frecuencia_por_materializaciones(id) as calculada from public.aspectos_ambientales where id = <N>;`
- Forzar el recálculo: `select public.actualizar_frecuencias();`

**Revisar la probabilidad automática de un riesgo:**

- Estado actual: `select id, probabilidad, fecha_ocurrencia, public.probabilidad_por_fecha(fecha_ocurrencia) as calculada from public.riesgos where fecha_ocurrencia is not null;`
- Historial: `select * from public.historial_probabilidad where riesgo_id = <N> order by fecha desc;`
- Forzar el recálculo sin esperar a la tarea diaria: `select public.actualizar_probabilidades();` (devuelve cuántos riesgos del borrador cambiaron).

---

## 15. Verificación y control de calidad

**Antes de dar por terminado cualquier cambio:**

- `npm run build` sin errores. Esto incluye la revisión de tipos de TypeScript en modo estricto.
- `npm run lint` sin advertencias.

**Pruebas funcionales:**

- **Navegador automatizado:** Edge sin ventana, controlado por protocolo de depuración. Se navegan los menús, se abren dashboards y paneles, se toman capturas en tema claro y oscuro y se comprueban textos, conteos y estados.
- **Componentes sueltos:** se montan con datos de ejemplo; así se probaron el modal de actividades y las confirmaciones.
- **Lógica de configuración:** se ejecuta renderizando del lado del servidor con Vite, por ejemplo: tipo de impacto automático, filtrado de impactos, valores por defecto de proceso y matrices de oportunidades.
- **Paneles sin datos publicados:** se prueban interceptando la respuesta de la consulta en el navegador de prueba, sin escribir en la base.

**Verificación contra la base:**

- Las consultas de solo lectura con la clave pública confirman nombres exactos de procesos y catálogos antes de escribir migraciones y configuración.
- Lo que requiere sesión de editor (escritura, publicación) no se prueba contra Supabase porque necesita credenciales. Se verifica manualmente.

**Lógica en SQL (triggers y funciones):** desde 2026-11-26 se prueba en **PGlite** (PostgreSQL real que corre dentro de Node, solo en la carpeta de pruebas; no forma parte de la app). Se ejecutan las migraciones reales del proyecto sobre tablas mínimas, con `auth.jwt()` y `es_editor()` simulados y sin las partes de `pg_cron`, y se comprueban escenarios completos. Por ejemplo, para la ocurrencia de riesgos: relación preventiva vs. materializada, materializaciones con fechas pasadas, borrado y regreso a la probabilidad manual, cálculo separado de lo publicado e historial con motivos.

**Validación de colores:** las paletas de estado se validaron con el script de la guía de visualización (sección 8.4).

---

## 16. Historial de cambios

| Fecha | Cambio |
|---|---|
| 2026-10-21 | Esquema inicial de la matriz de riesgos. |
| 2026-11-06 | Arquitectura por componentes; carga de causas, consecuencias y procesos; fecha opcional (NA); botón "i" de escalas; colores oficiales de nivel; columna Efectividad; diseño profesional (sin morado); portada "Sistema de Gestión Integral". |
| 2026-11-09 | Módulo de Evaluación de Oportunidades; módulo de Aspectos e Impactos Ambientales (Manufactura de EPS); logo como ícono de pestaña (PNG transparente); renombre de `tipo` y `procesos_riesgos`. |
| 2026-11-10 | Menú de Matriz de Riesgos con un botón por proceso; renombre de catálogos de riesgos; dashboards por proceso con proceso fijo y lista filtrada. |
| 2026-11-11 | Catálogos de actividades para los 15 procesos de riesgos; animación de botones; renombre `procesos_aia_meps`. |
| 2026-11-12 | Color corporativo verde; modo lectura y acceso de editores (`#editar`, tabla `editores`, RLS); flujo de borrador y "Publicar Cambios". |
| 2026-11-17 | Panel de Información Visual inicial (hecho con Copilot; luego reemplazado). |
| 2026-11-19 | Aspectos e impactos clasificados (tipo automático, impactos filtrados); selector de Actividad/Evento con riesgo relacionado; 15 áreas de aspectos; nueva Información Visual de riesgos y de aspectos; Información Visual de oportunidades y menú Tabla / Información Visual; confirmaciones dentro de la app (sin `window.confirm`); carga diferida de paneles; datos de prueba de aspectos y oportunidades; este documento. |
| 2026-11-25 | Probabilidad de riesgos por última ocurrencia: relacionar un aspecto ambiental con un riesgo lo marca como ocurrido hoy (probabilidad 5) y una tarea diaria la baja según el tiempo transcurrido; historial de cambios de probabilidad; aviso en el modal de Actividad/Evento; P "Automática" en la matriz de riesgos. |
| 2026-11-25 | Información Visual de aspectos: se quitaron el mapa de calor F×S y la distribución por significancia por no aportar valor; la significancia sigue en los indicadores, en "Aspectos por área" y en la tabla de los más significativos. |
| 2026-11-25 | Significancia de aspectos en solo dos niveles (No significativo / Significativo), en verde y rojo; el valor F × S se conserva para la prioridad. El nombre del nivel ahora se toma completo (lo que va antes de ":"). |
| 2026-11-25 | Materializaciones de aspectos: "¿Se materializó?" bajo el N. con modal de registro, historial desplegable y F automática según las materializaciones de los últimos 12 meses; componente general `ValorAutomatico` para P y F automáticas. |
| 2026-11-25 | La materialización de un aspecto también actualiza la probabilidad del riesgo relacionado (ocurrencia en la fecha de la materialización); aviso en el modal. |
| 2026-11-26 | Ocurrencia de riesgos calculada desde sus fuentes y reversible: borrar una materialización o cambiar la relación regresa la probabilidad (a la manual si no quedan ocurrencias). Selector "¿Cómo se relaciona?" (preventiva / ya se materializó) al relacionar un riesgo; la preventiva no cambia la P. Se quitó "Hacer manual" de la P. Pruebas de SQL con PGlite. |
| 2026-11-26 | El aviso "Relación preventiva: no cambia la probabilidad" ya no aparece cuando el aspecto se materializó. |
| 2026-11-26 | Nueva área de aspectos "Servicios Generales" (proceso por interruptor; sin matriz de riesgos). Un área puede no tener matriz de riesgos (`procesoRiesgos: null`). |
| 2026-11-26 | Actividades de Servicios Generales cargadas. |
| 2026-11-26 | Columna "Recurrencia" en todas las matrices de riesgos: contador de ocurrencias (directas + aspectos relacionados) con "¿Se materializó?" y registro desplegable; las directas suben/recalculan la P. Componente común `RegistroMaterializaciones` para aspectos y riesgos. |
| 2026-11-26 | Información Visual de riesgos: "Riesgos prioritarios" ahora son los 8 más recurrentes (columna Recurrencia en la tabla); si hay menos, solo se muestran los que tienen recurrencia. |
| 2026-11-26 | Evaluación de Oportunidades por proceso: el botón "Tabla" se reemplazó por los 15 botones de la Matriz de Riesgos; Proceso fijo y antes de Enfoque; "Riesgo y/o Aspecto Relacionado" se elige en un modal (riesgos y aspectos del mismo proceso, sin modificarlos); Vigencia de OP automática (+1 año). Se actualizó `seed_oportunidades_prueba.sql`. Migración `20261127000000`, probada en PGlite. |
| 2026-11-26 | Acciones en la matriz de riesgos: "Folio de Acciones" en "¿Se materializó?"; "¿Cerrar acciones?" en la columna Folio con confirmación; la probabilidad queda en 5 con acciones abiertas y baja desde el cierre validado; efectividad automática ("En Proceso" al cambiar el folio o con ocurrencias sin folio, "No Efectivo" si se vuelve a materializar con folio); lista de Pendientes para editores. Migración `20261127010000`, probada en PGlite. |
| 2026-11-30 | Matriz de Riesgos: Fuente / Actividad, Causa y Consecuencia (y Origen en Oportunidades) con flecha y búsqueda, sin dejar de aceptar texto libre. Flechas de las listas en verde para que se vean pulsables. |
| 2026-11-30 | Matriz de Aspectos: causa, consecuencia, actividad principal y subactividad ahora se pueden escribir para buscar (autocompletado) además de elegir de la lista (`CampoBuscable`). |
| 2026-11-30 | Matrices: al agregar un registro la página baja con transición hasta la fila nueva; botón "Volver al comienzo" abajo a la derecha. Materializaciones: al registrar se muestra un aviso breve en lugar de desplegar la lista; "N veces" abre la lista en un modal. |
| 2026-11-30 | Botón "Partes Interesadas" en la portada, con su archivo (imagen o PDF) como la Política Integral. Migración `20261130000000`, probada en PGlite. |
| 2026-11-27 | Modo editor: al editar un botón se le puede cargar un icono pequeño a la izquierda del nombre (con vista previa; se publica con "Publicar Cambios"). Migración `20261128050000`, probada en PGlite. |
| 2026-11-27 | "Editar disposición" pasa a ser **"Modo editor"**: además de ordenar, un lápiz en cada botón y en el título abre un modal con vista previa para cambiar nombre y color (títulos: solo texto). Corregido: guardar sin cambios activaba "Publicar cambios" (ahora no se escribe nada si no cambió; lo que vuelve al original se borra; sin columnas de auditoría en estas tablas). Migración `20261128040000`, probada en PGlite. |
| 2026-11-27 | "Editar disposición" (solo editores, abajo a la derecha de cada menú): arrastrar los botones para elegir su orden; se publica con "Publicar Cambios". Migración `20261128030000`, probada en PGlite. |
| 2026-11-27 | Botón "Certificados" en la portada: ISO 14001 2015 e ISO 9001 2015, cada uno en Inglés, Español y Portugués, con su archivo (como la Política Integral). Una sola tabla y un solo bucket para los 6; el servicio de documentos admite tablas con varias filas (`fila`). Migración `20261128020000`, probada en PGlite. |
| 2026-11-27 | Botón "Misión, Visión y Valores" en la portada, igual que la Política Integral. Las dos pantallas usan un solo componente (`DocumentoArchivo`, antes `PoliticaIntegral`) y un solo servicio (`documentos.ts`, antes `politica.ts`). Migración `20261128010000`, probada en PGlite. |
| 2026-11-27 | Los correos se muestran solo como usuario (lo que va antes de "@"): barra del editor, "Subido por" de la Política Integral y quién registró cada materialización (`usuarioDe` en `src/utils/usuario.ts`). En la base se sigue guardando el correo completo (auditoría). |
| 2026-11-27 | Botón "Política Integral" en la portada: los editores suben una imagen o PDF (Supabase Storage) y el modo lectura lo ve al publicar. Migración `20261128000000`, probada en PGlite (con Storage simulado). |
| 2026-11-26 | Cuando la probabilidad automática baja de 5 a 4, la efectividad vuelve sola a "Efectivo". Migración `20261127020000`, probada en PGlite. |
| 2026-11-26 | Información Visual de oportunidades filtrada por Proceso (antes por Enfoque); nueva tarjeta "Viabilidad por proceso"; "Viabilidad por enfoque" queda como gráfica informativa. |

---

## 17. Observaciones y pendientes

| # | Observación | Riesgo / acción sugerida |
|---|---|---|
| 1 | La carpeta `supabase/` (migraciones y datos de prueba) está en `.gitignore`, así que **las migraciones no están en el control de versiones**. | Para auditoría y recuperación, conviene versionarlas (al menos `supabase/migrations/`) o respaldarlas en otro lugar. Hoy solo existen en esta máquina. |
| 2 | Hay **datos de prueba** cargados (riesgos con folio `PRUEBA-…`; aspectos y oportunidades si se ejecutaron sus archivos). | Borrarlos y publicar antes de usar el sistema con información real. |
| 3 | Los procesos de riesgos se identifican por **nombre de texto** (por ejemplo "Cadena Suministro" sin "de"). | Si se renombra un proceso en `procesos_riesgos`, hay que actualizar `matricesRiesgos.ts` y `aspectos.tsx`; de lo contrario esa matriz deja de mostrar sus registros. |
| 4 | Algunas tablas usan "riesgo" en singular (`actividad_riesgo_gvc`, `actividad_riesgo_ap`). | Inconsistencia solo de nombre; no afecta el funcionamiento. |
| 5 | La publicación es **global** (las tres tablas a la vez). | Si se requiere publicar por módulo o por proceso, hay que extender `publicar_cambios()`. |
| 6 | El botón "Relacionar riesgo" ofrece riesgos del **borrador** al editor. Si se relaciona un riesgo que aún no se publica, el visitante ve su número con el aviso "no está disponible en esta vista" hasta publicar. | Comportamiento esperado; publicar resuelve. |
| 7 | Los nombres de catálogos se cargaron tal como los entregó el área. Hay duplicados intencionales (la misma subactividad en dos principales) y algunas erratas conservadas a petición. | Revisar con el área responsable si se desea depurar. |
| 8 | El `README.md` del proyecto es la plantilla de Vite y no describe el sistema. | Este documento lo sustituye como referencia. |
| 9 | Existe una carpeta vacía `sistemadegestion/utils/` de una estructura anterior. | Puede eliminarse; no la usa el código. |
| 10 | Las relaciones existentes antes de `20261126000000` quedaron como **preventivas**, salvo las que ya habían marcado ocurrencia (esas quedaron "Materializado"). Volver a ejecutar `seed_aspectos_prueba.sql` ya **no** sube la probabilidad de los riesgos: sus relaciones entran como preventivas. | Si alguna relación existente debe contar como ocurrencia, editarla y elegir "Porque ya se materializó". |
| 11 | La lógica en SQL se prueba en PGlite (sección 15), pero no contra Supabase: `pg_cron`, permisos y RLS reales solo se pueden comprobar ahí. | Verificar en Supabase después de aplicar las migraciones (sección 14). |
| 12 | Los cortes de frecuencia 4–11 (Periódica) y 12+ (Continua) son una propuesta: `frecuencia_aia` no da números para esos niveles. | Confirmarlos con el área; se cambian en `frecuencia_por_materializaciones()`. |
| 13 | La lógica en SQL de materializaciones (triggers, recálculo, tarea diaria) no se probó automáticamente por la misma razón que el punto 11. | Verificar en Supabase con las consultas de la sección 14. |
| 14 | Las materializaciones de un aspecto cuentan como ocurrencia de su riesgo **aunque la relación sea preventiva** (decisión tomada para respetar "si se registra que se materializó, que se actualice la probabilidad"). | Si solo deben contar las relaciones "Materializado", se cambia una condición en `fecha_ocurrencia_fuentes()`. |
| 15 | Servicios Generales no tiene matriz de riesgos asociada. | Si debe relacionar riesgos, indicar de qué matriz y cambiar `procesoRiesgos` en `aspectos.tsx`. |
| 16 | `20261127000000` elimina el texto libre `riesgo_aspecto` de las oportunidades (los 5 registros de prueba tenían textos como "Aspecto: Consumo de agua"). | Las relaciones se vuelven a hacer desde el modal. Si había datos reales en esa columna, respaldarlos antes de ejecutar la migración. |
| 17 | Las oportunidades con un proceso sin equivalente en la matriz de riesgos (p. ej. "Gestión Estratégica", "Optimización y seguridad de los procesos") conservan su nombre y **no aparecen en ningún dashboard**. Hoy no hay ninguna (las 5 existentes sí tienen equivalente). | Si aparecen, cambiarles el proceso por SQL o agregar ese proceso a la matriz de riesgos. |
| 18 | Al cerrar acciones la efectividad no cambia: pasa a "Efectivo" hasta que la probabilidad baja de 5 (un mes después del cierre). No se revierte la efectividad si se borra la ocurrencia que la cambió. | Revisar a mano si se borró una ocurrencia por error. |
| 19 | Los riesgos con ocurrencias previas a `20261127010000` quedaron con sus acciones "cerradas" en la fecha de su última ocurrencia (para no subir su probabilidad de golpe). Al 26/11/2026, en lo publicado, son los riesgos 71, 83 y 84 (los tres con P = 5, así que no cambian hoy). | Si deben quedar abiertos, poner `acciones_cerradas = null` en esos riesgos (borrador y publicada) y recalcular. |
| 20 | Los buckets de documentos son **públicos**: un archivo del borrador se puede abrir si alguien conoce su URL (lleva un identificador aleatorio y la app no la muestra al modo lectura). | Si el borrador debe ser estrictamente privado, cambiar a bucket privado con URLs firmadas. |
| 21 | Al publicar un archivo nuevo (en cualquiera de los documentos), el publicado anterior queda en el bucket (no se borra solo). | Borrarlo a mano desde Storage si se quiere ahorrar espacio. |
| 22 | La lógica de Storage (bucket y políticas) no se pudo probar fuera de Supabase: en PGlite se simuló el esquema `storage`. | Después de ejecutar la migración, subir un archivo de prueba y publicarlo. |
| 23 | El orden y la personalización de los menús se guardan por el **nombre original** del botón en el código. Renombrarlo desde el Modo editor no afecta, pero si se cambia el nombre **en el código**, el botón pierde su lugar, nombre y color hasta que se vuelvan a ajustar. | Volver a usar el Modo editor después de un cambio así en el código. |
| 24 | Las tablas de los menús no guardan quién hizo cada cambio ni cuándo (se quitaron para que "Publicar cambios" no se active sin cambios reales). | Si se necesita esa auditoría, agregar una tabla de historial aparte que no participe en la comparación. |
| 25 | Un icono que estaba publicado y se reemplaza queda en el bucket `iconos-menus` después de publicar el nuevo (igual que los documentos). | Borrarlo a mano desde Storage si se quiere ahorrar espacio. |
