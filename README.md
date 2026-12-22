# Sistema de Gestión Integral — Documentación técnica

> Documento de referencia para desarrollo, operación y auditoría.
> Se actualiza con cada cambio del sistema (ver [Historial de cambios](#16-historial-de-cambios)).
>
> **Última actualización:** 2026-12-22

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
- **Botones creados desde el sitio** ("Crear", junto a "Modo editor", en cualquier menú): páginas con sus propios botones, **tablas** diseñadas por los editores (por ejemplo, una matriz de desechos) y **archivos** (imagen o PDF), sin programar (sección 2.7).
- **Criterios de evaluación** de cada matriz: matriz de cálculo, niveles (nombre, color, rango), escalas (incluso agregar o quitar niveles) y cálculos automáticos. Todos los consultan; los editores los ajustan desde el sitio, sin programar (sección 2.6).

Cada matriz tiene una **tabla editable** (para editores autorizados) y un panel de **Información Visual** con indicadores y gráficas.

**Quién la usa:**

| Perfil | Qué puede hacer | Cómo entra |
|---|---|---|
| Visitante (consulta) | Ver tablas y paneles con la información **publicada**. No puede crear, editar ni borrar. | Abre la dirección del sitio. No hay inicio de sesión. |
| Editor autorizado | Crear, editar y borrar registros en un **borrador**; publicar los cambios para que los vean los visitantes; ajustar los criterios de evaluación (se aplican de inmediato). | Abre `sitio/#editar` e inicia sesión con correo y contraseña. |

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
- **Comentarios en Evento / Riesgo, Causa y Consecuencia / Impacto** (2026-12-22; migración `20261222000000_comentarios_riesgos`): al llenar o editar el registro, junto a cada uno de esos tres campos hay un botón **"i"** que abre una ventana para escribir un comentario (aclaraciones o contexto del dato; hasta 2000 caracteres), con **Aceptar**, **Cancelar** y, si ya hay uno, **Quitar comentario**. Con comentario, el botón se ve relleno. El comentario se guarda al guardar el registro y pasa por el borrador y **Publicar Cambios** como lo demás. En la tabla, si la celda tiene comentario, aparece el botón "i" junto al valor (para todos, también en el modo lectura) y abre el comentario. **No es el valor de la celda:** la búsqueda, los filtros, el orden, la impresión y la Información Visual solo usan el valor (los botones no cuentan como texto de la celda). En **Exportar a Excel** y en el **Respaldo en Excel** la celda lleva solo el valor y el comentario va como **nota de Excel** de esa celda (sección 2.11). Sí queda en el historial del registro ("Comentario de Causa: antes → después"), vuelve al restaurar un borrado y cuenta como cambio para el resaltado. Si se renombra o se oculta la columna en "Editar estructura", el comentario la sigue. Piezas: `CampoComentario` (campo con su "i" y la ventana), `VerComentario` (celda con comentario) y `BotonInfo` (estado relleno). **Desde `20261222020000` (mismo día)** ya no son tres columnas fijas: cualquier columna de las matrices y de las tablas creadas puede permitir comentarios (sección 2.7, «Permitir comentario»); estas tres quedaron marcadas y sus comentarios pasaron a la columna `comentarios`.
- **P automática:** si el riesgo tiene ocurrencias, la probabilidad la calcula la base de datos (sección 8.5): queda en 5 mientras sus **acciones estén abiertas** y, desde que se validan cerradas, baja sola con el tiempo. En la tabla aparece como "Automática · ocurrió dd/mm/aaaa · acciones abiertas" o "Automática · acciones cerradas dd/mm/aaaa" y no se puede cambiar a mano. Si se quitan las ocurrencias, vuelve sola a la probabilidad capturada a mano.
- **Folio (acciones):** muestra el folio y, si tiene uno (distinto de NA), el estado de sus acciones: "Acciones abiertas" o "Cerradas el dd/mm/aaaa" (visible para todos). Con acciones abiertas, los editores ven **"¿Cerrar acciones?"** con una casilla a la derecha; al marcarla se pide confirmación ("Esta acción validará que las acciones del folio X han sido cerradas…", Aceptar / Cancelar). Al aceptar, ese día es el día 1 desde el que baja la probabilidad (función `cerrar_acciones_riesgo`). Sin folio no se pueden cerrar.
- **Efectividad en el Periodo:** Efectivo / No Efectivo / En Proceso. Cambia sola (sección 8.7):
  - al cambiar el folio → "En Proceso";
  - cuando la probabilidad automática baja de 5 (a 4, un mes después del cierre de acciones) → "Efectivo";
  - con cada ocurrencia nueva → "No Efectivo" si el riesgo ya tenía folio (las acciones no lo evitaron) o "En Proceso" si no tenía (NA).
- **Pendientes (solo editores):** arriba de la tabla aparece la lista "Pendientes" con un renglón "Actualizar las Acciones y el Folio del Riesgo N. x" por cada riesgo del proceso que se materializó y necesita acciones, con el motivo (por ejemplo "Se materializó el aspecto ambiental N. 137 (20/11/2026)"). Se marcan como hechos solos al cambiar el folio del riesgo (en la fila o en "¿Se materializó?"). El modo lectura no los ve.
- **Pendientes de todos los procesos (solo editores):** lo agregué el 2026-12-21. En el menú de Matriz de Riesgos, el botón **Pendientes** (debajo de la línea, junto a Criterios de evaluación) abre una pantalla con los pendientes sin resolver de todos los procesos, agrupados por proceso en el orden del menú: cuántos riesgos tiene cada uno, cada riesgo con su evento y sus motivos, y **Abrir la matriz** para ir a resolverlos. Si no hay, dice "No hay pendientes en ningún proceso". Lee la misma tabla `pendientes_riesgo` (sin migración); el botón no aparece sin sesión y, si la sesión se cierra en esa pantalla, se vuelve a la portada. Piezas: `PendientesProcesos`, `leerPendientesTodos` en `src/services/riesgos.ts`.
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
| Cada tabla creada desde el sitio | `InformacionTabla` | La primera columna de lista de opciones (si la tiene) | Se arma sola con sus columnas, sin configurar nada (ver sección 2.7, "Información Visual"). |

**Reglas comunes:**

- **Qué datos muestran:** el visitante ve lo **publicado**; el editor ve su **borrador**, y el panel lo indica con una etiqueta.
- **Filtrar con clic:** al hacer clic en el nombre de un proceso, área o enfoque en las barras apiladas, todo el panel se filtra por ese valor.
- **Niveles y sus colores:** salen de la base (`evaluacion_*`: nombre, color y si cuenta en el indicador principal), los mismos que se editan en "Criterios de evaluación" (sección 2.6). Si se renombra, agrega o quita un nivel, las gráficas y el indicador («Requieren atención», «Conviene abordar», «Significativos») lo reflejan sin cambiar código.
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

### 2.6 Criterios de evaluación (editables desde el sitio)

Primera fase del plan para que el sistema **no dependa de un programador** para ajustar sus fórmulas (fases siguientes en la sección 17, punto 31). Migraciones `20261202000000_criterios_editables` (valores) y `20261202010000_criterios_estructura` (nombres, colores y número de niveles).

Botón **Criterios de evaluación** en los menús de Matriz de Riesgos, Evaluación de Oportunidades y Matriz de Aspectos (junto a Información Visual). Cada pantalla muestra, en tarjetas:

| Tarjeta | Qué muestra | Qué puede cambiar un editor |
|---|---|---|
| **Matriz de cálculo** | El valor donde se cruzan las dos escalas (S×P, I×T o F×S), con el color del nivel en que cae. | El valor de cada celda, de 1 al número de celdas (25 con 5×5; 16 con 4×4; 30 con 6×5…). Si una escala gana niveles, aparecen filas o columnas nuevas **vacías y marcadas** para llenarlas. El color se actualiza mientras se escribe. |
| **Niveles de riesgo / viabilidad / significancia** | Cada nivel con su color, su rango ("del 9 al 13"), lo que indica y si cuenta en el indicador principal de la Información Visual. | **Nombre**, **color** (paleta de 12 colores claros o medios, para que el número oscuro se lea encima), dónde termina (el siguiente empieza en el número que sigue; el último siempre llega al máximo), descripción, si **cuenta** en el indicador («Requieren atención», «Conviene abordar», «Significativos») y **agregar o quitar** niveles (de 2 a 10). |
| **Probabilidad automática** (solo riesgos) | Un renglón por nivel de la escala de Probabilidad: hasta cuántos meses desde el cierre de acciones aplica cada uno (sección 8.5). | Los meses de cada nivel (1–120, menos conforme sube el nivel; el más bajo no lleva). Si la escala gana un nivel, aparece su renglón con el campo marcado. |
| **Frecuencia automática** (solo aspectos) | El periodo que se cuenta y, por nivel de la escala de Frecuencia, hasta cuántas materializaciones aplica (sección 8.6). | Periodo (1–60 meses) y el tope de cada nivel (0–999, más conforme sube el nivel; el más alto no lleva: "o más"). |
| **Escala de …** (una por eje) | Qué significa cada nivel de la escala. | **Nombre** y descripción de cada nivel; **insertar** un nivel en cualquier lugar (antes del primero, entre dos o después del último) y **quitar** niveles (de 2 a 10). |
| **Resaltado de cambios** | Si las filas que un editor modifica se resaltan, con qué color y cuánto dura (sección 2.10). | Si se usa, el **color** (6 colores claros u "Otro color") y la **duración** (1 a 120 días, meses o años). Se guarda junto con lo demás y aparece en el resumen antes de confirmar. |
| **Historial de cambios** (solo editores) | Los últimos 12 cambios de criterios de la sección: qué parte, quién (solo el usuario) y cuándo. | **Volver a como estaba** en el último cambio de cada parte (ver abajo). |

- **Modo lectura:** ve lo mismo, sin barra de edición ni historial.
- **Se edita toda la pantalla a la vez:** **Editar criterios** (en la barra arriba de las tarjetas; no se mueve al bajar) → cambios en cualquier tarjeta → **Guardar** o **Cancelar**. Se guarda todo junto porque las partes dependen entre sí: una escala con más niveles agranda la matriz, cambia el máximo de los niveles y agrega un renglón a la regla automática.
- **Guardar en dos pasos:** primero la base **revisa** todo sin escribir nada (`guardar_criterios` con `aplicar = false`) y devuelve qué va a pasar ("La escala de Severidad pasa de 5 a 6 niveles…", "Se quita «2: Menor» de Severidad: 3 registros pasan a «1: Insignificante»", "Se recalculará ahora la probabilidad automática…"). Esa lista aparece en la confirmación; al confirmar se guarda (`aplicar = true`). Si no cambió nada, avisa "Sin cambios: no se guardó nada". Si algo no es válido, la barra muestra el mensaje de la base (p. ej. "Matriz: falta el valor donde se cruzan Severidad 1 y Probabilidad 4") y se sigue editando.
- **Los registros conservan su nivel:** cada nivel de escala recuerda de qué nivel guardado viene. Si se inserta un nivel en medio, los registros que estaban en "4: Probable" quedan en "5: Probable" (borrador y publicados, en una sola transacción). Los de un nivel que se quita pasan al nivel conservado de abajo (o al de arriba si era el más bajo). Debe conservarse al menos un nivel de la escala actual y los existentes no se pueden reordenar.
- **Se aplica de inmediato:** a diferencia de los registros, los criterios **no pasan por "Publicar Cambios"**: al guardar, los ven todos (borrador y modo lectura). Cada parte que cambió queda en `historial_criterios` con el antes y el después.
- **Volver a como estaba** (2026-12-21; sin migración): en el historial, el cambio más reciente de cada parte (matriz, niveles, cada escala, periodo de frecuencia, resaltado) tiene ese botón. No guarda nada: abre la edición con esa parte como estaba **antes** del cambio (lo demás, como está hoy) y un aviso arriba («Cargué «Niveles de riesgo» como estaba antes del cambio del …»); se revisa y se guarda con **Guardar** y su resumen, como cualquier cambio, y queda en el historial. No se ofrece mientras se edita. Si ese cambio **agregó o quitó niveles** de una escala (lo que movió el número de los registros), o si después la matriz cambió de tamaño, no se carga y dice por qué: eso se regresa a mano insertando o quitando el nivel. En las tablas creadas funciona igual (matriz de cruce, niveles, cada escala y resaltado). Lo arma `src/utils/deshacerCriterio.ts` con el «antes» que ya guardaba `historial_criterios`.
- **Cómo se protege:** el navegador nunca escribe directo en estas tablas. Solo llama a `guardar_criterios(clave, datos, aplicar)`, que exige ser editor, solo conoce tres secciones fijas (sus tablas están escritas en la base, en `criterios_def`; nunca recibe un nombre de tabla) y valida todo (sección 9.2).
- **Textos y gráficas que se actualizan solos:** la explicación de la P automática en la matriz de riesgos ("5 hasta 1 mes, 4 hasta 3 meses… y 1 después"; con acciones abiertas, el nivel más alto) y la de la F automática en aspectos se arman con las escalas vigentes. La Información Visual toma de la base los niveles, su orden, nombres, colores y cuáles suman en el indicador principal. Las descripciones de las escalas ("Ha ocurrido en el último mes") **no** cambian solas al cambiar los meses: hay que ajustarlas en su tarjeta.
- **Piezas:** pantalla `CriteriosEvaluacion` (barra de edición, revisión y confirmación); tarjeta `SeccionCriterio`; `EditorMatriz`, `EditorNiveles`, `EditorEscala`, `ReglaAutomatica`, `HistorialCriterios` (con **Volver a como estaba**; `src/utils/deshacerCriterio.ts`); `Confirmacion` acepta contenido con forma (la lista de avisos). Definición de cada sección (escalas y su columna, matriz y orden de su clave, tabla de niveles, indicador, cálculo automático) y paleta de colores en `src/config/criterios.ts`; servicio `src/services/criterios.ts`; borrador y conversión a lo que espera la base en `src/utils/criterios.ts` (mientras se edita, las celdas se guardan por id de nivel, para que insertar o quitar niveles no revuelva los valores); tipos en `src/types/criterios.ts`.

### 2.7 Crear botones desde el sitio: páginas, tablas y archivos

Segunda fase del plan "sin depender de un programador" (sección 17, punto 31). Migraciones `20261203000000_tablas_personalizadas` (tablas) y `20261203010000_elementos_creados` (botón "Crear" en cualquier menú). Decisiones del 2026-12-03: **crean los editores** (no un rol aparte; el rol de administrador que se planea agregar no se encargará de esto), y en lugar de un botón suelto "Crear tabla" en la portada, un botón **Crear** junto a **Modo editor** en cualquier menú.

- **Crear:** en cualquier menú (la portada, los submenús de Riesgos, Oportunidades, Aspectos, Certificados y las páginas creadas), con sesión de editor, abajo a la derecha: **Crear** (junto a **Modo editor**). Pide el **nombre del botón** (no puede repetir el de otro botón de ese menú, original o renombrado) y **qué hace**:
  - **Página con botones:** abre una página vacía con ese título, con su propio **Crear** y **Modo editor** (se pueden anidar páginas).
  - **Tabla:** lleva al diseñador de tablas ("Siguiente: columnas"), con el nombre ya escrito.
  - **Archivo:** una imagen o PDF, con la misma pantalla que la Política Integral (cargar, reemplazar, quitar).
  - **Proceso** (solo en el menú **Matriz de Riesgos**, desde el 2026-12-22): ver "Procesos y áreas nuevos" abajo.
  - **Área** (solo en el menú **Matriz de Aspectos e Impactos Ambientales**, desde el 2026-12-22): ídem.
- **Procesos y áreas nuevos** (`20261222060000_procesos_creados`, del 2026-12-22; observación 3 resuelta): antes los procesos y las áreas estaban fijos en el código; ahora los agrego desde el sitio.
  - **Proceso:** **Crear** → nombre → **Proceso** → **Siguiente: datos** → **Actividades sugeridas** (opcional, una por renglón: lo que sugiere Fuente / Actividad; se puede escribir cualquier otra) → **Crear**. Aparece su botón en **Matriz de Riesgos** y otro con el mismo nombre en **Evaluación de Oportunidades**, cada uno con su matriz; usan los mismos criterios de evaluación, columnas propias, encabezados y comentarios que los demás procesos, y entran a Información Visual, Pendientes, Respaldo en Excel, Historial y Actividad reciente.
  - **Área:** **Crear** → nombre → **Área** → **Siguiente: datos** → **Procesos del área** (uno por renglón: los valores de la columna Proceso; con uno ya viene puesto, con dos o tres se elige con interruptor, con más de una lista), **Actividades** (cada actividad principal en su renglón y debajo sus subactividades empezando con guion; al menos una) y **Matriz de riesgos relacionada** (para "Relacionar riesgo" y para la Evaluación de Oportunidades de ese proceso: solo procesos creados desde el sitio que no tengan ya un área; o ninguna) → **Crear**.
  - **Cambiar sus datos después:** en su matriz, arriba de la tabla (solo editores), **Datos del proceso** / **Datos del área**. Se aplica al guardar (como los demás catálogos, sin pasar por "Publicar Cambios"); los registros que ya existen se quedan con lo que tienen.
  - **Renombrar:** con el lápiz del **Modo editor**, como cualquier botón. El nombre nuevo se ve en el menú, en la ruta de arriba, en Excel y en el filtro y las gráficas de Información Visual (desde el 2026-12-22 también para los procesos y áreas originales). Los registros no dependen del nombre: llevan `proceso = 'proceso_<id>'` o `area = 'area_<id>'`, así que renombrar no los separa de su matriz.
  - **Ocultar, ordenar y publicar:** como los demás botones creados; los visitantes los ven al publicar. Ocultar el proceso en Matriz de Riesgos lo oculta también en Oportunidades; ocultarlo solo en Oportunidades oculta solo ese. Sin publicar u oculto, los visitantes no pueden leer sus registros ni sus datos.
  - **Eliminar:** con el bote del Modo editor, solo si no tiene registros (ni en el borrador ni publicados). Al eliminar un proceso, el área que lo tenía relacionado se queda sin matriz de riesgos.
  - **Límites:** un proceso o un área no se mueve a otro menú; un área creada solo se relaciona con un proceso creado (los originales ya tienen su área); los procesos y áreas originales siguen en el código (`config/matricesRiesgos.ts` y `config/aspectos.tsx`), y los creados se agregan al cargar el sitio (`config/procesosCreados.tsx`).
  - **Piezas:** `crear_proceso`, `guardar_datos_proceso`, tabla `datos_procesos_creados` y `eliminar_elemento` en la base; `DatosProceso` (ventana de datos), `AccionesProceso` (botón arriba de la matriz) y `registrarCreados` en el sitio.
- **Diseñador de tablas** (`DisenadorTabla`): nombre de la tabla (texto de su botón; único entre todas las tablas), cómo se llama cada registro, en singular ("desecho" → "Agregar desecho"), descripción opcional y columnas (1 a 30) en orden (se **arrastran** desde su asa de seis puntos, a la izquierda del número, con una línea que marca dónde caen; o con las flechas subir y bajar; quitar): nombre, **tipo** (**Texto**, **Número** —acepta "12,5" o "12.5"—, **Fecha**, **Lista de opciones** —2 a 50, cada una con su nombre y, si se quiere, qué significa; se puede pegar una lista con una opción por renglón— o **Sí / No**) y si es **obligatoria**. Vista previa y confirmación. La base (`crear_tabla_personalizada`) crea `tp_<id>` (borrador) y `tp_<id>_publicados` con los mismos permisos que las matrices; cada columna es `c<id de columna>` (el nombre visible vive en `columnas_personalizadas`) y un trigger valida obligatorias y opciones. Al crearla se abre directo.
- **Usar:** el botón nuevo aparece al final de su menú; se ordena, renombra, colorea y se le pone icono con el **Modo editor**, como los demás. Una tabla se captura con el mismo panel de las matrices ("Agregar …", editar, borrar, N.; las obligatorias no se marcan: si falta su dato, al guardar avisa "Completa: …"). Todo pasa por el borrador: los botones nuevos, los registros y los archivos los ven los visitantes al **Publicar Cambios**.
- **Ocultar los botones originales** (`20261203020000`): en el **Modo editor**, también los botones que vienen en el código (Política Integral, Matriz de Riesgos, cada proceso, Certificados, cada norma e idioma…) tienen **bote de basura**; Información Visual y Criterios de evaluación no. Como están en el código no se borran: se **ocultan** (tabla `botones_ocultos`), y solo si no tienen información: una matriz sin registros (ni en el borrador ni publicados), un documento sin archivo (ni en el borrador ni publicado) o un menú sin botones visibles. Si tiene información, no se oculta y se dice por qué ("«TI» tiene 7 registros"). Ocultar no borra ningún dato; el Modo editor muestra la lista **Ocultos** con **Restaurar**. Pasa por "Publicar Cambios" como el orden y la personalización. La revisión de "tiene información" la hace la pantalla (`fijos()` en `App.tsx`, `contenido` de cada botón).
- **Ojo para ocultar cualquier botón** (2026-12-16; sin migración): en el **Modo editor** cada botón principal de un menú, original o creado desde el sitio, tiene un **ojo** junto al lápiz que lo oculta al momento **aunque tenga información** (registros, archivo o botones dentro); no se borra nada. Reemplaza al bote de basura de los originales (que solo ocultaba si estaban vacíos); el bote queda solo en los botones creados, donde sí elimina. Los ocultos, de los dos tipos, aparecen en la lista **Ocultos** con **Restaurar**, y como antes pasan por "Publicar Cambios". Usa la misma tabla `botones_ocultos` (por el nombre original del botón). Información Visual y Criterios de evaluación no tienen ojo. Al crear un botón no se puede usar el nombre de uno oculto del mismo menú. Límite: si una tabla creada oculta se renombra (solo se puede entrando por su dirección), vuelve a verse, porque se oculta por nombre.
- **Lo oculto no se puede ver** (`20261218000000`, del 2026-12-18): cuando se publica un botón oculto, quien no es editor tampoco puede leer lo que hay dentro consultando la base directamente: registros de esa matriz o proceso (y sus materializaciones), su documento o certificado, la tabla o el archivo creado, las páginas y botones dentro de una página oculta, su nombre, color e icono, y su lugar en el orden del menú. Los editores siguen viendo todo. Al restaurar y publicar, todo vuelve a verse. Límites: los nombres de los botones **originales** vienen en el código de la página, así que se sabe que existen (no su contenido); y quien ya tenía guardada la dirección de un archivo puede seguir abriéndolo (las direcciones llevan un código al azar y ya no se pueden obtener de la base).
- **Pantalla de carga al abrir el sitio** (2026-12-18): hasta saber si hay sesión de editor y tener el orden, los ocultos y los botones creados, se muestra solo "Cargando…" (`PantallaCarga`); antes se alcanzaban a ver un momento los botones que luego se ocultaban. `useSesion` (`lista`), `useDisposicion` (`listo`) y `useCreados` (`alDia`) dicen cuándo terminaron para la sesión actual. Si algo tarda más de 10 segundos, se muestra lo que haya.
- **Eliminar lo creado:** en el **Modo editor**, los botones creados tienen un **bote de basura** junto al lápiz; una tabla también tiene **Eliminar tabla** arriba de ella. La base solo elimina lo que está vacío: una página sin botones, una tabla sin registros o un botón de archivo sin archivo (ni en el borrador ni publicado; si los tuvo: quitarlos y publicar primero). Si no se puede, se muestra el motivo.
- **Vistas legibles en Supabase** (`20261207030000`, del 2026-12-07): en la base, cada tabla creada se guarda con nombres técnicos (`tp_<id>`, columnas `c<id>`), para que cambiar un nombre desde el sitio no rompa nada. Para revisarlas o exportarlas desde el panel de Supabase, la base mantiene en el esquema **`vistas`** dos vistas de solo lectura por tabla, con los nombres del sitio: `vistas."<nombre>"` (el borrador) y `vistas."<nombre> (publicado)"` (lo que ven los visitantes). Columnas: «N.», las capturadas con su nombre y en su orden (sin las archivadas) y «Creado»; las calculadas no se incluyen (se calculan al mostrar, no se guardan) y una relación muestra el número del registro relacionado. Se rehacen solas al crear una tabla, cambiar su nombre o sus columnas y se quitan al eliminarla; nunca impiden esas operaciones (leen los datos con la función `vistas.filas`, así no dependen de la tabla). En el panel: Table Editor → esquema **vistas**.
- **Editar estructura** (fase 3, `20261203030000`): botón arriba de cada tabla creada (solo editores); abre el mismo diseñador con la tabla actual. Se puede cambiar el nombre de la tabla (también el de su botón, que conserva su lugar y personalización), cómo se llama cada registro, la descripción, el nombre, lo obligatorio, las opciones y el orden de las columnas, y **agregar** columnas. **Archivar** una columna la deja de mostrar y de exigir sin borrar sus datos (se puede **desarchivar**); **eliminarla** (bote) solo procede si nunca tuvo datos. El **tipo** de una columna guardada no cambia. Protecciones (las aplica la base): no se hace obligatoria una columna con registros vacíos (ni se agrega una columna nueva obligatoria a una tabla con registros), no se quita una opción en uso, debe quedar al menos una columna sin archivar. Se aplica de inmediato (es estructura, no datos).
- **"Relación con…"** (tipo de columna, fase 3): guarda un registro de otra tabla creada o de una matriz (Matriz de Riesgos, Evaluación de Oportunidades, Matriz de Aspectos). Se elige con un campo de búsqueda ("N. 3 · Derrame (MASH)"; en tablas creadas, su primera columna visible). En el borrador es una **llave foránea real** (`on delete restrict`): no se puede borrar un registro (ni un riesgo, oportunidad o aspecto) al que otro apunta —se avisa "No se pudo borrar: un registro de otra tabla está relacionado con este"—, y no se puede eliminar una tabla a la que apunta una columna de otra. La copia publicada no lleva la llave (la publicación la reemplaza completa).
- **Editar estructura de las matrices originales** (`20261203040000`): en los menús de Matriz de Riesgos, Evaluación de Oportunidades y Matriz de Aspectos, debajo de la línea, el botón **Editar estructura** (solo editores). Abre el diseñador en modo matriz:
  - **Columnas de la matriz** (las del código): cambiar el texto del encabezado (vacío = el original) y **ocultar** las que no alimentan cálculos, Información Visual ni relaciones y no son obligatorias: en Riesgos, Fecha de incorporación, Fuente / Actividad, Causa, Consecuencia / Impacto y Control; en Oportunidades, Antecedentes; en Aspectos, ¿Real o potencial? y Controles operacionales. Las demás aparecen como **Fija** (la base rechaza ocultarlas). Ocultar no borra datos: se siguen guardando como estaban.
  - **Columnas propias:** igual que en las tablas creadas (tipos, obligatorias, opciones, relación, orden, archivar, eliminar sin datos). Valen para **toda la matriz** (todos sus procesos o áreas) y se muestran al final, en el grupo "Información adicional". Una columna propia no puede llamarse como un encabezado de la matriz.
  - Se aplica de inmediato. Los datos de las columnas propias pasan por el borrador y "Publicar Cambios" como el resto del registro.
- **Columnas calculadas y matrices de cruce** (fase 4, `20261204000000`): tipo de columna **Calculada**, en tablas creadas y en columnas propias de las matrices. No se captura ni se guarda: la pantalla calcula su valor al mostrar cada registro (y como vista previa al editarlo), así nunca queda desactualizado. Qué calcula se elige de una lista fija, sin fórmulas libres:
  - **Operación entre números:** +, −, ×, ÷ entre dos columnas de número (o una y un número fijo). ÷ 0 = sin valor.
  - **Una fecha más un tiempo:** días, meses o años (31 de enero + 1 mes = 28 o 29 de febrero).
  - **Días entre dos fechas:** columnas de fecha u "Hoy" (negativo si la segunda ya pasó).
  - **Condición:** si una columna es igual / distinta (o, si es número, mayor / menor) a un valor, muestra un texto; si no, otro.
  - **Cuántos registros relacionados tiene:** cuenta los registros de otra tabla cuya columna "Relación con…" apunta a cada uno.
  - **Matriz de cruce (nivel con color):** dos columnas de lista (cada opción es un nivel del eje, en su orden), el **valor (peso) de cada cruce**, de 1 a 999 y repetible (como en las matrices originales: sirve para declarar prioridades; desde `20261207010000` ya no está limitado a filas × columnas, así que se puede, por ejemplo, dar el doble de peso a un eje), y niveles con nombre, rango y color (como "Criterios de evaluación"). Los niveles no dependen de lo escrito en la matriz (desde `20261207020000`): se pueden definir antes; los intermedios van de 1 a 998, contiguos, y el último sigue **en adelante** (hasta 999). Se muestra como la insignia de nivel de las matrices (número y nombre). En el editor, la cuadrícula se dibuja igual que el mapa de calor de la Información Visual: la última opción de las filas arriba y las columnas abajo, con el nombre de cada eje.
  Una calculada solo usa columnas que estén **antes** que ella (no hay ciclos) y puede usar otras calculadas. La base valida tipos y referencias; no se puede quitar una columna que use una calculada ni la relación que usa un conteo. No pueden ser obligatorias. Piezas: `EditorCalculo` (configurar el cálculo y la matriz de cruce), `src/utils/calculos.ts` (motor: `calcularFila`).
- **Información Visual** (fase 5, sin migración): botón **Información Visual** arriba de cada tabla creada, **para todos** (el visitante ve lo publicado; el editor, su borrador, con la etiqueta de siempre). No se configura: cada columna da su gráfica según su tipo, y las calculadas cuentan con su valor calculado (mismo motor, `calcularFila`):
  - **Registros:** cuántos hay (indicador).
  - **Número** (y calculadas de operación, días entre fechas o conteo): total, promedio, mínimo y máximo; las tres primeras como indicadores arriba, las demás en tarjetas. Los registros sin valor no cuentan.
  - **Lista de opciones, Sí / No** (y calculadas de condición): cuántos registros hay de cada valor, en el orden de las opciones, con "Sin valor" al final si hay.
  - **Matriz de cruce:** mapa de calor (los dos ejes, con el color del nivel de cada cruce y cuántos registros caen ahí) y distribución por nivel (solo cuentan los registros con los dos ejes llenos).
  - **Fecha** (y calculadas de fecha más tiempo): registros por mes, los 12 meses más recientes con registros.
  - **Relación con…:** los 8 registros relacionados más veces ("N. 1 · Derrame (Almacén)").
  - **Texto** y columnas archivadas: no se grafican.
  - **Filtro:** la primera columna de lista de opciones (si la tiene) filtra todo el panel.
- **Criterios de evaluación de una tabla creada** (`20261209000000`, del 2026-12-09): una tabla con al menos una matriz de cruce tiene arriba el botón **Criterios de evaluación**, para todos, con la misma pantalla que las matrices originales (sección 2.6): **Matriz de cálculo** y **Niveles** de cada matriz de cruce (con qué indica cada nivel; el último sigue en adelante), una **Escala** por cada lista que se cruza (nombre y descripción de cada nivel, insertar o quitar) y, para editores, el **Historial de cambios**. Con varias matrices, cada tarjeta dice de cuál es. Los editores cambian todo junto con **Editar criterios**; al guardar se confirma un resumen y se aplica de inmediato (no pasa por "Publicar Cambios"). Se guarda con la misma función que "Editar estructura"; si otra persona cambió la tabla mientras tanto, no se guarda y lo dice. Diferencias con las originales: no hay cálculo automático ni indicador principal, y un nivel en uso **no se puede quitar** (en las originales los registros pasan al nivel vecino). Desde el 2026-12-21 **todas** las tablas creadas tienen el botón, aunque no tengan matriz de cruce: incluye la tarjeta **Resaltado de cambios** (sección 2.10), que en esas tablas es la única.
- **Renombrar, mover o insertar opciones** de una lista (`20261209000000`; en "Editar estructura" o en los criterios): una opción en uso ya se puede **renombrar** —los registros del borrador y publicados, los borrados que aún se pueden restaurar y las condiciones que comparan con ella pasan al nombre nuevo— y los valores de la matriz de cruce **siguen a su opción** aunque cambie de lugar (antes se quedaban en la posición y podían acabar en el cruce equivocado).
- **Botón "i" en las listas** (`20261209000000`): si una lista tiene descrita al menos una opción, al capturar aparece junto a ella el botón **"i"** con lo que significa cada una, como en Severidad o Probabilidad. Vale para tablas creadas y columnas propias de las matrices. Las descripciones se escriben junto a cada opción en el diseñador o en los criterios de evaluación (es el mismo dato).
- **Información Visual opcional** (`20261216000000`, del 2026-12-16): en "Datos de la tabla" (al crearla o en "Editar estructura") la casilla **Mostrar Información Visual**, marcada por defecto. Si se desmarca, la tabla deja de mostrar el botón **Información Visual** (para editores y visitantes) y quien tenga abierta esa pantalla vuelve a la portada; los datos no cambian y se puede volver a marcar. Como el resto de la estructura, se aplica de inmediato. Las tablas que ya existían la tienen marcada.
- **Si algo creado no se puede cargar** (2026-12-16): los botones creados, las tablas creadas y las columnas propias de las matrices se leen por separado (`useCreados`). Si una parte falla, las demás se siguen mostrando, arriba aparece el aviso "No se pudieron cargar … Lo demás se muestra normalmente." con el botón **Reintentar** (`AvisoCarga`), y no se manda a la portada a quien está en una pantalla creada (no se sabe si de verdad dejó de existir). Antes, un solo error ocultaba todo lo creado desde el sitio.
- **Mover a otro menú** (`20261222010000`, del 2026-12-22): en el **Modo editor**, los botones creados (página, tabla o archivo) tienen una **flecha** junto a la papelera que abre **Mover botón**: se elige el menú de destino (la portada, Riesgos, Oportunidades, Aspectos, Certificados, cada norma o una página creada, con su ruta: "Certificados · ISO 9001 2015") y **Mover**. El botón se va con todo lo que tiene (registros, archivo o los botones de la página) y con su nombre, color, icono y si está oculto; aparece al final del menú nuevo y sale del orden del anterior. **Se aplica de inmediato**, también para los visitantes (no pasa por "Publicar cambios", como la estructura). La base no deja mover una página dentro de sí misma ni de una de sus páginas (tampoco aparecen en la lista), ni a un menú donde ya hay un botón con ese nombre (el sitio lo avisa antes). Piezas: `MoverElemento` (la ventana), `moverElemento` (`src/services/elementos.ts`) y la función `mover_elemento` de la base.
- **Permitir comentario** (`20261222020000`, del 2026-12-22): en **Editar estructura**, cada columna tiene la casilla **Permitir comentario** (columnas de las tablas creadas y columnas propias de las matrices) o **Comentario** (columnas originales de las matrices, salvo N.). Con ella, al llenar el registro aparece junto al campo el botón **"i"** para escribir un comentario, y en la tabla la "i" sale en la celda cuando hay uno, igual que los de la Matriz de Riesgos (sección 2.1: no cuentan para búsqueda, filtros, orden, impresión ni Información Visual; van como notas en Exportar a Excel y en el Respaldo; quedan en el historial). Se aplica de inmediato. Quitar la casilla no borra los comentarios guardados: dejan de mostrarse y vuelven si se marca otra vez. Cada registro los guarda juntos en la columna `comentarios` (sección 7.1); la columna se identifica por su encabezado original (las originales de las matrices) o por su campo `c<id>` (las demás), así que renombrar u ocultar una columna no los pierde. Piezas: `src/utils/comentarios.tsx` (`conComentario` envuelve la celda y el campo de una columna), `CampoComentario` y `VerComentario`.
- **Cambiar el tipo de una columna guardada** (`20261222030000`, del 2026-12-22): en **Editar estructura** (tablas creadas y columnas propias de las matrices) el tipo de una columna guardada se puede cambiar entre **Texto, Número, Fecha, Lista de opciones y Sí / No** (Relación con… y Calculada no cambian, ni hacia ni desde ellas; en la lista esos tipos salen deshabilitados). Al elegir otro tipo aparece debajo una **vista previa**: cada valor distinto que tiene hoy la columna (en el borrador y en lo publicado), cuántas veces está y **cómo quedará**; los que no se pueden convertir salen en rojo con el motivo. Si alguno no se puede convertir, **no deja guardar** ("N valores de «x» no se pueden convertir: revisa su vista previa"): hay que corregirlos en la tabla o elegir otro tipo. Al pasar a una lista, el botón **Agregar como opciones los valores que faltan** los agrega a sus opciones. Reglas (iguales en la vista previa, `src/utils/convertirTipo.ts`, y en la base, `columna_convertir`):
  - **a Texto:** todo (números sin ceros de más, fechas como dd/mm/aaaa, Sí / No).
  - **a Número:** textos como 12, -3,5, 12.5 o 1,234.5. De Fecha o de Sí / No, no.
  - **a Fecha:** textos dd/mm/aaaa o aaaa-mm-dd que sean una fecha real. De Número o de Sí / No, no.
  - **a Sí / No:** sí, si, s, x, true, verdadero, 1 / no, n, false, falso, 0 (sin importar mayúsculas ni acentos). De Fecha, no.
  - **a Lista de opciones:** el valor tiene que ser una de las opciones (sin importar mayúsculas) y queda escrito como la opción.
  - Vacío sigue vacío. Se convierten el borrador y lo publicado a la vez (no quedan cambios por publicar) y los borrados que todavía se pueden restaurar (si un valor de esos no se puede convertir, queda vacío para que el registro se pueda restaurar). La base vuelve a revisarlo todo al guardar: si un valor no se puede convertir o una calculada que usa la columna deja de ser válida, no cambia nada. Se aplica de inmediato, como el resto de la estructura. Piezas: `VistaPreviaTipo`, `valoresColumna` (`src/services/tablas.ts`) y `columna_cambiar_tipo` en la base.
- **Títulos de grupo de las matrices** (2026-12-22; sin migración): en **Editar estructura** de cada matriz, debajo de sus columnas, **Títulos de grupo** permite cambiar el texto de los títulos que agrupan columnas en el encabezado ("Evento", "Identificación de riesgos"…, vacío = el original), incluido «Información adicional», el de las columnas propias. Se guardan en `columnas_matriz` como un encabezado más, con la clave `grupo:<título original>`, y se ven en la tabla, al imprimir y en Exportar a Excel. Se aplica de inmediato.
- **Calculadas con las columnas originales de la matriz** (`20261222070000_calculadas_columnas_originales`, del 2026-12-22): en **Editar estructura** de una matriz, una columna calculada propia puede usar también las columnas originales de número, fecha y texto, que aparecen primero en sus listas con el encabezado como se ve. Ejemplos: "Días desde la incorporación" (Fecha de incorporación hasta hoy), "Fecha de revisión" (Fecha de incorporación + 6 meses), "Severidad × Probabilidad", "Impacto × Tiempo", "Frecuencia × Severidad" o "Si Efectividad en el Periodo es No Efectivo → Revisar". Se calcula en pantalla con los datos de cada registro, como las demás calculadas (también la vista previa al editar). Las originales cuentan como columnas que están antes que todas las propias. La base revisa que cada columna exista en esa matriz y sea del tipo correcto; se guardan con el nombre real del campo (`severidad`), así que un encabezado renombrado no las afecta. **Todavía no se puede:** usar las listas originales en una matriz de cruce (sus opciones salen de catálogos que cambian); para eso, una columna propia de lista.
- **Piezas:** `CrearElemento` (ventana "Crear"), `Bienvenida` (botón Crear, botones creados del menú —`extras`—, mover y eliminar en el Modo editor), `MoverElemento` (ventana "Mover botón"), `DisenadorTabla` (con `EditorOpciones`, las opciones de una lista), `AccionesTabla` (descripción, aviso de tabla sin publicar, Información Visual, criterios de evaluación, editar estructura, eliminar), `CriteriosTabla` (criterios de una tabla creada; su borrador en `src/utils/criteriosTabla.ts`; el diseño editable, común con el diseñador, en `src/utils/disenoTabla.ts`), `InformacionTabla` (Información Visual; cálculos en `src/utils/resumenTabla.ts`; datos con `cargarDatosTabla`); `src/config/tablasPersonalizadas.tsx` (`moduloDeTabla`: el `Modulo` genérico de `PanelRegistros` a partir de la definición), `src/services/elementos.ts`, `src/services/tablas.ts`, `src/hooks/useCreados.ts` (con `AvisoCarga` si una parte no carga), `src/types/tablas.ts`; en `App.tsx`, las vistas `menu_<id>` (página; también es la clave de su menú), `tabla_<id>`, `archivo_<id>`, `crear_tabla` e `informacion_tabla_<id>`.

### 2.8 Usuarios (administradores)

Lo agregué el 2026-12-05 para que dar acceso a una persona no dependa de entrar a Supabase. Migración `20261205000000_usuarios` y función del servidor `usuarios` (sección 9).

- **Roles:** **editor** (captura, crea botones y tablas, publica) y **administrador** (lo mismo y además administra usuarios). Un administrador es un editor con un permiso más (columna `admin` de `editores`). El primer administrador es la cuenta `becariogestion.calidad`.
- **Dónde:** en la portada, solo para administradores, debajo de los botones y de una línea separadora, el botón **Usuarios** (se puede renombrar y colorear con el Modo editor, como Información Visual en los submenús). Desde el 2026-12-21 ahí mismo están **Respaldo en Excel**, **Actividad reciente** y **Guía de uso**, para todos los editores (secciones 2.11, 2.13 y 2.14).
- **Pantalla "Usuarios"** (`Usuarios`):
  - **Personas con acceso:** correo, **rol** (lista Editor / Administrador; se aplica al elegir), **último acceso** (último inicio de sesión) ("Nunca ha entrado" o "Sin cuenta todavía"), **acceso dado** (fecha y quién; "Antes de esta pantalla" para los que ya estaban) y las acciones **Asignar contraseña** y **Quitar acceso** (con confirmación).
  - **Agregar usuario** (`AgregarUsuario`): correo, rol y **contraseña inicial** (al menos 8 caracteres), que el administrador entrega a la persona por un medio privado. Crea la cuenta ya confirmada y le da acceso. Si la persona ya tenía cuenta (p. ej. se le había quitado el acceso), se le da acceso y conserva su contraseña (la escrita no se usa; la pantalla lo dice).
  - **Asignar contraseña:** pone una contraseña nueva a alguien con acceso (la anterior deja de servir), para cuando la olvida.
  - **Quitar acceso:** la persona ya no puede editar (queda como visitante); su cuenta se conserva.
  - **Historial:** los últimos 30 movimientos (a quién, qué y quién lo hizo, con fecha).
  - **Protecciones** (las aplica la base): nadie cambia su propio rol ni se quita el acceso a sí mismo (así siempre queda al menos un administrador); un editor que no es administrador no puede listar ni cambiar nada.
- **Mi contraseña:** en el **círculo de perfil** de la barra del editor (todos los editores; el círculo lleva la inicial del usuario y abre un menú con quién inició sesión, **Mi contraseña** y **Cerrar sesión**; se cierra al elegir, al hacer clic fuera o con Escape), cambia la propia contraseña pidiendo la actual (`CambiarContrasena`, el mismo modal de "Asignar contraseña").
- Los cambios de usuarios se aplican de inmediato (no pasan por "Publicar Cambios").
- **Piezas:** `Usuarios`, `AgregarUsuario`, `CambiarContrasena`, `BarraSesion`, `MenuPerfil` (círculo de perfil con Mi contraseña y Cerrar sesión), `src/services/usuarios.ts`, `useSesion` (ahora también dice si es administrador: `es_admin()`); en `App.tsx`, la vista `usuarios` (si se pierde el permiso, vuelve a la portada).

### 2.9 Historial de cambios de los registros

Lo agregué el 2026-12-07 (auditoría). Migración `20261207000000_historial_registros`. Decisiones: lo ven **todos los editores**; los borrados se pueden **restaurar durante 30 días** y después el borrado es **permanente** (no se guardan datos basura); registra **desde que se aplicó** (lo anterior no se puede reconstruir).

- **Qué se registra** (lo hace la base con un disparador en cada tabla: no se lo salta nadie, ni usando la API): en las tres matrices (riesgos, oportunidades, aspectos) y en cada tabla creada desde el sitio (también las que se creen después), en el borrador:
  - **Alta:** el registro completo.
  - **Cambio:** solo los campos que cambiaron, con antes y después. Guardar sin cambios no deja rastro.
  - **Borrado:** copia completa del registro (con sus columnas propias).
  - **Restaurado:** cuando se restaura un borrado.
  - **Quién y cuándo:** el usuario de la sesión. Desde `20261222050000` (2026-12-22) los cambios que hace una tarea automática (el recálculo diario de probabilidad y de frecuencia) **ya no se registran**: eran muchos y no los hace nadie. Los anteriores se conservan y salen como "el sistema (cálculo automático)". Si el cambio de un registro mueve otro (p. ej. una materialización recalcula su riesgo), el movimiento del otro sale a nombre de quien hizo el cambio.
- **Cómo se ve** (solo editores):
  - **Reloj** en cada fila, a la izquierda de editar y borrar: el historial de ese registro, del más reciente al más antiguo. Cada cambio dice "Campo: antes → después" con los nombres de las columnas como se ven (los encabezados renombrados y las columnas propias por su nombre); las fechas en dd/mm/aaaa, las listas separadas por comas (desde el 2026-12-21; antes se veían entre corchetes) y "(vacío)" donde no había nada. Los movimientos de todas las tablas juntos están en **Actividad reciente** (sección 2.13). Altas y borrados tienen "Ver datos" / "Ver cómo estaba".
  - **Historial** arriba de cada matriz o tabla (junto al +): los 200 movimientos más recientes de esa matriz (cada proceso o área por separado) y la pestaña **Borrados (se pueden restaurar)**.
- **Restaurar:** en un borrado de los últimos 30 días, **Restaurar** (con confirmación) lo regresa al **borrador** con su **mismo número** y sus datos; los visitantes lo ven al publicar. Pasa por las mismas validaciones que un registro nuevo (obligatorias, relaciones). Si la tabla cambió desde el borrado, las columnas nuevas quedan vacías y las quitadas se ignoran. Vuelve **con todo lo que tenía** (desde el 2026-12-07):
  - **Lo que se borró con él:** de un riesgo, sus materializaciones y sus pendientes (también los ya resueltos); de un aspecto, sus materializaciones y los pendientes que estas o su relación habían abierto en el riesgo. Con sus mismos números, fechas, notas y quién los registró.
  - **Las relaciones que otros registros tenían con él** (aspectos y oportunidades que apuntaban a él; la base las vació al borrarlo), con el tipo y la fecha de la relación. Si mientras tanto alguno se relacionó con otro registro, ese se queda como está.
  - **Sin efectos de un registro nuevo:** no abre pendientes, no cambia la efectividad ni el folio del riesgo, conserva la fecha de la relación y los valores manuales de probabilidad y frecuencia. Al final se recalculan probabilidad y frecuencia como corresponden hoy (lo mismo que si nunca se hubiera borrado).
  - **En cualquier orden:** si se borraron un riesgo y un aspecto relacionado, da igual cuál se restaure primero; la relación vuelve al restaurar el segundo. Solo cuando el registro mismo apunta a otro que sigue borrado no se puede restaurar, y el mensaje pide restaurar primero ese.
  - **Cómo:** al borrar quedan en el historial (en la misma operación) los borrados de materializaciones y pendientes y los cambios de los registros relacionados; no se ven en la pantalla. Mientras se restaura se apagan los cálculos y el seguimiento de acciones de riesgos y aspectos y se encienden al terminar, en la misma operación (nadie más los ve apagados).
- **Borrado permanente:** una tarea diaria (`limpiar-historial`, 06:15 UTC) quita todo el historial de los registros cuyo último movimiento es un borrado de hace más de 30 días, y el de las tablas creadas que se eliminaron. Al borrar un registro, la confirmación lo dice ("Durante 30 días se puede restaurar desde «Historial»…").
- **Volver al valor anterior** (2026-12-22; sin migración): en un cambio hecho por una persona, cada dato que cambió tiene el botón **Volver al valor anterior** (en el historial de un registro y en el de toda la tabla). Pide confirmación y regresa **solo ese dato** a como estaba antes de ese cambio; lo demás del registro queda como está ahora. Queda en el **borrador** (los visitantes lo ven al publicar) y en el historial como un cambio más. Los cambios del sistema (cálculos automáticos) no lo tienen. Si el dato se calcula solo (por ejemplo, la probabilidad automática o el nivel), la base lo vuelve a calcular y no cambia: el aviso lo explica y sugiere regresar los datos de los que depende. Si el registro se borró, el mensaje pide restaurarlo primero. En un comentario (botón "i") regresa solo ese comentario. `volverValor` (`src/services/historial.ts`); escribe como cualquier edición del sitio (mismas reglas y permisos de editor).
- **Comentarios en el historial** (2026-12-22): los comentarios se guardan juntos en `comentarios`, pero el historial los muestra uno por uno ("Comentario de Causa: antes → después"), también en Actividad reciente (`cambiosVisibles`, `datosVisibles` y `etiquetaHistorial` en `src/utils/historial.ts`). Los de la primera versión (columnas `comentario_*`) se siguen mostrando con su nombre.
- **No entra al historial:** las materializaciones y los pendientes como movimientos visibles (tienen su propio registro con fecha, nota y quién; solo se guarda su borrado, para restaurarlos), los documentos y archivos, los menús, los criterios (tienen su propio historial, sección 2.6), los usuarios (sección 2.8) y la publicación (no cambia el borrador).
- **Piezas:** `HistorialRegistros` (modal: un registro o toda la tabla, pestañas y Restaurar), `PanelRegistros` (botón Historial y texto al borrar), `FilaRegistro` (reloj), `src/services/historial.ts`; en el `Modulo`, `historial` (tabla y filtro, lo pone `tablaRegistros`) y `etiquetas` (nombre visible de cada campo; las matrices en su configuración, las tablas creadas y columnas propias desde sus columnas).
### 2.10 Resaltado de filas con cambios

Lo agregué el 2026-12-21, además del panel de pendientes. Migración `20261221010000_resaltado_cambios`. Decisiones: lo ven **todos** (también el modo lectura); solo cuentan las **ediciones de personas**; aplica a las tres matrices y a las tablas creadas; el color y la duración se eligen en los criterios de cada tabla.

- **Qué se ve:** la fila que un editor modificó se pinta con un color (por omisión amarillo claro, `#fff4ce`) durante un tiempo desde su último cambio (por omisión **un año**). Al pasar el puntero dice "Con cambios el dd/mm/aaaa (resaltada hasta el dd/mm/aaaa)". Los editores lo ven en cuanto guardan la fila; los visitantes, al **Publicar Cambios** (la fecha del cambio es parte de la fila).
- **Qué cuenta:** guardar una fila desde el sitio con algún cambio real y validar el cierre de acciones de un riesgo. **No cuentan:** las altas, los recálculos automáticos (probabilidad, frecuencia y los cambios en cadena que un registro provoca en otro), los cambios de criterios o de estructura (p. ej. renombrar una opción), las restauraciones desde el historial y guardar sin cambios.
- **Cómo lo decide la base:** columna `ultimo_cambio` al final de cada tabla y de su publicada (así "Publicar Cambios" sigue copiando igual). La pone el disparador `zzz_ultimo_cambio` (el último antes de guardar, para ver la fila ya calculada) solo si: hay sesión de una persona, la petición es la edición directa de la fila (PATCH de la API) o `cerrar_acciones_riesgo`, no es un cambio en cadena (`pg_trigger_depth() = 1`), no se está restaurando y la fila cambió de verdad. En cualquier otro caso conserva la fecha que tenía: nadie la puede poner ni quitar a mano. Las tablas creadas después la reciben al crearse (disparador diferido `resaltado_tabla_nueva`, como el historial). No aparece en el historial de registros (`historial_registrar` la ignora).
- **Criterios:** tarjeta **Resaltado de cambios** en los criterios de evaluación de cada sección (Riesgos, Oportunidades y Aspectos: aplica a todas las matrices de la sección) y de cada tabla creada (sección 2.7). Con **Editar criterios** se elige si se usa, el color y la duración, con una muestra de cómo se ve. Se guarda con el resto de la pantalla, se aplica de inmediato (no pasa por "Publicar Cambios") y queda en el historial de criterios como "Resaltado de cambios".
- **Configuración:** tabla `resaltado_cambios` (una fila por tabla: `riesgos`, `oportunidades`, `aspectos_ambientales` o `tp_<id>`; `activo`, `color` en hexadecimal, `cantidad` de 1 a 120 y `unidad` días, meses o años). Sin fila valen los de omisión. Al eliminar una tabla creada se quita su fila.
- **Antes de aplicar la migración** el sitio funciona igual que antes: lee las filas sin `ultimo_cambio` (lo intenta una vez por tabla y, si la base no tiene la columna, sigue sin ella) y los criterios muestran los valores por omisión, pero no resalta nada y guardar el resaltado da error.
- **Piezas:** `CriterioResaltado` (tarjeta), `src/hooks/useResaltado.ts` (`useResaltado` para la tabla y `useResaltadoCriterio` para los criterios), `src/services/resaltado.ts` (lectura, guardado, paleta, duración), `PanelRegistros` → `TablaRegistros` → `FilaRegistro` (clase `con-cambios` y variable `--resaltado`), `tablaRegistros` (`src/services/registros.ts`) lee `ultimo_cambio`.

### 2.11 Respaldo en Excel

Lo agregué el 2026-12-21 para tener un respaldo propio de la información sin entrar a Supabase. Sin migración.

- **Dónde:** en la portada, solo para editores, debajo de la línea separadora: **Respaldo en Excel** (junto a **Usuarios**, que sigue siendo solo de administradores). La pantalla explica qué lleva, tiene el botón **Descargar respaldo**, muestra el avance ("Leyendo 3 de 48: …") y la lista de tablas con cuántos registros salieron de cada una.
- **Qué lleva:** un solo archivo "Respaldo Sistema de Gestión aaaa-mm-dd.xlsx" con:
  - una hoja **Índice** al inicio: hoja, tabla (la ruta completa), registros y observaciones;
  - una hoja por cada matriz de cada proceso o área (Riesgos, Oportunidades y Aspectos) y por cada tabla creada, también las ocultas con el ojo y las que no se han publicado.
- **Cada hoja** es igual a lo que da **Exportar a Excel** en esa tabla sin búsqueda ni filtros: el **borrador** (incluye lo que aún no se publica), con las columnas propias y los encabezados cambiados, los encabezados agrupados, el color de los niveles y las fechas y los números como valores de Excel. Nombre de hoja: "Riesgos · Manufactura EPS"; Excel admite 31 caracteres, así que los nombres largos se cortan (el índice tiene la ruta completa).
- **Comentarios como notas de Excel** (2026-12-22): los comentarios (botón "i"; secciones 2.1 y 2.7: desde el 2026-12-22, de cualquier columna que los permita) van como **nota** de su celda, igual que las que se ponen a mano en Excel: la celda conserva solo su valor (para filtrar y ordenar en Excel) y muestra el triángulo rojo en la esquina; el comentario se ve al pasar el puntero. El archivo lleva por hoja `xl/commentsN.xml` y el dibujo con que Excel muestra cada nota (`xl/drawings/vmlDrawingN.vml`); las hojas sin comentarios no los llevan.
- **Si una tabla no se puede leer,** las demás sí quedan en el archivo, el índice anota cuál y por qué, y la pantalla lo avisa.
- **Qué no lleva:** el historial de cambios y los borrados, los criterios de evaluación, los documentos y archivos, los usuarios ni los menús. Es un respaldo de lo que se ve en las tablas, para consultarlo o para volver a cargar una tabla creada (sección 2.12); no reemplaza un respaldo de la base de datos.
- **Cómo se arma:** en el navegador. Lee cada tabla como al abrirla (catálogos y registros) y dibuja sus celdas fuera de la vista con las mismas columnas que la pantalla, para tomar el mismo texto y color que "Exportar a Excel" (`hojaDeModulo`, `src/utils/hojaModulo.tsx`, con `renderToStaticMarkup` de React, que solo se descarga al pedir un respaldo). El libro de varias hojas lo arma `crearLibro` (`src/utils/xlsx.ts`). No se envía nada a ningún servicio.
- **Piezas:** `RespaldoExcel`, `hojaDeModulo`, `crearLibro` y `nombresHojas` (`src/utils/xlsx.ts`); en `App.tsx`, la vista `respaldo` (sin sesión de editor vuelve a la portada) y `tablasRespaldo()` (qué tablas entran).

### 2.12 Importar desde Excel (tablas creadas)

Lo agregué el 2026-12-21 para cargar muchos registros de una vez en lugar de capturarlos fila por fila. Sin migración. Solo editores y solo en las **tablas creadas**: las matrices tienen reglas propias (escalas, cálculo automático, relaciones, pendientes) y se siguen capturando fila por fila.

- **Dónde:** botón **Importar desde Excel** arriba de la tabla, junto a **Historial**.
- **Qué acepta:** un archivo `.xlsx` o `.csv`, o las celdas copiadas de Excel pegadas en el cuadro. Debe traer una fila con los títulos de las columnas escritos como en la tabla (sin importar mayúsculas ni acentos); se busca entre las primeras 15 filas, así que sirven el archivo de **Exportar a Excel** (con su título arriba) y el del **respaldo** (en un archivo con varias hojas se usa la que más se parece a la tabla, y la revisión dice cuál).
  - Las columnas **calculadas**, **N.** y las que no son de la tabla se ignoran (la revisión dice cuáles). Las columnas que el archivo no trae quedan vacías.
  - Hasta 1,000 filas a la vez. Las filas vacías se saltan.
- **Revisión antes de agregar:** una tabla con el número de fila del archivo, la columna **Revisión** ("Lista" o la lista de errores de esa fila) y los valores; arriba, "N listas para agregar · M con errores (no se agregan)". Se muestran las primeras 200 filas (se revisan todas). Nada se guarda hasta pulsar **Agregar N registros**.
- **Qué revisa en cada columna:**
  - **Número:** "1,234.5" (como lo muestra el sitio) o "12,5".
  - **Fecha:** dd/mm/aaaa, aaaa-mm-dd o una fecha de Excel; una fecha que no existe (31/02) es error. En la revisión se ve como dd/mm/aaaa.
  - **Lista de opciones:** una de sus opciones; el error dice cuáles hay.
  - **Sí / No:** sí, si, x, 1, verdadero… o no, 0, falso…
  - **Relación con…:** el número del registro ("3" o "N. 3"), como lo exporta el sitio ("N. 3 · Aceite usado") o el nombre del registro (en las matrices, con o sin el proceso entre paréntesis) si solo hay uno con ese nombre.
  - **Obligatorias:** "Falta: …". "—" y, en fechas, "NA" cuentan como vacío.
- **Agregar:** uno por uno con la misma función que el botón **+**, así que pasan por las mismas validaciones de la base y cada uno queda en el historial como alta. Van al **borrador** (los visitantes los ven al **Publicar Cambios**). Nunca cambia ni borra los registros que ya hay: importar dos veces el mismo archivo los duplica. Si uno falla, se detiene ahí y dice en qué fila; los anteriores ya quedaron.
- **Cómo lee los archivos:** sin bibliotecas (`src/utils/leerTabla.ts`): el `.xlsx` se descomprime con `DecompressionStream` del navegador y se leen sus hojas; el `.csv` y lo pegado, separados por tabulador, coma o punto y coma. No se envía nada a ningún servicio.
- **Piezas:** `ImportarRegistros` (ventana), `src/utils/leerTabla.ts`, `PanelRegistros` (botón); en el `Modulo`, `importar` (`CampoImportable` en `src/types/registros.ts`), que `moduloDeTabla` arma con las reglas de cada tipo de columna.

### 2.13 Actividad reciente

Lo agregué el 2026-12-21 para ver en un solo lugar qué se ha movido en todo el sitio, sin abrir el Historial de cada tabla. Sin migración: lee el mismo historial de la sección 2.9.

- **Dónde:** en la portada, solo para editores, debajo de la línea separadora, junto a **Respaldo en Excel**: **Actividad reciente**.
- **Qué muestra:** los 100 movimientos más recientes de todas las matrices y tablas creadas juntos (**Cargar más** trae los 100 siguientes), agrupados por día ("Hoy", "Ayer", "Miércoles, 16 de diciembre de 2026"). De cada uno: la hora, si fue **Alta**, **Cambio**, **Borrado** o **Restaurado** (con un color a la izquierda), el registro ("riesgo N. 38"), su matriz o tabla ("Matriz de Riesgos · TI"), quién lo hizo y, en los cambios, hasta 4 campos con antes → después ("y N cambios más" si hay más). El botón **Abrir** lleva a esa matriz o tabla.
- **Filtros:** **Persona**, **Movimiento** (alta, cambio, borrado, restaurado) y **Sección** (Matriz de Riesgos, Evaluación de Oportunidades, Matriz de Aspectos o el menú de cada tabla creada) filtran lo cargado. **Incluir cálculos automáticos** (apagado por omisión) agrega los movimientos del sistema, como el recálculo diario de probabilidad; desde el 2026-12-22 ya no se registran nuevos (sección 2.9), así que solo trae los anteriores.
- **Para el detalle completo o restaurar un borrado:** abrir la tabla y su **Historial** (sección 2.9). Esta pantalla solo lee.
- **Qué entra:** lo mismo que en el Historial de cada tabla. Los movimientos internos que solo sirven para restaurar (materializaciones y pendientes borrados junto con su registro) no aparecen.
- **Pestaña Publicaciones** (bitácora de publicaciones, 2026-12-21; migración `20261221020000_bitacora_publicaciones`): la pantalla tiene dos pestañas, **Movimientos de registros** (lo de arriba) y **Publicaciones**: cada vez que alguien pulsó **Publicar Cambios**, la fecha y hora, quién y qué se publicó, por tabla: en las matrices y tablas creadas, cuántas **altas**, **cambios** y **borrados** con sus números ("Matriz de Riesgos: 1 cambio (N. 3) · 1 borrado (N. 5)"; con más de 15 números, "y N más"); en documentos, menús y correos de contacto, "con cambios"; y los botones y tablas que se publicaron por primera vez ("Tabla nueva: Desechos"). Las 30 más recientes, con **Cargar más**. La matriz (Riesgos, Oportunidades o Aspectos) se nombra completa, sin el proceso: el número del registro lo identifica. Si la migración no está aplicada, la pestaña lo dice y lo demás funciona igual.
  - **Cómo se arma:** `publicar_cambios()`, antes de copiar, compara el borrador con lo publicado tabla por tabla (`cambios_a_publicar`: por `id` donde la tabla lo tiene; si no, cuántas filas difieren) y guarda una fila en `publicaciones` (fecha, usuario de la sesión y la lista). Si no había nada que publicar no se guarda nada. La escribe solo esa función; los editores la leen; nadie la cambia ni la borra desde la API (sección 9.2).
  - **Desde cuándo:** empieza vacía; lo publicado antes de aplicar la migración no aparece.
- **Piezas:** `ActividadReciente` (pestañas), `BitacoraPublicaciones`, `src/services/publicaciones.ts`, `actividadReciente` (`src/services/historial.ts`), `src/utils/historial.ts` (cómo se muestra cada valor, compartido con `HistorialRegistros`); en `App.tsx`, la vista `actividad` (sin sesión de editor vuelve a la portada) y `tablasDelSitio()` (la misma lista de tablas que el respaldo, con cómo abrir cada una).

### 2.14 Guía de uso

La agregué el 2026-12-21 para que cualquier editor sepa hacer lo de todos los días sin preguntarle a nadie. Sin migración.

- **Dónde:** en la portada, solo para editores, debajo de la línea separadora, junto a **Actividad reciente**: **Guía de uso**.
- **Qué tiene:** 12 temas que se abren y cierran, en pasos cortos y con los nombres de los botones como aparecen en el sitio: entrar como editor y la contraseña; borrador y publicación; agregar, editar y borrar registros; buscar, filtrar, ordenar y columnas; exportar a Excel e imprimir; historial y restaurar; criterios de evaluación (con **Volver a como estaba**); filas resaltadas; crear botones, páginas y tablas (con Editar estructura e Importar desde Excel); Modo editor; respaldo, actividad reciente (con la bitácora) y pendientes; usuarios.
- **Mantenerla al día:** el texto está en `src/components/GuiaUso/GuiaUso.tsx` (lista `TEMAS`). Si cambia cómo se hace algo o el nombre de un botón, hay que cambiarlo ahí también.
- **Piezas:** `GuiaUso`; en `App.tsx`, la vista `guia` (sin sesión de editor vuelve a la portada).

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

**Componentes genéricos compartidos por los paneles** (los tres de las matrices y el de las tablas creadas; en este, el filtro es opcional):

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

- `src/utils/graficas.ts` tiene lo común: porcentajes, conteo por categoría, segmentos de efectividad y `colorCss` (acepta una variable CSS o un color directo).
- `src/utils/nivel.ts`: `calcularNivel` (devuelve también el color del nivel), `nivelesGrafica(rangos, mayorPrimero)` (niveles de la base en orden de importancia; en aspectos el valor más alto va primero) y `destacados` (suma y nombres de los niveles que cuentan en el indicador principal).
- `src/utils/resumenRiesgos.ts`, `resumenAspectos.ts` y `resumenOportunidades.ts` tienen lo propio de cada panel.
- `src/utils/resumenTabla.ts` (tablas creadas): qué da cada columna para graficar (`salidaDe`), `estadisticas`, `conteoPorValor`, `porMes`, `masRelacionados` y `resumenCruce` (mapa de calor y niveles de una matriz de cruce).

### 4.5 Interfaz

- **Tema:** variables CSS en `src/index.css`, con el mismo estilo que el sitio de SharePoint "Documentos ISO México" (tema Fluent de Styropek), para que ambos se vean iguales.
  - **Siempre claro:** no cambia a oscuro aunque Windows esté en modo oscuro (igual que el SharePoint).
  - **Colores:** verde principal `#006a36` (`--accent`; `#00512a` al pasar el cursor y `#eff9f4` como fondo suave), texto `#323130` y `#605e5c`, fondo `#f3f2f1`, tarjetas blancas y bordes `#edebe9` / `#c8c6c4`.
  - **Letra:** Segoe UI. **Esquinas:** 4 px (2 px en los botones de la barra del editor); las insignias de nivel y los contadores siguen redondeados.
- **Franja superior (`EncabezadoSitio`):** fija arriba en todas las pantallas (104 px, `--alto-encabezado`), con dos filas como la cabecera del SharePoint:
  - **Arriba**, en verde muy claro: el logo y "Sistema de Gestión Integral" (llevan al inicio) y, a la derecha, la barra del editor (`BarraSesion`: usuario, Publicar Cambios y círculo de perfil), que antes flotaba en la esquina; en modo lectura va sin barra.
  - **Abajo**, en blanco: la **ruta** de la pantalla (p. ej. "Inicio › Matriz de Riesgos › Manufactura EPS"; cada paso lleva a su menú y la pantalla actual va subrayada en verde) y, a la derecha, **Documentos ISO ↗**, que abre el SharePoint en otra pestaña (`SHAREPOINT_URL` en `src/config/sitio.ts`).
  - La ruta sale de `padreDe` y `nombreDe` en `App.tsx`: cada pantalla va al menú al que lleva su flecha "Volver", con el nombre de su botón (el cambiado en el Modo editor, si lo hay).
  - **No se sale a medias:** mientras se edita una fila, se guarda el diseño de una tabla o el Modo editor está abierto, el logo y la ruta quedan desactivados (igual que la flecha "Volver"), con el aviso "Termina o cancela lo que estás editando…" (`useBloquearNavegacion` / `useNavegacionBloqueada` en `src/hooks/useBloqueoNavegacion.ts`).
  - En pantallas angostas: solo el logo arriba y, en la ruta, la pantalla actual y la anterior.
- **Pie de contacto (`PieSitio`):** en todas las pantallas, como la sección final del SharePoint: el texto "Ante cualquier duda relacionada al Sistema de Gestión Integral…" y los botones **Gestión de Calidad** y **MASH** ("Enviar correo"), que abren un correo con el asunto "Consulta del Sistema de Gestión Integral". Se ve también en modo lectura.
  - **Cambiar el correo (Modo editor):** con el Modo editor abierto en cualquier menú, cada botón de contacto lleva un lápiz que abre la ventana "Contacto: …" (`EditarContacto`) para escribir el correo; se valida el formato. Se guarda en el borrador (`contactos_sitio`, `20261221000000`) y el modo lectura lo ve al **Publicar Cambios**. Si no se puede leer la base, el pie usa el correo de `CONTACTOS` en `src/config/sitio.ts`. Los botones no se muestran hasta saber su correo (`useContactos`). La página es una columna (`#root`): franja, pantalla y pie, que queda abajo aunque la pantalla sea corta.
- **Portada:** el título va sobre la foto aérea de la planta (`src/assets/portada.jpg`, la misma del encabezado del SharePoint, reducida a 1920 px), con un degradado verde oscuro a la izquierda y el texto en blanco. Solo en la portada; los submenús no llevan foto. El título se sigue editando con el lápiz del Modo editor.
  - **Cambiar la foto (Modo editor):** con el Modo editor abierto en la portada, el botón **Cambiar imagen** (esquina superior derecha de la foto) abre la ventana "Foto de la portada" (`EditarPortada`): vista previa con el degradado y el título, **Elegir otra foto…** (JPG, PNG o WEBP) y **Volver a la foto original**. Al guardar, la foto se reduce en el navegador a 1920 px de ancho en JPEG y por debajo de 1 MB (`reducirImagen` en `src/utils/imagen.ts`). Se guarda como el icono del elemento `#foto` del menú `inicio` (`FOTO` en `services/disposicion.ts`): misma tabla `personalizacion_menus`, mismo bucket `iconos-menus` y mismo borrado de la foto anterior que los iconos de los botones, así que no necesitó migración. El modo lectura la ve al **Publicar Cambios**; sin foto elegida se usa `src/assets/portada.jpg`. Los botones principales de la portada ocupan el mismo ancho que la foto, repartido en partes iguales (los nombres largos pasan a dos renglones).
- **Botones de los menús:** blancos con borde verde, como las tarjetas de "Accesos del sistema" del SharePoint (así los iconos negros se ven bien); al pasar el cursor se tiñen de verde claro. Los que tienen un color elegido en el Modo editor conservan su relleno.
- **Modales:**
  - Usan `<dialog>` nativo montado en `document.body` (`Modal`).
  - Enfocan el elemento marcado con `data-autofocus` o el primer campo.
  - Escape no cancela la fila en edición.
- **Confirmaciones:** son modales propios (`Confirmacion`), nunca `window.confirm`.
  - Las destructivas (borrar) ponen el botón en rojo y el foco en Cancelar.
- **Animaciones:** los botones principales se levantan e iluminan al pasar el cursor. Quien tenga activado "reducir movimiento" en su sistema no ve desplazamientos ni transiciones de desplazamiento (`src/utils/desplazamiento.ts`).
- **Matrices (todas las tablas):**
  - Al pulsar **+** (agregar), la página baja con una transición hasta la fila nueva (al final de la tabla), la centra en pantalla, regresa la tabla a su primera columna si estaba desplazada a un lado y enfoca el primer campo. Editar una fila existente no mueve la página.
  - **Títulos fijos:** al bajar por la página, la fila de títulos de la tabla se queda justo debajo de la franja superior (con una sombra suave) mientras la tabla está a la vista (`useTitulosFijos`). No usa `position: sticky` porque el contenedor se desplaza a los lados y eso lo anularía: recorre los títulos con `--titulos-y`. Por eso la tabla usa bordes separados (solo derecho e inferior por celda).
  - **Buscar, filtrar, ordenar y exportar** (lo agregué el 2026-12-21; en las tres matrices y en las tablas creadas, para todos, también en modo lectura): una barra arriba de cada tabla (`BarraTabla`) con:
    - **Buscar en la tabla…:** deja solo las filas que tienen todas las palabras escritas, en cualquier columna, sin importar mayúsculas ni acentos.
    - **Filtrar por…:** se elige una columna y luego un valor; cada filtro queda como etiqueta con su ×. Varios valores de la misma columna suman ("Extremo" o "Alto"); de columnas distintas se combinan ("Calidad" y "Extremo"). Se ofrecen las columnas con pocos valores que se repiten (Tipo, Efectividad…) y siempre las escalas y los niveles; en los niveles se filtra por el nombre ("Extremo"), no por el número. Columnas como Evento o Causa no se ofrecen (casi cada fila tiene el suyo): para eso está la búsqueda.
    - **Solo con cambios recientes** (si hay filas resaltadas, sección 2.10).
    - **Columnas** (lo agregué el 2026-12-21): una lista con casillas para elegir qué columnas se ven; el botón dice cuántas hay ocultas ("Columnas (3 ocultas)") y **Mostrar todas** las regresa. La primera (N.) siempre se ve. Solo cambia la vista de quien la usa, no la estructura ni lo que ven los demás. Se recuerda **en ese navegador** (también al cerrarlo; `localStorage`) y **por sección**: ocultar una columna en una matriz de Riesgos la oculta en las de todos los procesos; cada tabla creada tiene las suyas. Las columnas ocultas no se ofrecen en "Filtrar por…", no van a **Exportar a Excel** y no se imprimen (la hoja impresa dice cuáles se ocultaron). La búsqueda sigue buscando también en ellas. Mientras se agrega o edita una fila se ven todas, para poder llenar cualquier campo, y el botón se desactiva. Los encabezados agrupados se ajustan al número de columnas que quedan (`src/utils/vistaTabla.ts`: `leerOcultas` / `guardarOcultas`).
    - **Conteo:** "6 registros", o "Mostrando 3 de 6 registros" con búsqueda o filtros, y cuántos tienen cambios recientes. Si nada coincide, la tabla lo dice con un enlace para quitar búsqueda y filtros.
    - **Exportar a Excel:** (las fechas como fechas de Excel desde el 2026-12-21: se ordenan y filtran como fecha, con formato dd/mm/aaaa; los números como los muestra el sitio —"2,000", "1.5"— como números; lo que empieza con cero, como un folio "00123", se queda como texto para no perder los ceros) descarga un `.xlsx` con lo que se muestra (búsqueda, filtros y orden aplicados). Nombre: la ruta y la fecha ("Matriz de Riesgos · Manufactura EPS 2026-12-21.xlsx"). Lleva título, fecha y hora, si es el borrador (editores) o lo publicado, los encabezados agrupados, el color de los niveles, las listas en renglones dentro de la celda, filtros en los títulos, títulos y primera columna fijos, página horizontal y, desde el 2026-12-22, los comentarios (botón "i") como notas de Excel en su celda (sección 2.11). Se arma en el navegador sin bibliotecas (`src/utils/xlsx.ts`); no se envía nada a ningún servicio.
    - **Imprimir** (lo agregué el 2026-12-21): abre la impresión del navegador (imprimir o **guardar en PDF**) con una hoja limpia: solo la tabla, sin la franja del sitio, la barra, el pie, los botones, la columna Acciones ni las preguntas del editor en las celdas ("¿Se materializó?", "1 vez"). Lleva arriba la ruta, la fecha y hora, si es el borrador o lo publicado, el conteo y la búsqueda, los filtros y el orden aplicados (solo se imprimen las filas que se muestran). Va en hoja horizontal con letra más chica, los colores de los niveles y del resaltado, los títulos repetidos en cada hoja y los textos largos completos. También funciona con Ctrl+P en la pantalla de una tabla (la fecha se pone al abrir la impresión). Son estilos de impresión (`@media print`) en `TablaRegistros`, `BarraTabla`, `PanelRegistros`, `CeldaAcciones`, `VolverArriba` y `EncabezadoSitio` (la franja solo se quita al imprimir una tabla), y la hoja horizontal con `@page horizontal` (`index.css`), así las demás pantallas se imprimen como antes.
  - **Ordenar por columna:** cada título es un botón: primer clic de menor a mayor, segundo de mayor a menor, tercero como estaba. Los números se comparan como números ("9" antes que "10", "2: Menor" antes que "4: Mayor"), las fechas dd/mm/aaaa por fecha y lo vacío va al final. La columna ordenada se ve en verde con su flecha.
  - **Primera columna fija:** al desplazar la tabla a los lados, la columna N. se queda a la vista (`position: sticky`, que sí funciona a lo ancho).
  - **Textos largos con «Ver más»** (lo agregué el 2026-12-21): un texto de más de 150 caracteres o una lista larga (más de 4 elementos) se muestra en 5 renglones y debajo aparece **Ver más**, que abre el resto (**Ver menos** lo vuelve a recortar). El botón solo aparece si de verdad no cabe (se vuelve a medir si cambia el ancho). Aplica solo a celdas de texto y de listas (no a niveles, valores automáticos ni celdas con botones). La búsqueda, los filtros y Excel siguen leyendo el texto completo, y al imprimir se ve completo (`TextoLargo`, desde `FilaRegistro`).
  - **Cómo lee lo que se ve:** búsqueda, filtros, orden y Excel usan el texto que muestra cada celda, leído de la tabla ya dibujada (`useCeldasTabla`, `src/utils/textoCelda.ts`), así funcionan igual en las columnas calculadas y en las tablas creadas sin configurar nada. Se omiten las preguntas para el editor ("¿Se materializó?", "¿Cerrar acciones?") y los botones ("1 vez"). Las filas que no cumplen siguen en la tabla, ocultas, para poder leerlas. La fila que se está editando no se esconde ni se mueve. La búsqueda, los filtros y el orden **se recuerdan** por tabla (desde el 2026-12-21) al salir y volver, mientras la pestaña siga abierta (`sessionStorage`, `src/utils/vistaTabla.ts`); cada matriz por proceso o área tiene los suyos. Las columnas se guardan por su título: si la estructura cambia, lo que ya no existe se ignora. Al cerrar la pestaña se olvidan.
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
(raíz del repositorio)
├─ README.md                  Este documento (es la portada del repositorio en GitHub)
└─ sistemadegestion/          El sistema

sistemadegestion/
├─ index.html                 Página base (idioma es, ícono, título)
├─ package.json               Dependencias y scripts
├─ vite.config.ts             Configuración de Vite
├─ tsconfig*.json             Configuración de TypeScript
├─ .oxlintrc.json             Reglas de Oxlint
├─ .env                       Variables de Supabase (NO se versiona)
├─ supabase/                  Migraciones y datos de prueba (NO se versiona; ver sección 17)
│  ├─ migrations/             Scripts SQL en orden de fecha
│  ├─ functions/usuarios/     Función del servidor (Edge Function): crear cuentas y asignar contraseñas
│  └─ seed_*_prueba.sql       Datos de prueba
└─ src/
   ├─ main.tsx                Punto de entrada
   ├─ App.tsx                 Navegación entre pantallas y sesión
   ├─ index.css               Tema, colores y estilos globales
   ├─ assets/logo.png         Logo (ícono de pestaña y franja superior)
   ├─ assets/portada.jpg      Foto de la planta para la portada
   ├─ components/             Un componente por carpeta (.tsx + .css)
   ├─ config/                 sitio (SharePoint y contactos), campos, riesgos, matricesRiesgos, oportunidades, matricesOportunidades, aspectos, documentos, criterios, tablasPersonalizadas
   ├─ hooks/                  useRegistros, useSesion, usePublicacion, useDisposicion, useCreados, useBloqueoNavegacion, useTitulosFijos, useContactos, useModoEditor, useResaltado, useCeldasTabla
   ├─ services/               supabase, registros, catalogos, riesgos, oportunidades, aspectos, documentos, criterios, tablas, elementos, sesion, publicacion, usuarios, contactos, resaltado, publicaciones
   ├─ types/                  registros, riesgos, oportunidades, aspectos, graficas, criterios, tablas
   └─ utils/                  nivel, lista, fecha, borrador*, graficas, resumen*, relaciones, acciones, usuario, color, criterios, imagen, textoCelda, xlsx, vistaTabla, hojaModulo, leerTabla, historial, deshacerCriterio
```

---

## 6. Navegación

```
Sistema de Gestión Integral (portada)
├─ Matriz de Riesgos
│  ├─ 15 botones, uno por proceso → dashboard de esa matriz
│  ├─ ── Información Visual
│  └─ ── Criterios de evaluación (sección 2.6)
├─ Evaluación de Oportunidades
│  ├─ 15 botones, uno por proceso (los mismos de la Matriz de Riesgos) → dashboard de ese proceso
│  ├─ ── Información Visual
│  └─ ── Criterios de evaluación (sección 2.6)
├─ Matriz de Aspectos e Impactos Ambientales
│  ├─ 16 botones, uno por área → dashboard de esa área
│  ├─ ── Información Visual
│  └─ ── Criterios de evaluación (sección 2.6)
├─ Política Integral → imagen o PDF (editores: agregar / reemplazar / quitar)
├─ Misión, Visión y Valores → imagen o PDF (igual)
├─ Partes Interesadas → imagen o PDF (igual)
├─ Certificados
│  ├─ ISO 14001 2015 → Inglés / Español / Portugués → imagen o PDF (igual)
│  └─ ISO 9001 2015  → Inglés / Español / Portugués → imagen o PDF (igual)
├─ ── Respaldo en Excel (solo editores; sección 2.11)
├─ ── Actividad reciente (solo editores; sección 2.13; pestañas Movimientos de registros y Publicaciones)
├─ ── Guía de uso (solo editores; sección 2.14)
├─ ── Usuarios (solo administradores; sección 2.8)
└─ (botones creados con "Crear", al final de cualquier menú; sección 2.7)
   ├─ Página con botones → sus propios botones (y su propio "Crear")
   ├─ Tabla → su tabla
   └─ Archivo → imagen o PDF
```

- **"Crear" (solo editores):** en cada menú, junto a **Modo editor**, abre la ventana para agregar un botón nuevo a ese menú (sección 2.7). En el Modo editor, los botones creados tienen además un bote de basura.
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
- `comentarios` (jsonb, opcional; `20261222020000`): los comentarios del botón "i" del registro, `{ columna: texto }` (hasta 2000 caracteres cada uno; la base rechaza otra forma con la restricción `comentarios_validos`). La columna se identifica por su encabezado original ("Causa") o por su campo (`c12`). Sin comentarios = `null`. Está en `riesgos`, `oportunidades`, `aspectos_ambientales` y cada `tp_<id>`, y en sus publicadas (al final, en el mismo orden; las tablas que se creen después también la tienen). La Información Visual no la lee. Reemplaza a `comentario_evento`, `comentario_causa` y `comentario_consecuencia` de `riesgos` (`20261222000000`), que se copiaron aquí y se quitaron.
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

**Tablas creadas desde el sitio** (`20261203000000`): `tp_<id>` (borrador) y `tp_<id>_publicados`, con `id`, una columna `c<id de columna>` por columna (`text`, `numeric`, `date` o `boolean`; las de opciones son `text`) y `creado`. Su definición:

| Tabla | Campos | Notas |
|---|---|---|
| `tablas_personalizadas` | id, nombre (único sin distinguir mayúsculas), nombre_registro, descripcion, publicada, informacion_visual (por defecto true; false oculta el botón "Información Visual"), creada_por, creada | `publicada` pasa a true con "Publicar Cambios". Visitantes: solo las publicadas. |
| `columnas_personalizadas` | id, calculo (jsonb, solo calculadas; referencias como campo `c<id>`), tabla_id (o matriz: `riesgos`, `oportunidades`, `aspectos_ambientales` para columnas propias de una matriz), nombre (único por tabla), tipo (`texto`, `numero`, `fecha`, `opciones`, `si_no`, `relacion`), obligatoria, opciones (text[]), orden, archivada, relacion (tabla destino: `riesgos`, `oportunidades`, `aspectos_ambientales` o `tp_<id>`), comentario (permite comentario; `20261222020000`) | El nombre físico de la columna es `c` + id; las de relación son `bigint` con llave foránea en el borrador; las calculadas no tienen columna real. Visitantes: solo las de tablas publicadas. |

Nadie escribe directo en estas dos tablas: solo `crear_tabla_personalizada`, `modificar_tabla_personalizada`, `modificar_columnas_matriz` y `eliminar_tabla_personalizada`.

**Estructura de las matrices originales** (`20261203040000`): `columnas_matriz` (matriz, clave = encabezado original, titulo nuevo o null, oculta y, desde `20261222020000`, comentario). Solo las filas con un cambio (encabezado, oculta o permite comentario); todos la leen; solo la escribe `modificar_columnas_matriz`. Las columnas propias de una matriz son columnas `c<id>` agregadas al final de `riesgos` / `oportunidades` / `aspectos_ambientales` y de su `_publicados`.

**Botones originales ocultos** (`20261203020000`): `botones_ocultos` / `_publicados` (menu, elemento = nombre original del botón; llave primaria las dos). Borrador solo editores (leer, agregar, quitar), publicada para todos; entra en `tablas_a_publicar()`.

**Botones creados** (`20261203010000`):

| Tabla | Campos | Notas |
|---|---|---|
| `elementos_creados` | id, menu (clave del menú: `inicio`, `riesgos`, `menu_<id>`…), nombre (único por menú), tipo (`menu`, `tabla`, `archivo`), tabla_id (solo tablas; al borrar la tabla se borra el botón), publicada, creada_por, creada | Visitantes: solo los publicados. Solo cambia con `crear_elemento`, `crear_tabla_personalizada` y `eliminar_elemento`. |
| `archivos_creados` / `_publicados` | clave (`e<id del botón>`), ruta, nombre, tipo, subido_por, subido | Como `certificados`: una fila por botón de archivo; borrador solo editores, publicada para todos. Archivos en el bucket `archivos-creados` (PDF o imagen, hasta 20 MB). |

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
| Criterios | `parametros_formulas` (una fila, `id` = 1) | Periodo de la frecuencia automática (`frec_meses`: 12; 1–60). Desde `20261202000000`; con `20261202010000` los plazos de la P y los cortes de la F pasaron a sus escalas (`probabilidad_riesgo.meses`, `frecuencia_aia.hasta`). |
| Criterios | Columnas nuevas (`20261202010000`) | `evaluacion_*.color` (color del nivel, `#rrggbb`) y `evaluacion_*.destacado` (cuenta en el indicador principal); `probabilidad_riesgo.meses` (hasta cuántos meses desde el cierre aplica el nivel; el más bajo sin valor); `frecuencia_aia.hasta` (hasta cuántas materializaciones en el periodo; el más alto sin valor). |
| Criterios | `historial_criterios` (criterio, antes, despues, usuario, fecha) | Auditoría de cada cambio de criterios (`matriz:<sección>`, `rangos:<sección>`, `escala:<tabla>`, `parametros`). Solo la leen editores. |
| Registros | `historial_registros` (fecha, usuario, tabla, registro_id, accion, datos, filtro, restaurado, transaccion) | Historial de cambios de las matrices y tablas creadas (sección 2.9): `accion` alta, cambio, borrado o restaurado; `datos` el registro completo o, en un cambio, `{campo: [antes, después]}`; `usuario` vacío = el sistema; `filtro` el proceso o área (matrices); `restaurado` cuándo se restauró un borrado; `transaccion` la operación de la base en que pasó (lo que se borró o cambió junto con un registro comparte la suya). También guarda los borrados de `materializaciones_riesgo`, `materializaciones_aspecto` y `pendientes_riesgo` (para restaurarlos; no se muestran). Solo la leen editores; nadie escribe desde la API. |
| Seguridad | `editores` (email) | Correos autorizados para editar (sección 9). |

**Convención:** en las escalas, `valor` empieza con el número del nivel (por ejemplo "3: Moderada"). La app extrae ese número para calcular.

**Escalas, matrices, rangos y parámetros** se editan desde "Criterios de evaluación" (sección 2.6), solo mediante la función `guardar_criterios`; nadie tiene permiso de escribir directo en esas tablas. El número de niveles de cada escala ya no es fijo (2 a 10): desde `20261202010000` no hay límites `between 1 and 5` en matrices ni registros; el trigger `valida_niveles` (en `riesgos`, `oportunidades` y `aspectos_ambientales`) rechaza un valor que no exista en su escala.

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
- **Buckets** (Supabase Storage): **privados** desde `20261222040000` (antes públicos; ver "Archivos privados" abajo), límite 20 MB, tipos `application/pdf`, `image/png`, `image/jpeg`, `image/webp`, `image/gif`. Subir y borrar: solo editores (políticas "politica subir/borrar", "mision subir/borrar", "partes subir/borrar" y "certificados subir/borrar" en `storage.objects`).
- **Disposición de menús** (`disposicion_menus` / `disposicion_menus_publicados`): una fila por menú cuyo orden difiere del original (`menu` = `inicio`, `riesgos`, `ambiental`, `oportunidades_menu`, `certificados`, `certificados_iso14001`, `certificados_iso9001`) con `orden` (nombres originales de los botones). Solo editores escriben el borrador.
- **Personalización de menús** (`personalizacion_menus` / `_publicados`): una fila por elemento cambiado, llave (`menu`, `elemento`); `elemento` = nombre original del botón o `#titulo`; `texto` (null = original), `color` (`#rrggbb`, null = verde corporativo) e `icono` (ruta en el bucket `iconos-menus`, null = sin icono). La base exige que haya texto, color o icono y que el color tenga ese formato.
- **Bucket `iconos-menus`:** privado desde `20261222040000`, solo imágenes (PNG, JPG, WEBP, GIF, SVG), hasta 1 MB; subir y borrar solo editores (políticas "iconos subir" y "iconos borrar").
- **Nombres de archivo:** `aaaa-mm-dd-<uuid>.<extensión>`; nunca se sobrescribe un archivo.
- **Archivos privados** (`20261222040000`, del 2026-12-22): los buckets `politica-integral`, `mision-vision-valores`, `partes-interesadas`, `certificados`, `archivos-creados` e `iconos-menus` ya no son públicos. El sitio abre cada archivo con un **enlace firmado** que dura 12 horas (`urlArchivo` en `src/services/archivos.ts`; los iconos y la foto de la portada con `useUrlArchivo` e `ImagenGuardada`). La base solo lo da a los **editores** (cualquier archivo de esos buckets, política "archivos leer editores") o, a los demás, al archivo **publicado** que puedan leer (política "archivos leer publicados", que revisa `<tabla>_publicados` con sus permisos: lo oculto tampoco se abre). Así un archivo del borrador o de un botón oculto ya no se puede abrir aunque alguien tenga su dirección. Sin la migración, el sitio usa la URL pública de antes.
- **Limpieza:** al reemplazar o quitar, la app borra del bucket el archivo anterior del borrador **si no es el publicado**. Desde `20261222040000`, además, **después de cada "Publicar cambios"** el sitio borra los archivos que ya no usa nadie (ni el borrador ni lo publicado: documentos reemplazados o quitados, iconos cambiados), subidos hace más de una hora; la lista la da `archivos_sin_uso()` (solo editores) y se borran con la API de Storage. Antes estas limpiezas no borraban nada: Storage pide permiso de leer y de borrar, y los editores solo tenían el de borrar. El día que lo agregué había 5 archivos sin uso (2 en `archivos-creados`, 2 en `iconos-menus` y 1 en `politica-integral`).

## 8. Reglas de cálculo y colores

El nivel de cada registro **no se guarda**: se calcula al mostrarlo con `calcularNivel(matriz, rangos, eje1, eje2)` (`src/utils/nivel.ts`). Primero busca el valor de la matriz y luego el rango donde cae. El nombre del nivel es lo que va antes de ":" en su descripción, sin espacios ni acentos ("No significativo: …" → `nosignificativo`), y define su color.

**Valores editables:** las tablas de 8.1 a 8.3 y los plazos de 8.5 y 8.6 son los **valores iniciales**. Los editores los ajustan en "Criterios de evaluación" (sección 2.6), incluidos nombres, colores y número de niveles; lo vigente está siempre en la base (escalas, `matriz_*`, `evaluacion_*`, `parametros_formulas`) y en esa pantalla. Los colores ya no están en el código: los rangos de 1–25 o 1–16 de abajo valen mientras las escalas tengan 5×5 y 4×4 niveles.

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

Los plazos salen de las descripciones de `probabilidad_riesgo` (antes de `20261127010000` se contaban desde la última ocurrencia). Desde `20261202010000` cada nivel guarda sus meses en `probabilidad_riesgo.meses` y se ajustan en "Criterios de evaluación"; con acciones abiertas la P es el **nivel más alto** de la escala (`probabilidad_maxima()`, antes 5 fijo), y la efectividad pasa a "Efectivo" cuando baja de ese nivel. La tabla muestra los valores iniciales:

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

Los cortes 4–11 y 12+ no están definidos en `frecuencia_aia` y son una propuesta. El periodo (12 meses) está en `parametros_formulas.frec_meses`; desde `20261202010000` el tope de cada nivel está en `frecuencia_aia.hasta` (0, 3, 11 y sin tope) y la F es el nivel más bajo cuyo tope alcanza las materializaciones del periodo. Todo se ajusta en "Criterios de evaluación"; la tabla muestra los valores iniciales.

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
| `authenticated` + correo en `editores` con `admin = true` | Administrador | Lo mismo que un editor y además administra usuarios (sección 2.8). |
| `authenticated` sin correo en `editores` | Cuenta existente pero no autorizada | Igual que un visitante. La app la rechaza al iniciar sesión. |

**Control en dos capas:**

- **Base de datos (la protección real):** cada tabla tiene RLS activado. Las políticas de escritura exigen `es_editor()`, así que aunque alguien use la clave pública directamente contra la API, Supabase rechaza cualquier escritura.
- **Interfaz:** sin sesión de editor no se muestran el botón +, la columna Acciones ni la barra de publicación. Ocultarlos es comodidad, no la protección.

### 9.2 Piezas

- **Tabla `editores`:**
  - Guarda el correo en minúsculas.
  - Sin permisos para `anon` ni para `authenticated`: solo la lee la función `es_editor()`.
  - Primer autorizado: `becariogestion.calidad@styropek.com`.
- **Usuarios** (`20261205000000`): `editores` tiene además `admin`, `agregado` y `agregado_por`. `es_admin()` (`security definer`, `search_path` vacío) dice si el correo del token es de un administrador. `listar_usuarios()`, `historial_de_usuarios()`, `autorizar_usuario(email, admin)`, `cambiar_rol_usuario(email, admin)`, `quitar_usuario(email)`, `cuenta_de_usuario(email)` y `anotar_contrasena_asignada(email)` (`security definer`, solo `authenticated`) exigen `es_admin()`, validan el correo y dejan cada movimiento en `historial_usuarios` (sin acceso directo para nadie). `listar_usuarios` lee de `auth.users` solo el último acceso y si existe la cuenta.
- **Función del servidor `usuarios`** (Supabase Edge Function, `supabase/functions/usuarios/index.ts`): crea cuentas (`auth.admin.createUser`, ya confirmadas) y asigna contraseñas (`auth.admin.updateUserById`), lo único que necesita la llave secreta. La llave la pone Supabase en el servidor; nunca está en la página ni en el repositorio. Antes de hacer nada pregunta `es_admin()` **con la sesión de quien llama** y registra el acceso con `autorizar_usuario` también con esa sesión (si eso falla, borra la cuenta recién creada). Contraseñas de al menos 8 caracteres. Se publica con `--no-verify-jwt`: la entrada de Supabase no revisa el token, pero un token falso o vencido no pasa `es_admin()` porque la base lo rechaza.
- **Función `es_editor()`:**
  - `security definer` con `search_path` vacío.
  - Devuelve si el correo del token (`auth.jwt() ->> 'email'`) está en `editores`.
- **Políticas:** `crear/editar/borrar <tabla>` para `authenticated` con `(select public.es_editor())`. Lectura del borrador: solo editores. Lectura de publicados: todos.
- **Estructura de las matrices** (`20261203040000`): `modificar_columnas_matriz(matriz, datos)` (`security definer`, solo `authenticated`, exige `es_editor()`) acepta solo las tres matrices, valida los encabezados y rechaza ocultar una columna que no esté en `matriz_ocultables()` (lista fija: las que no alimentan cálculos ni son obligatorias). Las columnas propias usan la misma lógica que las tablas creadas (`columnas_modificar`) y el mismo trigger de validación (`valida_columnas_propias` en las tres tablas).
- **Editar tablas** (`20261203030000`): `modificar_tabla_personalizada(id, datos)` (`security definer`, solo `authenticated`, exige `es_editor()`) valida todo antes de cambiar nada (nombres, tipos de columnas nuevas, destinos de relación de una lista fija o tablas creadas existentes, obligatorias sin registros vacíos, opciones quitadas sin uso, columnas eliminadas sin datos) y agrega o quita la columna en el borrador y en la publicada a la vez (mismo orden: la publicación copia con `select *`).
- **Botones creados** (`20261203010000`): `crear_elemento(menu, nombre, tipo)` y `eliminar_elemento(id)` (`security definer`, `search_path` vacío, solo `authenticated`) exigen `es_editor()`. La clave del menú solo acepta `[a-z0-9_]` y, si es una página creada, debe existir; el nombre no puede repetirse entre los botones creados del mismo menú (contra los botones fijos lo revisa la pantalla, que los conoce). Eliminar solo procede si el botón está vacío. `archivos_creados` y su bucket: lectura y escritura del borrador solo para editores; lo publicado, para todos.
- **Tablas creadas desde el sitio** (`20261203000000`): `crear_tabla_personalizada(p)` y `eliminar_tabla_personalizada(id)` (`security definer`, `search_path` vacío, solo `authenticated`) exigen `es_editor()`; los nombres de tablas y columnas reales los pone la base (`tp_<id>`, `c<id>`), nunca el usuario. Validan nombre (único, distinto de los botones de la portada), 1–30 columnas con nombre único, tipo de una lista fija y 2–50 opciones sin repetir; todo en una transacción. Cada tabla nace con la misma seguridad que las matrices: borrador solo para editores (leer y escribir, RLS con `es_editor()`), publicada de solo lectura para todos. El trigger `validar_tabla_personalizada` rechaza registros sin sus obligatorias o con una opción que no está en la lista. Eliminar solo procede si no hay registros (borrador ni publicados).
- **Criterios de evaluación** (`20261202000000` y `20261202010000`): las tablas de escalas, matrices, rangos y `parametros_formulas` no tienen permiso de escritura para nadie desde la API. Solo cambian con `guardar_criterios(clave, datos, aplicar)` (`security definer`, `search_path` vacío, ejecutable solo por `authenticated`), que exige `es_editor()`, solo acepta tres claves fijas cuyas tablas define la base (`criterios_def`; nunca un nombre libre) y valida: 2 a 10 niveles por escala y por resultado; nombres sin dos puntos, sin repetir y con descripción; origen de cada nivel existente y sin reordenar; meses de la P (1–120, decrecientes) y topes de la F (0–999, crecientes); matriz completa con valores de 1 al número de celdas; niveles contiguos de 1 al máximo; color `#rrggbb`; periodo 1–60. Todo en una transacción; cada parte que cambió queda en `historial_criterios`, que solo leen los editores. Las funciones `guardar_matriz`, `guardar_rangos`, `guardar_escala` y `guardar_parametros` de `20261202000000` se eliminaron.
- **Historial de cambios** (`20261207000000`): `historial_registros` solo la leen los editores (RLS con `es_editor()`) y nadie tiene permiso de escritura desde la API: la llena un disparador `security definer` en cada tabla, así que no se puede omitir ni alterar. `restaurar_registro(movimiento)` (`security definer`, `search_path` vacío, solo `authenticated`) exige `es_editor()` y solo acepta borrados no restaurados de los últimos 30 días, de tablas permitidas (las tres matrices y las `tp_<id>` existentes) y cuyo número no exista; inserta solo columnas que existen hoy y pasa por las validaciones normales (obligatorias, niveles, relaciones). Para regresar todo tal como estaba apaga por un momento los disparadores de cálculo y seguimiento de riesgos, aspectos y materializaciones (`historial_disparadores`), solo dentro de su propia operación: si algo falla se deshace todo y quedan encendidos. Las funciones internas (`historial_registrar`, `historial_dependiente`, `historial_reinsertar`, `historial_revertir`, `historial_disparadores`, `historial_activar`, `historial_limpiar`, …) no se pueden ejecutar desde la API.
- **Vistas legibles** (`20261207030000`): el esquema `vistas` no está en los esquemas que publica la API y `anon`/`authenticated` no tienen uso sobre él ni sobre sus vistas y funciones; solo se ve desde el panel de Supabase o con la conexión de la base (dueño `postgres`).
- **Correos ocultos** (`20261216010000`): las columnas que dicen quién subió o creó algo y que se pueden leer sin sesión (`subido_por` de `politica_integral`, `mision_vision_valores`, `certificados`, `partes_interesadas`, `archivos_creados` y sus copias publicadas; `creada_por` de `elementos_creados` y `tablas_personalizadas`) guardan solo el usuario, lo que va antes de "@". Lo asegura el disparador `zz_solo_usuario` (función `solo_usuario`, sin permiso de ejecución para los clientes), que corre después de los que ponen el correo de la sesión. Los historiales, que solo leen los editores, conservan el correo completo.
- **Correos de contacto** (`20261221000000`): `contactos_sitio` la leen y escriben solo los editores (insertar y cambiar; no se borran filas) y `contactos_sitio_publicados` la lee cualquiera, también sin sesión (son los botones de contacto del sitio; lo decidí el 2026-12-21); nadie la escribe directo: la llena `publicar_cambios()`. El correo debe tener formato de correo (máximo 254 caracteres) y solo hay dos claves, `calidad` y `mash`.
- **Resaltado de cambios** (`20261221010000`): `ultimo_cambio` solo la pone la base (`resaltado_marcar`); un cambio a mano se ignora. `resaltado_cambios` la leen todos, también sin sesión, salvo la fila de una tabla creada oculta o sin publicar (`privado.tablas_ocultas()`); solo los editores la escriben (RLS con `es_editor()`), con color, cantidad, unidad y tabla validados por la base. Las funciones nuevas son internas: sin permiso de ejecución para `public`, `anon` ni `authenticated`.
- **Bitácora de publicaciones** (`20261221020000`): `publicaciones` solo la leen los editores (RLS con `es_editor()`); nadie tiene permiso de escritura desde la API: la llena `publicar_cambios()` (`security definer`), que sigue exigiendo `es_editor()`. `cambios_a_publicar` es interna (sin permiso de ejecución para `anon` ni `authenticated`).
- **Lo oculto, privado** (`20261218000000`): las políticas de lectura de lo publicado (`riesgos`, `oportunidades`, `aspectos_ambientales`, documentos, certificados, `archivos_creados`, cada `tp_<id>_publicados`), de `materializaciones_riesgo`/`_aspecto`, `elementos_creados`, `tablas_personalizadas`, `columnas_personalizadas`, `personalizacion_menus_publicados` y `botones_ocultos_publicados` dejan pasar al que no es editor solo lo que no está oculto. Lo deciden funciones del esquema `privado` (`boton_oculto`, `menu_oculto`, `elementos_ocultos`, `tablas_ocultas`, `procesos_ocultos`, `areas_ocultas`, `certificados_ocultos`, `es_creado`; `security definer`), que la API no publica: no se pueden llamar desde fuera para tantear nombres, solo las usan las políticas. `disposicion_menus_publicados` ya no se lee directo (sin permiso para `anon` ni `authenticated`): `disposicion_publicada()` da el orden sin lo oculto. Las tablas creadas después reciben su política con el disparador diferido `tabla_nueva_privada`. Qué menú abre cada botón original y qué proceso, área o certificado es de cada uno está fijo en `privado.padre_fijo`, `privado.procesos_fijos` y `privado.areas_fijas`: **al agregar un proceso o un área en `src/config`, hay que agregarlo también ahí** (migración nueva).
- **Mover botones** (`20261222010000`): `mover_elemento(id, menu)` (`security definer`, `search_path` vacío, solo `authenticated`) exige `es_editor()`, valida el menú de destino con `elemento_validar` (formato de la clave, que la página exista, nombre no repetido), rechaza mover una página dentro de sí misma o de una de sus páginas y mueve en la misma operación el botón, su personalización y si está oculto (borrador y publicado). `anon` no la puede ejecutar.
- **Comentarios** (`20261222020000`): la columna `comentarios` se escribe como cualquier dato del registro (solo editores, por RLS) y la restricción `comentarios_validos` rechaza lo que no sea `{ columna: texto }` con textos de 1 a 2000 caracteres. Qué columnas los permiten solo lo cambian `modificar_columnas_matriz`, `crear_tabla_personalizada` y `modificar_tabla_personalizada` (exigen `es_editor()`). Las funciones internas `comentarios_columna`, `comentarios_tabla_nueva` y `columnas_modificar_base` no las puede ejecutar nadie desde la API.
- **Storage:** en los buckets `politica-integral`, `mision-vision-valores`, `partes-interesadas`, `certificados`, `archivos-creados` e `iconos-menus` solo los editores suben y borran. Desde `20261222040000` los buckets son privados: leer (pedir un enlace firmado) solo pueden los editores o, del archivo publicado y visible, cualquiera (sección 7.3). `archivos_sin_uso()` exige `es_editor()`; `anon` no la puede ejecutar.
- **Cambiar el tipo de una columna** (`20261222030000`): solo por `modificar_tabla_personalizada` y `modificar_columnas_matriz` (exigen `es_editor()`); `columna_cambiar_tipo` y `columna_convertir` no las puede ejecutar nadie desde la API.
- **Inicio de sesión:**
  - Con correo y contraseña (`signInWithPassword`) desde el formulario que abre `sitio/#editar`. El fragmento `#` no llega al servidor, así que funciona en cualquier hosting sin configuración.
  - La sesión la guarda Supabase en el navegador.
  - Si la cuenta no está en `editores`, la app cierra la sesión y muestra "Esta cuenta no está autorizada para editar".
- **Registro público:** debe estar **desactivado** en Supabase (Authentication → Sign In / Providers → "Allow new users to sign up"). Así solo existen las cuentas que crea un administrador (desde la pantalla Usuarios o el panel de Supabase). La función del servidor crea cuentas aunque el registro público esté desactivado.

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

**Botones y tablas creados desde el sitio:** sus datos se publican igual que las matrices (`publicar_cambios()` recorre `tablas_a_publicar()`, que incluye `archivos_creados` y cada `tp_<id>`). Un botón o tabla recién creado cuenta como cambio sin publicar hasta el siguiente "Publicar Cambios", que también lo muestra a los visitantes. Crear o eliminar se aplica de inmediato (es estructura, no datos).

**Bitácora:** desde `20261221020000`, cada publicación queda registrada con quién, cuándo y qué se publicó (sección 2.13, pestaña Publicaciones). Aplicada el 2026-12-21.

**Excepción:** los criterios de evaluación (sección 2.6) no tienen borrador: se aplican al guardar, con confirmación e historial.

**Requisito estructural:** como la copia usa `select *`, el borrador y su publicada deben tener las mismas columnas en el mismo orden. Las migraciones que cambian columnas aplican el mismo cambio a ambas tablas.

---

## 11. Migraciones de base de datos

- **Ubicación:** `supabase/migrations/`, con nombre `AAAAMMDDhhmmss_descripcion.sql`.
- **Cómo se aplican:** desde el 2026-12-03, con la **Supabase CLI** (dependencia de desarrollo `supabase`; proyecto vinculado con `npx supabase link`, credenciales solo en el equipo de quien lo vinculó): `npx supabase migration list --remote` muestra cuáles faltan, `npx supabase db push --remote --dry-run` qué se aplicaría y `npx supabase db push --remote` las aplica en orden y las anota en el historial de Supabase. Las 64 anteriores (hasta `20261203000000`) se habían ejecutado a mano en el SQL Editor y se marcaron como aplicadas con `npx supabase migration repair --status applied …` (sin volver a ejecutarlas). Antes de aplicar a producción reviso con `--dry-run` qué se va a aplicar. Si alguna vez se ejecuta una a mano en el SQL Editor, hay que marcarla igual con `migration repair` para que `db push` no la repita.
- **Se pueden repetir:** casi todas usan `if not exists`, `on conflict do nothing` o bloques `do $$ … $$` condicionales, así que ejecutarlas de nuevo no duplica datos.

| Migración | Propósito |
|---|---|
| `20261021000000_matriz_riesgos` | Esquema inicial: catálogos de riesgos, escalas, matriz, rangos, tabla `riesgos`. (2026-12-22: le quité un `+` sobrante del principio que impedía ejecutarla en una base vacía; observación 56.) |
| `20261106000000_catalogos_causas_consecuencias` | Carga de causas y consecuencias (sin duplicados, comparación normalizada). |
| `20261106010000_procesos_y_fecha_opcional` | Procesos actualizados; fecha de incorporación opcional (NA). |
| `20261106020000_efectividad_riesgos` | Columna `efectividad` en riesgos. |
| `20261109000000_renombrar_tipo_y_procesos_riesgos` | Ajuste de llaves tras renombrar `tipo_riesgo`→`tipo` y `procesos`→`procesos_riesgos`. (2026-12-22: ahora hace ella misma esos dos renombres si faltan —en Supabase se hicieron a mano en el panel—, así la base se puede armar desde cero; observación 56.) |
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
| `20261202000000_criterios_editables` | Criterios de evaluación editables: tabla `parametros_formulas` (plazos de la P y cortes de la F automáticas, antes fijos en el código), `historial_criterios`; `probabilidad_por_fecha` y `frecuencia_por_materializaciones` leen los parámetros (mismos resultados con los valores iniciales); `recalcular_probabilidades(motivo)` (`actualizar_probabilidades()` la usa); funciones `guardar_matriz`, `guardar_rangos`, `guardar_escala`, `guardar_parametros`. Requiere `20261127020000`. |
| `20261202010000_criterios_estructura` | Estructura editable de los criterios: `evaluacion_*.color` y `.destacado` (colores iniciales = los oficiales que estaban en el código); `probabilidad_riesgo.meses` y `frecuencia_aia.hasta` (con los valores vigentes de `parametros_formulas`, que se quedan solo con `frec_meses`); se quitan los límites fijos de matrices y registros y se agrega el trigger `valida_niveles`; `probabilidad_maxima()`, y la P, la efectividad y la F automáticas funcionan con cualquier número de niveles; `guardar_criterios` (revisar o aplicar; reacomoda los registros si cambia la numeración) reemplaza a las cuatro `guardar_*`. Requiere `20261202000000`. |
| `20261203000000_tablas_personalizadas` | Constructor de tablas: `tablas_personalizadas` y `columnas_personalizadas` (lectura: publicadas para todos, todas para editores); `crear_tabla_personalizada` (crea `tp_<id>` y `tp_<id>_publicados` con sus permisos y el trigger `validar_tabla_personalizada`; avisa a la API con `pg_notify('pgrst', 'reload schema')`), `eliminar_tabla_personalizada` (solo sin registros); `tablas_a_publicar()`; `publicar_cambios()` y `hay_cambios_sin_publicar()` incluyen las tablas creadas y marcan `publicada`. Requiere `20261130000000` y `20261202000000`. |
| `20261203010000_elementos_creados` | "Crear" en cualquier menú: `elementos_creados` (botones de página, tabla o archivo y en qué menú están; las tablas ya creadas reciben su botón en la portada), `archivos_creados` / `_publicados` y bucket `archivos-creados`; `crear_elemento`, `eliminar_elemento` (solo vacíos); `crear_tabla_personalizada` recibe el menú y crea el botón; `tablas_a_publicar()`, `publicar_cambios()` y `hay_cambios_sin_publicar()` incluyen botones y archivos. Requiere `20261203000000` y `20261128000000`. |
| `20261203020000_botones_ocultos` | Ocultar botones originales desde el Modo editor: `botones_ocultos` / `_publicados` (borrador solo editores, publicada para todos) y `tablas_a_publicar()` la incluye. Requiere `20261203010000`. |
| `20261203030000_tablas_editables` | Fase 3: `columnas_personalizadas.archivada` y `.relacion`, tipo `relacion`; `modificar_tabla_personalizada`; `crear_tabla_personalizada` con relaciones (la publicada se crea sin llaves foráneas); el trigger de validación ignora las archivadas; `eliminar_tabla_personalizada` no elimina una tabla a la que otra apunta. Requiere `20261203010000`. |
| `20261203040000_matrices_editables` | Estructura de las matrices originales: columnas propias (`columnas_personalizadas.matriz`, columnas `c<id>` en la matriz y su publicada, trigger `valida_columnas_propias`), `columnas_matriz` (encabezados y ocultas), `matriz_ocultables()`, `modificar_columnas_matriz`; la lógica de columnas pasa a `columnas_modificar` (la usa también `modificar_tabla_personalizada`); `eliminar_tabla_personalizada` tampoco elimina una tabla a la que apunta una matriz. Requiere `20261203030000`. |
| `20261205010000_usuarios_permisos` | Corrección de permisos de `20261205000000`: las funciones internas (`usuarios_exigir_admin`, `usuarios_anotar`, `usuarios_correo`) dejan de poder ejecutarse desde la API y las de la pantalla solo con sesión (sección 17, punto 51). |
| `20261205000000_usuarios` | Usuarios y administradores: `editores.admin`, `agregado`, `agregado_por` (primer administrador: `becariogestion.calidad`); `historial_usuarios`; `es_admin()`; `listar_usuarios`, `historial_de_usuarios`, `autorizar_usuario`, `cambiar_rol_usuario`, `quitar_usuario`, `cuenta_de_usuario`, `anotar_contrasena_asignada` (exigen administrador). Junto con la función del servidor `usuarios`. |
| `20261207000000_historial_registros` | Historial de cambios: tabla `historial_registros` (solo lectura para editores), disparador `historial` en riesgos, oportunidades, aspectos y cada `tp_<id>` (las nuevas lo reciben con un disparador diferido en `tablas_personalizadas`), disparador `historial` (solo borrados) en materializaciones y pendientes, `restaurar_registro(movimiento)` (editores; 30 días; con lo que se borró con él y las relaciones de otros registros, usando `historial_reinsertar`, `historial_revertir` e `historial_disparadores`), `historial_limpiar()` y la tarea diaria `limpiar-historial`. |
| `20261207010000_cruce_pesos` | Matriz de cruce de las columnas calculadas: cada cruce es un peso de 1 a 999 (antes, de 1 a filas × columnas); el último nivel llega al mayor entre filas × columnas y el valor más alto. Solo reemplaza `calculo_validar`. Las tablas guardadas siguen siendo válidas. |
| `20261207020000_cruce_niveles_abiertos` | Matriz de cruce: el último nivel va «en adelante» (hasta 999) y los intermedios de 1 a 998, sin depender de los valores escritos (con la matriz vacía, antes un nivel no podía pasar de 9). Solo reemplaza `calculo_validar`. |
| `20261207030000_vistas_legibles` | Esquema `vistas` (no publicado en la API; sin acceso para `anon` ni `authenticated`) con una vista de solo lectura del borrador y otra de lo publicado de cada tabla creada, con los nombres del sitio; `vistas.filas(tabla)`, `vistas_actualizar(id)` y disparadores diferidos en `tablas_personalizadas` y `columnas_personalizadas` que las rehacen o quitan. |
| `20261209000000_criterios_tablas` | Criterios de evaluación de las tablas creadas y botón "i": columna `descripciones` en `columnas_personalizadas`; `columnas_modificar` acepta `opciones_origen` (renombrar opciones en uso) y `descripciones`, y registra en `historial_criterios` los cambios de matriz, niveles y escalas de una tabla creada (`tabla:<id>:matriz`, `niveles` o `escala:<columna>`). |
| `20261216000000_informacion_visual_opcional` | Columna `informacion_visual` (boolean, por defecto true) en `tablas_personalizadas`; `crear_tabla_personalizada` y `modificar_tabla_personalizada` (copias de su última versión) aceptan la clave opcional `informacion_visual` (debe ser booleano; sin ella, crear pone true y modificar conserva el valor). Aplicada con la CLI el 2026-12-16. |
| `20261216010000_ocultar_correos` | Solo el usuario (lo que va antes de "@") en `subido_por` y `creada_por` de las tablas que se leen sin sesión: función `solo_usuario()` y disparador `zz_solo_usuario` en `politica_integral`, `mision_vision_valores`, `certificados`, `partes_interesadas`, `archivos_creados`, `elementos_creados` y `tablas_personalizadas`; corta lo ya guardado en el borrador y en lo publicado con los disparadores apagados (no cambia la fecha "subido" ni deja cambios sin publicar). Aplicada con la CLI el 2026-12-16. |
| `20261221000000_contactos_sitio` | Correos del pie de contacto editables en el Modo editor: tablas `contactos_sitio` (borrador, solo editores) y `_publicados` (lectura para todos), con `calidad` y `mash` cargados con el correo que tenía el código en las dos (no aparecen cambios por publicar); `tablas_a_publicar()` incluye `contactos_sitio`. |
| `20261221010000_resaltado_cambios` | Resaltado de filas con cambios: columna `ultimo_cambio` (al final) en `riesgos`, `oportunidades`, `aspectos_ambientales`, cada `tp_<id>` y sus publicadas; disparador `zzz_ultimo_cambio` (`resaltado_marcar`) y `resaltado_activar`; disparador diferido `resaltado_tabla_nueva` para las tablas nuevas; `historial_registrar` (copia de `20261207000000`) ignora `ultimo_cambio`; tabla `resaltado_cambios` con sus políticas, registro en `historial_criterios` (`resaltado:<tabla>`) y limpieza al eliminar una tabla creada. |
| `20261221020000_bitacora_publicaciones` | Bitácora de publicaciones: tabla `publicaciones` (fecha, usuario, cambios en jsonb; lectura solo editores), función interna `cambios_a_publicar(tabla)` (altas, cambios y borrados por `id`, o filas distintas) y `publicar_cambios()` que la llena antes de copiar (solo si hubo cambios). |
| `20261222000000_comentarios_riesgos` | Comentarios del botón "i" en la Matriz de Riesgos: columnas `comentario_evento`, `comentario_causa` y `comentario_consecuencia` (text, opcionales, hasta 2000 caracteres) al final de `riesgos` y `riesgos_publicados`. |
| `20261222010000_mover_elemento` | "Mover a…" de los botones creados: función `mover_elemento(id, menu)` (solo editores; `anon` sin permiso) que valida el destino con `elemento_validar`, rechaza mover una página dentro de sí misma o de sus páginas y mueve el botón con su personalización y si está oculto (borrador y publicado), quitándolo del orden del menú anterior. Requiere `20261203010000` y `20261128040000`. |
| `20261222020000_comentarios_columnas` | Comentarios en cualquier columna: columna `comentarios` (jsonb, restricción `comentarios_validos`) al final de las tres matrices, cada `tp_<id>` y sus publicadas (y en las tablas que se creen después, disparador `comentarios_tabla_nueva`); copia ahí los comentarios de `20261222000000` (sin movimientos en el historial) y quita esas tres columnas; `comentario` (boolean) en `columnas_matriz` y `columnas_personalizadas`; `modificar_columnas_matriz` (copia de su versión de `20261203040000`) acepta `comentario` en las originales; `columnas_modificar` pasa a llamarse `columnas_modificar_base` y la nueva `columnas_modificar` la llama y después guarda `comentario` de cada columna (por su nombre). Si una migración futura redefine `columnas_modificar`, debe redefinir `columnas_modificar_base`. Requiere `20261222000000`. |
| `20261222030000_cambiar_tipo_columna` | Cambiar el tipo de una columna guardada entre texto, número, fecha, lista y Sí / No: `columna_convertir` (las reglas; sin permisos para nadie desde la API) y `columna_cambiar_tipo` (convierte borrador, publicado y borrados restaurables, y actualiza la definición); `columnas_modificar` (la de `20261222020000`, redefinida aquí) la llama antes de `columnas_modificar_base` para cada columna guardada que llega con otro tipo. Requiere `20261222020000`. |
| `20261222040000_archivos_privados` | Buckets de archivos privados (`politica-integral`, `mision-vision-valores`, `partes-interesadas`, `certificados`, `archivos-creados`, `iconos-menus`): políticas de lectura en `storage.objects` para editores (todo) y para todos (solo lo publicado y visible); `archivos_sin_uso()` (solo editores) con los archivos que ya no usa nadie, subidos hace más de una hora. |
| `20261222050000_historial_sin_recalculos` | El historial deja de registrar los cambios sin persona (las tareas diarias que recalculan probabilidad y frecuencia): `historial_registrar` termina sin guardar nada en un cambio cuando la sesión no tiene correo. Los cambios en cascada de lo que guarda una persona se siguen registrando a su nombre. Lo ya registrado se conserva. |
| `20261222060000_procesos_creados` | Procesos (Matriz de Riesgos y su Evaluación de Oportunidades) y áreas (Matriz de Aspectos) nuevos desde el sitio: tipos `proceso` y `area` en `elementos_creados` (no se mueven de menú), tabla `datos_procesos_creados` (actividades sugeridas; procesos, actividades y matriz de riesgos relacionada de un área), `crear_proceso` y `guardar_datos_proceso` (editores, con validación), `eliminar_elemento` también para ellos (solo sin registros) y `privado.procesos_ocultos` / `areas_ocultas` con los creados sin publicar u ocultos. |
| `20261222070000_calculadas_columnas_originales` | Las calculadas de las matrices pueden usar sus columnas originales de número, fecha y texto: `calculo_originales` (cuáles y qué dan, por matriz), `calculo_ref` y `calculo_campo` (referencia «o:<campo>» del diseñador → el campo real) y `calculo_validar` / `calculo_resolver` iguales a antes salvo que buscan con ellas. Las tablas creadas no cambian. |
| `20261218000000_ocultos_privados` | Lo oculto no se puede leer sin ser editor: esquema `privado` con las funciones que deciden qué está oculto (en cascada por menús, hasta 20 niveles), políticas de lectura nuevas en lo publicado y en lo creado desde el sitio, disparador diferido `tabla_nueva_privada` para las tablas nuevas, `disposicion_publicada()` (y sin lectura directa de `disposicion_menus_publicados`); materializaciones solo de registros publicados que se ven y `registrado_por` con solo el usuario (`zz_solo_usuario`). Aplicada con la CLI el 2026-12-18. |
| `20261204000000_columnas_calculadas` | Fase 4: tipo `calculada` (`columnas_personalizadas.calculo`), `calculo_validar` y `calculo_resolver` (las referencias del diseñador pasan a campos reales), `columnas_modificar` con calculadas y referencias (no se quita una columna que use un conteo); `crear_tabla_personalizada` crea la tabla vacía y agrega las columnas con `columnas_modificar`; el trigger de validación ignora las calculadas. Requiere `20261203040000` y `20261202010000`. |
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
| `npx supabase migration list --remote` | Migraciones locales frente a las aplicadas en Supabase (solo lectura). |
| `npx supabase db push --remote` | Aplica las migraciones pendientes a Supabase (con `--dry-run`, solo muestra cuáles). |

En esta máquina, Node está en `%LOCALAPPDATA%\Programs\nodejs`. En terminales nuevas, si no se reconoce `npm`, hay que agregarlo al `PATH`.

### 13.3 Despliegue

- **Vercel** compila con `npm run build` y publica `dist/`.
- **Rutas:** no se necesita configuración de rutas, porque la app no usa rutas de URL y el acceso de editores es por `#editar`.
- **Orden de despliegue:** aplicar primero las migraciones en Supabase y después subir el código. El código nuevo puede depender de tablas o columnas nuevas.
- **Tareas programadas:** tres tareas de `pg_cron`: `actualizar-probabilidades` (migración `20261125000000`, que también activa la extensión), `actualizar-frecuencias` (migración `20261125020000`) y `limpiar-historial` (migración `20261207000000`: borrado permanente a los 30 días, sección 2.9). Para revisar que exista: `select * from cron.job;`. Para ver sus ejecuciones: `select * from cron.job_run_details order by start_time desc limit 20;`.

---

## 14. Procedimientos frecuentes

**Dar acceso de edición a una persona:** con una cuenta de administrador, en la portada → **Usuarios** → **Agregar usuario** → correo, rol y contraseña inicial → entregarle la contraseña por un medio privado; la persona entra por `sitio/#editar` y la cambia en **Mi contraseña** (sección 2.8). Sin ningún administrador disponible (caso excepcional), por el panel de Supabase: Authentication → Users → Add user (con *Auto Confirm User*) y en el SQL Editor `insert into public.editores (email, admin) values ('correo@styropek.com', true);`, con el correo en minúsculas.

**Quitar el acceso de edición** (la persona conserva su cuenta): **Usuarios** → **Quitar acceso**.

**Restaurar un registro borrado** (hasta 30 días después): en su matriz o tabla → **Historial** → **Borrados (se pueden restaurar)** → **Restaurar** → **Publicar Cambios** para que lo vean los visitantes (sección 2.9). Regresa con sus materializaciones, pendientes y relaciones. Si dice que un registro relacionado ya no existe, restaurar primero ese (está en el Historial de su matriz).

**Saber qué se publicó y quién:** en la portada → **Actividad reciente** → pestaña **Publicaciones** (sección 2.13).

**Regresar un criterio que se cambió por error:** en su pantalla de criterios → **Historial de cambios** → **Volver a como estaba** en ese cambio → revisar → **Guardar** (sección 2.6).

**Olvidó su contraseña:** un administrador → **Usuarios** → **Asignar contraseña**.

**Sacar un respaldo de las tablas:** con sesión de editor, en la portada → **Respaldo en Excel** → **Descargar respaldo** → guardar el archivo donde la empresa guarde sus respaldos (sección 2.11). Revisar en la hoja **Índice** que ninguna tabla diga "No se pudo leer".

**Cargar muchos registros en una tabla creada:** en la tabla → **Importar desde Excel** → elegir el archivo (o pegar las celdas con la fila de títulos) → revisar la columna **Revisión** → corregir en el archivo lo que tenga errores y volver a elegirlo, o agregar solo las filas listas → **Agregar** → **Publicar Cambios** (sección 2.12). Para una tabla nueva, lo más fácil es exportarla vacía con **Exportar a Excel**, llenar el archivo debajo de los títulos e importarlo.

**Publicar la función del servidor `usuarios`** (solo si cambia su código): `npx supabase functions deploy usuarios --use-api --no-verify-jwt` (sin Docker; revisándola antes, como las migraciones).

**Agregar una matriz de riesgos (proceso):**

1. Crear la tabla `actividad_riesgos_<clave>` (columna `nombre`), con RLS y política de lectura. Usar como plantilla cualquier migración `actividad_riesgos_*`.
2. Agregar una línea en `src/config/matricesRiesgos.ts`: `clave: matriz('Título del botón', 'Proceso exacto en procesos_riesgos', 'actividad_riesgos_<clave>')`.

**Agregar un área de aspectos:**

1. Crear `actividad_aia_<clave>` (`principal`, `sub`) y, si su proceso es una lista, `procesos_aia_<clave>` (`nombre`), con RLS y política de lectura.
2. En `src/config/aspectos.tsx`, crear el módulo con `crearModuloAspectos({ clave, procesos: { tabla } | { fijo } | { opciones }, actividades, procesoRiesgos })` y agregarlo a `MATRICES_ASPECTOS` con su `area` igual a `clave`.

**Cambiar columnas de una tabla de registros:** aplicar el mismo cambio, en el mismo orden, a la tabla `_publicados` (sección 10).

**Crear un botón** (página, tabla o archivo): con sesión de editor, en el menú donde debe ir → **Crear** (abajo a la derecha) → nombre y tipo → **Crear** (o, si es tabla, **Siguiente: columnas** → diseñar → **Crear tabla**) → llenar → **Publicar Cambios** para que lo vean los visitantes. Para quitar uno creado por error: dejarlo vacío (y publicar si ya se había publicado algo) → **Modo editor** → bote de basura. Revisar qué hay: `select id, menu, nombre, tipo, publicada, creada_por, creada from public.elementos_creados order by menu, id;`.

**Ajustar criterios de evaluación** (matriz, niveles, escalas, plazos de P y F, nombres, colores y número de niveles): desde el sitio, en el menú de la sección → **Criterios de evaluación** → **Editar criterios** → cambios → **Guardar** (revisar la lista de lo que va a pasar antes de confirmar). Revisar quién cambió qué: `select criterio, usuario, fecha, antes, despues from public.historial_criterios order by fecha desc;`. Para deshacer un cambio, volver a capturar en la pantalla los valores de `antes`.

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
| 2026-11-17 | Panel de Información Visual inicial (luego reemplazado). |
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
| 2026-12-02 | **Criterios de evaluación editables** (fase 1 de "sin depender de un programador"): botón en los menús de Riesgos, Oportunidades y Aspectos; los editores ajustan la matriz de cálculo, los cortes y descripciones de los niveles, las descripciones de las escalas y los plazos de la P y la F automáticas. Se aplican de inmediato, con confirmación e historial; la base valida todo. Las explicaciones de P y F automáticas en las matrices se arman con los valores vigentes. Migración `20261202000000`, probada en PGlite (52 comprobaciones) y la pantalla en el navegador (37). |
| 2026-12-02 | **Criterios con estructura editable** (objetivo: el máximo de personalización sin programar): desde "Criterios de evaluación" los editores cambian el **nombre y color** de los niveles de resultado, cuáles cuentan en el indicador principal, y **agregan o quitan niveles**; cambian el **nombre** de los niveles de las escalas e **insertan o quitan** niveles (la matriz cambia de tamaño y los registros conservan su nivel), también en **Probabilidad** y **Frecuencia**, cuyas reglas automáticas ahora tienen un valor por nivel. Se edita toda la pantalla a la vez y la base revisa y resume lo que va a pasar antes de confirmar. La Información Visual toma niveles, colores e indicador de la base (antes fijos en el código: `NIVELES*` y `--nivel-*`). Migración `20261202010000`, probada en PGlite (59 comprobaciones) y la pantalla en el navegador con respuestas simuladas (25). |
| 2026-12-03 | Revisión de `20261202010000` en Supabase con datos reales (sin guardar). Ajustes de la pantalla de criterios: la barra de edición ya no acompaña al desplazamiento (se queda en su lugar, arriba de las tarjetas; antes se encimaba con la barra de sesión) y los campos de descripción crecen con el texto (hasta 8 renglones). |
| 2026-12-03 | **Constructor de tablas** (fase 2 de "sin depender de un programador"; los crean los editores): botón **Crear tabla** en la portada; columnas de texto, número, fecha, lista de opciones o sí/no, obligatorias o no; la base crea la tabla real con borrador, publicada, permisos y validación, y se captura con el mismo panel de las matrices. Se publica con "Publicar Cambios"; una tabla sin registros se puede eliminar. Migración `20261203000000`, probada en PGlite (42 comprobaciones, incluidos permisos) y la pantalla en el navegador con respuestas simuladas (23). |
| 2026-12-03 | Constructor de tablas probado en Supabase real (crear, capturar, publicar, borrar, eliminar). Corrección: al crear una tabla, la pantalla regresaba a la portada en lugar de abrirla (se navegaba antes de recargar la lista de tablas); ahora espera a la lista. |
| 2026-12-03 | **"Crear" en cualquier menú** (en lugar de "Crear tabla" en la portada): junto a **Modo editor**, agrega un botón de tipo **página con botones** (anidable), **tabla** (el constructor) o **archivo** (imagen o PDF). Los botones creados se ordenan y personalizan como los demás, pasan por "Publicar Cambios" y se eliminan desde el Modo editor si están vacíos. Migración `20261203010000`, probada en PGlite (29 comprobaciones) y la pantalla en el navegador con respuestas simuladas (11). |
| 2026-12-03 | Carpetas de configuración de herramientas locales se agregan al `.gitignore` y una de ellas se quita del registro de git (`git rm -r --cached`; los archivos siguen en el equipo). |
| 2026-12-03 | **Migraciones con la Supabase CLI:** se instala `supabase` como dependencia de desarrollo, se vincula el proyecto, se marcan como aplicadas las 64 migraciones ya ejecutadas a mano y `20261203010000` se aplica con `db push`. Prueba real de "Crear": página en la portada; dentro, un archivo (imagen subida) y una tabla; publicar; el visitante ve los tres botones y el archivo; quitar, publicar y eliminar los tres (quedó "Todo publicado"). |
| 2026-12-03 | **Bote de basura también en los botones originales**: se **ocultan** (no se pueden borrar porque están en el código) solo si no tienen información —matriz sin registros, documento sin archivo, menú sin botones visibles—; si la tienen, se dice por qué. Lista **Ocultos** con **Restaurar** en el Modo editor; pasa por "Publicar Cambios". Información Visual y Criterios de evaluación no se ocultan. Migración `20261203020000` (aplicada con la CLI); pantalla probada con respuestas simuladas (7) y en Supabase real: «Matriz de Riesgos» (15 botones) y «TI» de Oportunidades (1 registro) no se dejan ocultar; «Mantenimiento» (vacío) se ocultó y se restauró sin publicar (quedó "Todo publicado"). Corrección en la prueba: ocultar usa `upsert` con `ignoreDuplicates` (solo necesita permiso de insertar). |
| 2026-12-03 | **Fase 3: editar tablas creadas y "Relación con…"**: "Editar estructura" (renombrar tabla y columnas, obligatorias, opciones, orden, agregar, archivar/desarchivar, eliminar columnas sin datos) y columnas que apuntan a registros de otra tabla creada o de las matrices, con llave foránea real. Al borrar un registro al que otro apunta se avisa con un mensaje claro. Migración `20261203030000`, probada en PGlite (26 comprobaciones) y la pantalla con respuestas simuladas (14). |
| 2026-12-03 | Fase 3 aplicada con la CLI y probada en Supabase real. Además, las columnas obligatorias ya **no se marcan con asterisco** en la tabla ni en la vista previa; solo no se puede guardar un registro si les falta el dato ("Completa: …"). Mensaje de borrado bloqueado sin repetir "No se pudo borrar". |
| 2026-12-03 | **Editar estructura de las tres matrices originales**: renombrar encabezados, ocultar columnas que no alimentan cálculos ni son obligatorias (las demás aparecen como "Fija") y agregar columnas propias para toda la matriz (grupo "Información adicional"). Migración `20261203040000`, probada en PGlite (19 comprobaciones; las 26 de la fase 3 siguen pasando con ella) y la pantalla con respuestas simuladas. |
| 2026-12-03 | Estructura de matrices aplicada con la CLI y probada en Supabase real. Correcciones: en modo matriz se puede eliminar la única columna propia (antes el bote quedaba deshabilitado, como en las tablas creadas, que sí necesitan al menos una); la confirmación muestra el nombre de la matriz. |
| 2026-12-04 | **Fase 4: columnas calculadas y matrices de cruce**: operación, fecha más tiempo, días entre fechas, condición, conteo de relacionados y matriz de cruce con niveles y colores, desde un menú y sin fórmulas libres; se calculan al mostrar. Migración `20261204000000`, probada en PGlite (24 comprobaciones; fase 3 sigue en 26/26), el motor de cálculo (12) y la pantalla con respuestas simuladas (11). |
| 2026-12-07 | **Historial de cambios de los registros**: alta, cambio (antes → después), borrado y restaurado en las matrices y tablas creadas, con quién y cuándo; reloj en cada fila y botón **Historial** en cada tabla (todos los editores); **restaurar** borrados durante 30 días (después, borrado permanente con una tarea diaria), **con todo lo que tenían**: materializaciones, pendientes y las relaciones de otros registros con él, sin abrir pendientes nuevos ni cambiar efectividad, folio ni fechas. Migración `20261207000000` (probada en PGlite: 30 comprobaciones con tablas simplificadas, 6 con las migraciones reales de tablas creadas y 33 con las 72 migraciones reales) y pantalla probada con respuestas simuladas (15). Aplicada con la CLI y probada en Supabase real con un riesgo y una tabla de prueba (observación 53). |
| 2026-12-07 | **Vistas legibles de las tablas creadas** (en lugar de renombrar las tablas reales, que se descartó por riesgo): esquema `vistas` con el borrador y lo publicado de cada tabla creada con los nombres del sitio, que se actualizan solas. Migración `20261207030000_vistas_legibles`, probada en PGlite con las 75 migraciones (14 comprobaciones: crear, datos y tipos, publicar, renombrar tabla y columna, archivar, agregar y eliminar columna, eliminar la tabla, permisos). Aplicada con la CLI el 2026-12-07; la API responde «Invalid schema: vistas» (el esquema no está publicado). |
| 2026-12-07 | **Niveles de la matriz de cruce «en adelante»** (seguía limitando a 9): el tope ya no estaba en los cruces sino en los niveles, que no podían pasar del valor más alto escrito en la matriz (9 con la matriz vacía), así que no se podían definir primero niveles como 1–6, 7–12, 13–18. Ahora los niveles intermedios van hasta 998 y el último dice «del N en adelante» (hasta 999). Migración `20261207020000_cruce_niveles_abiertos` (solo `calculo_validar`), probada en PGlite con las 74 migraciones (6 comprobaciones) y la pantalla en una pestaña aparte sin crear la tabla (6). Aplicada con la CLI el 2026-12-07. |
| 2026-12-07 | **Matriz de cruce con pesos**: se probó cambiar cada cruce por un selector de nivel (sin números), pero decidí **conservar el valor por número** como en las matrices originales (sirve para declarar prioridades) y se regresó a como estaba. Lo que limitaba era el tope: cada cruce solo podía valer de 1 a filas × columnas (9 en un 3 × 3), y con pesos (p. ej. el doble para un eje) no alcanzaba. Ahora vale de 1 a 999 y el último nivel llega al valor más alto escrito. Migración `20261207010000_cruce_pesos` (solo `calculo_validar`), probada en PGlite con las 73 migraciones (8 comprobaciones: pesos hasta 18, valores bajos y repetidos, más de 999, 0, niveles, cruce faltante, permisos) y la pantalla en una pestaña aparte, sin crear la tabla (8 comprobaciones). Aplicada con la CLI el 2026-12-07. |
| 2026-12-07 | **Corrección: matriz de cruce con un eje vacío** (lo noté al crear una tabla de prueba): si el eje de filas o columnas quedaba vacío (por ejemplo, al elegir «Matriz de cruce» antes de tener dos listas de opciones), su selector mostraba la primera lista como si estuviera elegida, la cuadrícula de valores no aparecía y la base rechazaba la tabla con «los dos ejes deben ser columnas de lista de opciones». Ahora los dos ejes tienen «Elige…» (`EditorCalculo`) y el diseñador avisa antes de enviar: «Elige las filas y las columnas de …» y «Escribe el valor de cada cruce de …». |
| 2026-12-07 | **Asa para ordenar columnas**: en el diseñador de tablas (crear, editar estructura y columnas propias de las matrices), cada columna tiene a la izquierda el asa de seis puntos para arrastrarla a otro lugar; una línea verde marca dónde caerá. Solo se arrastra desde el asa (en los campos se puede seleccionar texto) y las flechas siguen para quien usa teclado. Icono `arrastrar`. Revisado en el navegador sin guardar: mover al final, al principio y soltar en su lugar. |
| 2026-12-07 | **Círculo de perfil**: en la barra del editor, **Mi contraseña** y **Cerrar sesión** pasan a un menú que abre un círculo con la inicial del usuario (componente `MenuPerfil`). Revisado en el navegador: abre, cierra al hacer clic fuera, y Mi contraseña abre su ventana. |
| 2026-12-22 | **Calculadas con las columnas originales de las matrices** (sección 2.7; migración `20261222070000_calculadas_columnas_originales`): en Editar estructura de Riesgos, Oportunidades y Aspectos, las columnas calculadas usan también las originales de número, fecha y texto (operaciones, fecha más un tiempo, días entre fechas y condiciones). La matriz de cruce sigue solo con columnas propias de lista. Probado en PGlite con las 90 migraciones reales (16 pruebas, y las de cambio de tipo y procesos creados siguen pasando). |
| 2026-12-22 | **Procesos y áreas nuevos desde el sitio** (sección 2.7; observación 3 resuelta; migración `20261222060000_procesos_creados`): en el Modo editor de **Matriz de Riesgos**, **Crear** → **Proceso** agrega un proceso con su matriz de riesgos y su evaluación en Evaluación de Oportunidades; en **Matriz de Aspectos**, **Crear** → **Área** agrega un área con sus procesos, actividades y la matriz de riesgos con la que se relaciona. Sus datos se cambian con **Datos del proceso / del área** arriba de su matriz. Información Visual ahora nombra cada proceso y área como su botón (con el nombre cambiado en el Modo editor, si lo hay). Probado en PGlite con las 89 migraciones reales (32 pruebas) y, sin la migración, el sitio en modo lectura sigue igual. Apliqué la migración el 2026-12-22, ya con el código nuevo publicado; revisé en producción que quedaron los tipos nuevos, la tabla de datos (los visitantes no pueden escribirla), `crear_proceso` solo para usuarios con sesión, el bloqueo para mover y los creados en lo oculto. |
| 2026-12-22 | **El historial ya no registra los recálculos automáticos** (sección 2.9; observación 55 resuelta; migración `20261222050000_historial_sin_recalculos`): los cambios que hacen las tareas diarias (probabilidad de los riesgos y frecuencia de los aspectos) ya no dejan movimiento "por el sistema". Lo que guarda una persona, incluidos los cambios en cadena que provoca en otros registros, se sigue registrando a su nombre. Los movimientos del sistema que ya estaban se conservan; el filtro **Incluir cálculos automáticos** de Actividad reciente solo trae esos. Probado en PGlite con las 88 migraciones reales. La apliqué el 2026-12-22 y revisé en producción que la función del historial ya tiene la condición. |
| 2026-12-22 | **Archivos privados y limpieza de archivos sin uso** (sección 7.3; observaciones 20, 21, 25 y 41 resueltas): los seis buckets de archivos dejan de ser públicos y el sitio abre cada archivo con un enlace firmado de 12 horas; un archivo del borrador o de un botón oculto ya no se abre aunque se conozca su dirección. Después de cada **Publicar cambios** se borran los archivos que ya no usa nadie (subidos hace más de una hora). Revisé antes en la base, solo leyendo, que había 5 archivos sin uso y que los editores no tenían permiso de leer los archivos, por eso las limpiezas de antes no borraban nada. Migración `20261222040000_archivos_privados`, probada en PGlite (buckets privados; la lista de sin uso trae solo los viejos sin usar, no el recién subido ni otros buckets; un visitante no la puede pedir y solo ve el archivo publicado; el editor ve todos). Nuevos `src/services/archivos.ts`, `useUrlArchivo` e `ImagenGuardada`. Revisado en Edge antes de la migración: los iconos y la foto de la portada cargan con la URL de antes. Aplicada con la CLI el 2026-12-22, después de subir el código nuevo: como editor, los iconos cargan con enlace firmado y `archivos_sin_uso()` lista los 5 archivos sin uso (se borrarán al siguiente Publicar cambios); la URL pública vieja ya no abre (400); sin sesión, de los 22 archivos publicados solo se pueden abrir los 6 que el visitante puede ver (un archivo creado y 5 iconos; los documentos y certificados están ocultos en la portada), y `archivos_sin_uso()` se rechaza. `npm run build` y `npm run lint` sin errores. |
| 2026-12-22 | **Títulos de grupo de las matrices** (sección 2.7): en Editar estructura de cada matriz se cambia el texto de los títulos que agrupan columnas ("Evento", "Identificación de riesgos"…, también «Información adicional»). Se guardan en `columnas_matriz` con la clave `grupo:<título original>`; sin migración. Probado en PGlite (se guarda; un grupo no se puede ocultar). Revisado en Edge sin guardar: Editar estructura de la Matriz de Riesgos muestra sus 6 títulos de grupo. Guía de uso actualizada. |
| 2026-12-22 | **Cambiar el tipo de una columna guardada, con vista previa** (sección 2.7; observación 35): entre Texto, Número, Fecha, Lista de opciones y Sí / No, en tablas creadas y columnas propias de las matrices. La vista previa muestra cada valor actual y cómo quedará, marca en rojo los que no se pueden convertir y no deja guardar hasta corregirlos; al pasar a lista, agrega los valores que faltan como opciones. Se convierten el borrador, lo publicado y los borrados restaurables. Migración `20261222030000_cambiar_tipo_columna`, probada en PGlite (un valor que no se convierte da un error claro y no cambia nada; convierte texto a número, fecha, Sí / No y lista, número, fecha y Sí / No a texto, en borrador y publicado sin cambios por publicar; convierte el borrado restaurable y se puede restaurar; la lista rechaza una opción que no existe; rechaza pasar a calculada, fecha a número y cambiar una columna que usa una calculada de número; funciona en columnas propias de una matriz; la función interna no se puede ejecutar). Nuevos `VistaPreviaTipo` y `src/utils/convertirTipo.ts`. Revisado en Edge sin guardar: en «Prueba de tablas», Texto → Número marca en rojo los 6 valores («EPS»…) y no deja guardar; Número → Texto muestra los 6 valores convertidos. Guía de uso actualizada. Aplicada con la CLI el 2026-12-22. `npm run build` y `npm run lint` sin errores. |
| 2026-12-22 | **Comentarios en cualquier columna** (secciones 2.7 y 7.1): en **Editar estructura**, la casilla **Permitir comentario** (columnas de tablas creadas y columnas propias) o **Comentario** (columnas originales de las matrices) pone el botón "i" de comentarios en esa columna, como ya lo tenían Evento / Riesgo, Causa y Consecuencia / Impacto. Se aplica de inmediato; quitarla no borra los comentarios guardados. Los comentarios de cada registro se guardan juntos en la columna `comentarios` (jsonb) y el historial los muestra uno por uno ("Comentario de Causa: antes → después"). Migración `20261222020000_comentarios_columnas`: agrega `comentarios` a las tres matrices, a cada tabla creada (y a las que se creen después) y a sus publicadas; copia los comentarios que ya había en Riesgos y quita las tres columnas de `20261222000000`, que quedan marcadas con «Comentario». Probada en PGlite (34 comprobaciones: con un riesgo con comentarios y una tabla creada de antes, se ejecuta dos veces, mismas columnas y orden en borrador y publicado, comentarios copiados en borrador y publicado sin movimientos en el historial ni cambios por publicar, validación de la forma y el largo, historial y resaltado, guardar y quitar «Comentario» en originales y propias, tabla nueva y columna agregada después con `comentarios` y la marca, publicar, y que las funciones internas y los visitantes no puedan usarlas). Nuevo `src/utils/comentarios.tsx`; `VerComentario` acepta cualquier contenido de celda (niveles con color, números). Guía de uso: el tema de registros lo explica. Antes de aplicarla, las matrices cargaban normalmente pero sin comentarios (revisado en Edge en Riesgos · TI). Aplicada con la CLI el 2026-12-22: los 3 comentarios del riesgo N. 88 de TI pasaron a `comentarios` en el borrador y en lo publicado, las tres columnas quedaron marcadas, la tabla vuelve a mostrar la "i" en esas tres celdas y el sitio sigue en «Todo publicado». `npm run build` y `npm run lint` sin errores. |
| 2026-12-22 | **Volver al valor anterior** (sección 2.9): en el historial, cada dato de un cambio hecho por una persona tiene **Volver al valor anterior**, que regresa solo ese dato (con confirmación) al borrador; si el dato se calcula solo, avisa que no cambió y por qué; si el registro se borró, pide restaurarlo primero. También para un comentario suelto. Sin migración. Guía de uso: el tema de historial lo explica. Revisado en Edge sin guardar nada: en el historial de Riesgos · TI aparecen los botones en los cambios de personas y la confirmación muestra el dato y el valor al que vuelve; la cancelé. `npm run build` y `npm run lint` sin errores. |
| 2026-12-22 | **Mover un botón creado a otro menú** (sección 2.7; observación 39 resuelta): flecha junto a la papelera en el **Modo editor** → **Mover botón**, con la lista de menús (con su ruta) y aviso si en el destino ya hay un botón con ese nombre. Se mueve con todo lo que tiene, su personalización y si está oculto, y se aplica de inmediato. Migración `20261222010000_mover_elemento` (función `mover_elemento`), probada en PGlite (18 comprobaciones: se ejecuta dos veces, rechaza el mismo menú, un nombre repetido, una página que no existe, un menú inválido y mover una página dentro de sí misma o de su página hija; mueve a la portada con personalización y oculto en borrador y publicado, lo quita del orden anterior sin dejar cambios por publicar, mueve una página con páginas dentro, y rechaza a visitantes y a quien no es editor). Nueva `MoverElemento`; icono `mover`; `useDisposicion.recargar`. Guía de uso: el tema del Modo editor lo explica. Revisado en Edge sin mover nada: la ventana abre desde el botón Pruebas de la portada con los menús de destino y la cancelé. Aplicada con la CLI el 2026-12-22 (comprobé que la función responde, sin mover nada). `npm run build` y `npm run lint` sin errores. |
| 2026-12-22 | **Las migraciones se pueden aplicar en una base vacía** (observación 56 resuelta): quité el `+` sobrante del principio de `20261021000000_matriz_riesgos` y `20261109000000_renombrar_tipo_y_procesos_riesgos` ahora hace ella misma los renombres `tipo_riesgo`→`tipo` y `procesos`→`procesos_riesgos` si faltan (en Supabase se hicieron a mano en el panel). En Supabase ya estaban aplicadas y no se vuelven a ejecutar, así que no cambia nada ahí. Probado en PGlite: todas las migraciones se aplican en orden, desde cero, sin pasos a mano. |
| 2026-12-22 | **Comentarios también en Exportar a Excel**: al exportar una tabla, los comentarios de la Matriz de Riesgos van como notas de Excel en su celda, igual que en el respaldo (las columnas ocultas no llevan los suyos). `notaDe` (`src/utils/textoCelda.ts`) lee el comentario de la celda para los dos; `useCeldasTabla` guarda las `notas` de cada fila. Sin migración. Revisado en Edge sin escribir nada en la base: Exportar a Excel en Matriz de Riesgos · TI abre en Excel con las 3 notas en la fila 13 (Evento / Riesgo, Causa y Consecuencia / Impacto) y el valor de cada celda sin el comentario. `npm run build` y `npm run lint` sin errores. |
| 2026-12-22 | **Comentarios en el Respaldo en Excel como notas de celda** (sección 2.11): los comentarios de la Matriz de Riesgos se guardan en el respaldo como notas de Excel en su celda (triángulo rojo; se ven al pasar el puntero), y la celda conserva solo su valor. `VerComentario` deja el comentario en `data-comentario`, `hojaDeModulo` lo lee como `nota` de la celda y `crearLibro` escribe por hoja los comentarios, su dibujo, sus relaciones y sus tipos de contenido. Sin migración. Revisado sin escribir nada en la base: un libro de prueba con notas en dos hojas (con acentos, `<`, `&` y comillas) abre en Excel con cada nota en su celda y la hoja sin notas limpia; el respaldo real sale con sus 49 hojas y las 3 notas que ya había en Riesgos · TI (fila 13: Evento / Riesgo, Causa y Consecuencia / Impacto), con el valor de cada celda sin el comentario. `npm run build` y `npm run lint` sin errores. |
| 2026-12-22 | **Comentarios en la Matriz de Riesgos** (sección 2.1): botón **"i"** junto a Evento / Riesgo, Causa y Consecuencia / Impacto al llenar el registro para agregar un comentario; en la tabla, el botón aparece en la celda solo si hay comentario y lo abre. No cuenta para búsqueda, filtros, orden, Excel, impresión ni Información Visual; sí para el historial, la restauración y el resaltado. Migración `20261222000000_comentarios_riesgos`, probada en PGlite con las 83 migraciones (8 comprobaciones: se puede ejecutar dos veces, mismas columnas y orden en borrador y publicado, límite de 2000, historial, resaltado, publicar y restaurar). Nuevos `CampoComentario` y `VerComentario`; `BotonInfo` con estado relleno; `tablaRegistros` acepta columnas opcionales (sin la migración, la matriz se lee sin ellas y un comentario escrito no se pierde en silencio: avisa que la base aún no tiene la columna). Corregí además que dos lecturas al mismo tiempo de una tabla sin una columna opcional podían fallar en lugar de reintentar. Guía de uso: el tema de registros explica los comentarios. Revisado en Edge sin guardar nada: en Manufactura EPS la tabla carga (6 riesgos) antes de la migración, el formulario muestra la "i" en los tres campos, la ventana abre y, tras Aceptar, el botón queda relleno; cancelé la fila. Aplicada con la CLI el 2026-12-22: la matriz ya lee los comentarios (borrador y publicado) y el sitio sigue en «Todo publicado». `npm run build` y `npm run lint` sin errores. |
| 2026-12-21 | **Quité `actualizacion.md`**: la nota local del 2026-12-07 para presentar los cambios al equipo ya no la necesito; la borré (nunca estuvo en el repositorio) y quité su línea del `.gitignore`. |
| 2026-12-21 | **La documentación es el README del repositorio**: borré el `README.md` de la plantilla de Vite y moví este documento de `sistemadegestion/DOCUMENTACION.md` a la raíz del repositorio como `README.md`, para que GitHub lo muestre en la portada del repositorio. Sin cambios en el sistema. |
| 2026-12-21 | **Bitácora de publicaciones, volver un criterio a como estaba y guía de uso**: pestaña **Publicaciones** en Actividad reciente con cada «Publicar Cambios» (quién, cuándo, y por tabla las altas, cambios y borrados con sus números, lo que cambió en documentos y menús y los botones nuevos); **Volver a como estaba** en el último cambio de cada parte del historial de criterios (secciones y tablas creadas), que carga cómo estaba para revisarlo y guardarlo con la confirmación de siempre (no si el cambio agregó o quitó niveles); **Guía de uso** en la portada (solo editores) con 12 temas en pasos cortos. Migración `20261221020000_bitacora_publicaciones`, probada en PGlite con las 82 migraciones (18 comprobaciones: se puede ejecutar dos veces, sin cambios no registra, usuario, altas, cambio y borrado, solo las tablas que cambiaron, tabla sin `id`, botón nuevo, y permisos de visitante, de quien no es editor y del editor). Nuevos `BitacoraPublicaciones`, `GuiaUso`, `src/services/publicaciones.ts` y `src/utils/deshacerCriterio.ts`; `leerHistorialCriterios` lee también el «antes». Revisado en Edge sin guardar nada: en Matriz de Riesgos, **Volver a como estaba** en «Niveles de riesgo» cargó los niveles anteriores y el resumen dijo solo «Cambian los niveles de riesgo»; en «Prueba de tablas», los tres cambios (dos escalas y una matriz de cruce) cargaron y su resumen fue el esperado; cancelé todo. Antes de aplicar la migración, la pestaña Publicaciones avisaba que no estaba activa; aplicada con la CLI el 2026-12-21, la pestaña lee la bitácora (vacía hasta la siguiente publicación) y el sitio sigue en «Todo publicado». `npm run build` y `npm run lint` sin errores. |
| 2026-12-21 | **Elegir columnas y actividad reciente**: botón **Columnas** en la barra de cada tabla para ocultar o mostrar columnas solo en la vista propia (se recuerda en el navegador, por sección; no van a Excel ni a la impresión; al agregar o editar se ven todas); **Actividad reciente** en la portada (solo editores, junto a Respaldo en Excel): los últimos movimientos de todas las matrices y tablas creadas por día, con filtros por persona, movimiento y sección, cálculos automáticos opcionales, "Cargar más" y **Abrir**. En el historial, las listas se ven separadas por comas. Nuevos `ActividadReciente`, `actividadReciente`, `src/utils/historial.ts` (compartido con `HistorialRegistros`) y `leerOcultas`/`guardarOcultas`. Sin migración. Revisado en Edge sin escribir nada en la base: en Manufactura EPS, ocultar Fuente / Actividad, Causa y Control deja el botón en "Columnas (3 ocultas)" y los grupos se ajustan; al pulsar + se ven todas y al cancelar se vuelven a ocultar; Actividad reciente muestra 27 movimientos por día, el filtro de sección "Pruebas" deja 3 y **Abrir** lleva a Matriz de Riesgos · TI. `npm run build` y `npm run lint` sin errores. |
| 2026-12-21 | **Imprimir, textos largos con «Ver más», respaldo en Excel e importar desde Excel**: botón **Imprimir** en cada tabla (hoja limpia y horizontal, también para guardar en PDF, con fecha, borrador o publicado y la búsqueda, los filtros y el orden aplicados); los textos y listas largos de las celdas se recortan a 5 renglones con **Ver más**; **Respaldo en Excel** en la portada (solo editores): todas las matrices y tablas creadas en un solo archivo, una hoja por tabla y un índice; **Importar desde Excel** en las tablas creadas (solo editores): archivo `.xlsx`/`.csv` o celdas pegadas, revisión fila por fila con los errores y alta de las filas listas en el borrador. Nuevos `TextoLargo`, `RespaldoExcel`, `ImportarRegistros`, `src/utils/hojaModulo.tsx`, `src/utils/leerTabla.ts` y `crearLibro` (Excel de varias hojas); `importar` en el `Modulo`. Sin migración. Revisado en Edge sin escribir nada en la base: el respaldo salió con 48 tablas y 177 registros en unos 8 s y abre en Excel sin reparar (49 hojas, grupos, fechas y color de nivel); la impresión a PDF de Manufactura EPS con la búsqueda «mal» y orden por fecha salió horizontal, con su encabezado y sin controles del editor; «Ver más» aparece solo si el texto no cabe; la importación en "Prueba de tablas" tomó sola la hoja correcta del respaldo (3 filas listas, con sus relaciones) y, con celdas pegadas, marcó número, fecha inexistente, opción, Sí/No, relación y obligatoria; cerré la ventana sin agregar. Como visitante: Imprimir sí; Respaldo e Importar no. `npm run build` y `npm run lint` sin errores. |
| 2026-12-21 | **Pendientes de todos los procesos, fechas reales en Excel y búsqueda y filtros que se recuerdan**: botón **Pendientes** (solo editores) en el menú de Matriz de Riesgos con los pendientes de todos los procesos agrupados y "Abrir la matriz"; al exportar, fechas y números quedan como valores de Excel; la búsqueda, los filtros y el orden de cada tabla se recuerdan al salir y volver (mientras la pestaña siga abierta). Nuevos `PendientesProcesos`, `leerPendientesTodos` y `src/utils/vistaTabla.ts`. Sin migración. Revisado en Edge sin escribir nada: Pendientes muestra "1 riesgo con pendientes en 1 proceso" (Manufactura EPS, riesgo N. 6) y "Abrir la matriz" lleva a la matriz; en Manufactura EPS, con búsqueda "mal", filtro Tipo "Calidad" y orden por fecha descendente, al ir al menú y volver siguen los tres (2 de 6); en Excel, 09/01/2027 y 12/12/2026 llegan como fechas (formato dd/mm/aaaa) y el N. como número. En la tabla «Prueba de tablas» (Pruebas): filtros ofrecidos (Era necesario?, Estado del producto, Consideración de la compra), orden numérico de "Dinero total gastado" (2,000 · 4,500 · 5,000) y en Excel números, fechas y el color del nivel de la matriz de cruce. Sin sesión (en un contexto aislado del navegador): la barra, la búsqueda y Exportar funcionan, no hay columna de acciones y no aparece Pendientes. `npm run build` y `npm run lint` sin errores. |
| 2026-12-21 | **Buscar, filtrar, ordenar y exportar a Excel en las tablas, con la primera columna fija** (sección 4.5): barra arriba de cada matriz y tabla creada con búsqueda, filtros por columna (también "Solo con cambios recientes"), conteo y **Exportar a Excel**; títulos que ordenan; la columna N. se queda a la vista al desplazar a los lados. Nuevos `BarraTabla`, `useCeldasTabla`, `src/utils/textoCelda.ts`, `src/utils/xlsx.ts` e iconos `buscar`, `filtro`, `descargar`, `ordenar`, `ascendente` y `descendente`; `PanelRegistros` recibe la ruta para el nombre del archivo. Sin migración. Revisado en Edge en Manufactura EPS (6 riesgos), sin escribir nada: buscar "sale" deja 3 de 6; el filtro de Nivel de riesgo ofrece Alto, Bajo, Extremo, Importante y Moderado, y "Alto" deja el riesgo 9; Tipo "Calidad" deja 3; ordenar por fecha (las dos direcciones) y por nivel; la columna N. fija al desplazar; a 390 px de ancho. El archivo exportado lo abrí en Excel sin avisos de reparación: hoja con título, encabezados agrupados combinados, color rojo del nivel Extremo, filtros, títulos y primera columna fijos y las listas en renglones. `npm run build` y `npm run lint` sin errores. |
| 2026-12-21 | **Resaltado de filas con cambios** (sección 2.10): en las matrices y en las tablas creadas, la fila que un editor modifica queda resaltada (por omisión amarillo, un año); lo ven todos. Color, duración y si se usa se eligen en la tarjeta **Resaltado de cambios** de los criterios; las tablas creadas sin matriz de cruce ahora también tienen **Criterios de evaluación**. Migración `20261221010000_resaltado_cambios`, probada en PGlite con las 80 migraciones anteriores (35 comprobaciones: se puede ejecutar dos veces; la columna queda al final en borrador y publicada; no resaltan el alta, un cambio sin PATCH, un PATCH sin persona, otra operación ni guardar sin cambios; sí resaltan el PATCH de un editor y el cierre de acciones; no se puede poner ni quitar a mano; el historial no la registra; publicar la copia y no deja cambios pendientes, también con una tabla creada nueva y una columna agregada después; configuración validada, registrada en el historial de criterios, de solo lectura para visitantes y no editores, oculta con su tabla y quitada al eliminarla; funciones internas sin permisos). Revisado en Edge sin escribir nada: las matrices cargan sin la columna, la tarjeta se ve en los criterios y el resumen antes de guardar dice "de amarillo durante 1 año a rosa durante 6 meses"; cancelar deja «Todo publicado». Aplicada con la CLI el 2026-12-21; comprobado solo leyendo: sin sesión, lo publicado ya trae `ultimo_cambio` (vacío en lo editado antes) y `resaltado_cambios` se lee (sin filas: valores por omisión), y el borrador sigue dando «permission denied»; como editor, la matriz carga sus 6 filas sin resaltar, sin errores de consola, y sigue «Todo publicado». |
| 2026-12-21 | **Foto de la portada editable en el Modo editor**: botón **Cambiar imagen** sobre la foto, con la ventana `EditarPortada` (vista previa, elegir otra foto, volver a la original); la foto se reduce a 1920 px y menos de 1 MB antes de subirla (`reducirImagen`) y se publica con «Publicar Cambios». Se guarda como el icono del elemento `#foto` de la portada (`personalizacion_menus` y bucket `iconos-menus`): sin migración. Revisado en Edge sin guardar nada: el botón solo aparece con el Modo editor abierto en la portada, la vista previa cambia al elegir una imagen y aparece «Volver a la foto original», y al cancelar sigue «Todo publicado». Una imagen de 4000 × 3000 px (16,9 MB) quedó en 1920 × 1440 px y 422 KB. |
| 2026-12-21 | **Correos de contacto editables en el Modo editor**: con el Modo editor abierto, los botones Gestión de Calidad y MASH del pie llevan un lápiz que abre `EditarContacto` para definir el correo; se publica con «Publicar Cambios». Migración `20261221000000_contactos_sitio`, probada en PGlite con las 79 migraciones anteriores (21 comprobaciones: se puede ejecutar dos veces, filas iniciales, sin cambios por publicar al aplicarla, el editor cambia y se activan los cambios por publicar, correo inválido y clave desconocida rechazados, no se borra ni se escribe lo publicado, visitante y no editor sin acceso al borrador, publicar lleva el correo al modo lectura, `tablas_a_publicar()` sin permiso para la API). Sin la migración, el pie usa el correo del código. Aplicada con la CLI el 2026-12-21; comprobado solo leyendo: sin sesión se leen los dos correos publicados y el borrador da «permission denied»; como editor el pie muestra los dos correos de la base y sigue «Todo publicado». Revisado en Edge antes de aplicarla, sin escribir nada: lápices solo con el Modo editor abierto, ventana con validación, cancelar deja «Todo publicado». Corregido de paso: en el Modo editor los botones principales de la portada se enciman (ancho mínimo de 260 px en partes iguales). |
| 2026-12-21 | **Ruta, enlace al SharePoint, pie de contacto y títulos fijos en las tablas**: segunda fila en la franja con la ruta de la pantalla y "Documentos ISO ↗"; el logo lleva al inicio; ambos se desactivan mientras hay algo a medias (fila en edición, tabla guardándose, Modo editor); nuevo `PieSitio` con los correos de Gestión de Calidad y MASH (el mismo correo, visible también en modo lectura); la fila de títulos de las matrices se queda bajo la franja al bajar. Nuevos `src/config/sitio.ts`, `useBloqueoNavegacion`, `useTitulosFijos` e iconos `externo` y `correo`. Sin migración. Revisado en Edge: ruta en la portada, Matriz de Riesgos y Manufactura EPS; con una fila nueva abierta (sin guardar, luego cancelada) el logo y la ruta quedan desactivados y al cancelar se liberan; los títulos de Manufactura EPS se quedan bajo la franja al bajar y vuelven a su lugar arriba; portada a 390 px de ancho. `npm run build` y `npm run lint` sin errores. |
| 2026-12-21 | **Diseño unificado con el SharePoint**: paleta, letra y esquinas del tema del sitio "Documentos ISO México" (verde `#006a36`, grises Fluent, Segoe UI, esquinas de 4 px); siempre claro (se quitó el modo oscuro de `index.css` y `MapaCalor.css`); nueva franja superior `EncabezadoSitio` con el logo y el nombre del sistema, donde ahora va la barra del editor (se quitó el espacio que se reservaba para ella en la Información Visual, `body.con-sesion`); botones de menú blancos con borde verde; foto de la planta en la portada (la del SharePoint). Corregido el mismo día: el nombre de la franja recortaba la parte baja de la «g» (alto de línea 1.4). Sin migración. Revisado en Edge: portada, menú de Matriz de Riesgos, Manufactura EPS e Información Visual. `npm run build` y `npm run lint` sin errores. |
| 2026-12-18 | **Pantalla de carga al abrir el sitio** (al abrir o recargar se veían un momento todos los botones antes de ocultarse): nuevo `PantallaCarga`; `App` espera la sesión, el orden y ocultos de los menús y los botones creados (máximo 10 s). Probado en Edge con 3 recargas como editor y 3 como visitante sin sesión (ventana aislada), anotando cada botón que llegó a mostrarse desde el primer instante: ninguno apareció y desapareció. Sin migración. |
| 2026-12-18 | **Lo oculto no se puede ver de ninguna manera**: antes el ojo solo quitaba el botón de la pantalla; con la clave pública se podían leer los nombres y los datos de lo oculto. Migración `20261218000000_ocultos_privados` y `leerMenus` (orden publicado con `disposicion_publicada()`; si la función no existe, lee la tabla como antes). Probada en PGlite con las 78 migraciones anteriores (30 comprobaciones como visitante y como editor: botones, tablas, columnas, registros y archivos creados dentro de una página oculta; riesgos, oportunidades, aspectos y materializaciones de procesos y áreas ocultos; Política Integral; un certificado; personalización; lista de ocultos; orden del menú; tabla creada después; restaurar). **Corrección:** la revisión de correos del 2026-12-16 no incluyó `materializaciones_riesgo` ni `materializaciones_aspecto`, que seguían mostrando sin sesión el correo de quien registró (6 registros); esta migración lo corrige. Aplicada con la CLI el 2026-12-18, después de subir el código. Comprobado sin sesión: con Política Integral, Misión, Visión y Valores, Certificados y Partes Interesadas ocultos (originales) y Manual Integral y Ciclo de Vida ocultos (creados), sus documentos, su tabla y su archivo devuelven 0 filas, sus nombres no aparecen en ninguna lista, lo visible sigue igual (80 riesgos, 82 aspectos, 5 oportunidades, «Prueba de tablas»), ningún correo en 17 tablas, `disposicion_publicada()` responde, la tabla del orden ya no se lee directo y la API no deja llamar a las funciones de `privado`. |
| 2026-12-16 | **Ojo para ocultar botones en el Modo editor**: cualquier botón principal, original o creado, se oculta sin borrarlo y aunque tenga información; el bote de basura queda solo para eliminar botones creados. `Bienvenida` (ojo, lista Ocultos con los dos tipos), `App.tsx` (se quita la revisión de contenido de los originales: `contenido`, `conRegistros`, `conArchivo`, `conBotones`, `visibles`) e icono `ocultar`. Sin migración. Probado en una pestaña aparte (8 comprobaciones). **Incidente en la prueba:** la intercepción de escrituras no detuvo las de `botones_ocultos`, así que "Matriz de Riesgos" quedó oculta en el borrador real (no publicado) y "Ciclo de Vida" se ocultó y restauró; se quitó la fila de inmediato y se comprobó: borrador y publicados sin ocultos y "Todo publicado", como antes. |
| 2026-12-16 | **Correos ocultos para quien entra sin sesión**: al revisar se vio que la API entregaba sin sesión el correo completo de quien subió un archivo o creó un botón o una tabla (7 tablas y sus copias publicadas; la pantalla ya mostraba solo el usuario). Ahora la base guarda solo lo que va antes de "@". Migración `20261216010000_ocultar_correos`, probada en PGlite con las 77 migraciones anteriores y datos previos (15 comprobaciones: corte en borrador y publicado, fecha intacta, sin cambios pendientes, sin entradas de historial, registros nuevos de otra persona, permisos). Aplicada con la CLI el 2026-12-16; comprobado sin sesión en 12 tablas (las 7 afectadas, las matrices y las tablas creadas publicadas): ningún correo visible. |
| 2026-12-16 | **Lo creado desde el sitio ya no desaparece si falla una lectura** (tras el incidente de la entrada siguiente): las tres lecturas de `useCreados` son independientes; si una falla, lo demás se muestra con un aviso y el botón **Reintentar** (nuevo `AvisoCarga`), y no se redirige a la portada. Probado en una pestaña aparte con la lectura de tablas fallando a propósito y las escrituras bloqueadas (4 comprobaciones: aviso, botones creados visibles, Reintentar quita el aviso, la tabla vuelve a su menú). Sin migración. |
| 2026-12-16 | **Información Visual opcional en las tablas creadas**: casilla **Mostrar Información Visual** en "Datos de la tabla"; desmarcada, la tabla no muestra ese botón. Migración `20261216000000_informacion_visual_opcional`, probada en PGlite con las 77 migraciones (11 comprobaciones: valor por defecto, crear y modificar con y sin la clave, tipo inválido, solo editores, permisos). Aplicada con la CLI el 2026-12-16; comprobado en solo lectura que las dos tablas existentes quedaron con la casilla marcada. Incidente: una pestaña que se cargó con el código nuevo antes de aplicar la migración no mostró los botones creados desde el sitio (la lectura de las tablas fallaba y la página ocultaba todo lo creado); los botones nunca se borraron de la base. |
| 2026-12-09 | **Criterios de evaluación en las tablas creadas y botón "i" en las listas**: pantalla como la de las matrices originales para las tablas con matriz de cruce, descripción de cada opción y de cada nivel, renombrar opciones en uso y valores de la matriz que siguen a su opción al moverla, insertarla o quitarla (antes se guardaban por posición y podían quedar en otro cruce). Migración `20261209000000_criterios_tablas`, probada en PGlite con las 76 migraciones (29 comprobaciones) y la pantalla en una pestaña aparte con los guardados interceptados (16). Aplicada con la CLI el 2026-12-09. |
| 2026-12-09 | En la columna de acciones de las tablas, el **reloj** del historial pasa a la izquierda de editar (`FilaRegistro`). |
| 2026-12-09 | **Matriz de cruce: el editor se dibuja como la Información Visual** (para que el mapa de calor quedara como yo quería, había que llenar el editor «al revés»). El editor ponía la primera opción de las filas arriba y los encabezados de columna arriba; el mapa de calor pone la última opción arriba y las columnas abajo. Ahora el editor (`EditorCalculo`) usa la misma orientación, con los nombres de los ejes. Solo cambia el dibujo: los valores guardados son los mismos, así que lo ya capturado no se invierte ni hay que volver a llenarlo. (Cada valor se guarda por la **posición** de sus dos opciones; que las siga al moverlas se resolvió ese mismo día, ver la entrada de criterios de las tablas creadas.) Revisado en el navegador con la tabla «Prueba de tablas», sin guardar. |
| 2026-12-07 | Punto 1 de observaciones (migraciones fuera de git) cerrado: decidí dejarlas fuera de git. |
| 2026-12-07 | `actualizacion.md` (resumen para presentar al equipo lo agregado desde el último commit y cómo probarlo) se agrega al `.gitignore`: es una nota local y no se sube al repositorio. |
| 2026-12-05 | Usuarios aplicado con la CLI (migración y función del servidor) y probado en Supabase real con una cuenta de prueba (sección 17, punto 49). Correcciones: al elegir un rol, la lista lo muestra de inmediato y no acepta otro cambio mientras guarda (antes mostraba un momento el rol anterior); en pantallas de hasta 1100 px cada persona se muestra como tarjeta (los correos se partían letra por letra). Encontrado: permisos de ejecución de más en las funciones internas; corrección en `20261205010000` (punto 51), aplicada y comprobada. Decidí no usar invitaciones por correo. |
| 2026-12-05 | **Usuarios**: rol de **administrador**; botón **Usuarios** en la portada (solo administradores, debajo de una línea separadora) con la lista de personas con acceso, agregar usuario (crea su cuenta con una contraseña inicial), cambiar rol, asignar contraseña, quitar acceso e historial; **Mi contraseña** en la barra del editor. Migración `20261205000000` (probada en PGlite) y primera función del servidor (`supabase/functions/usuarios`). Probado con respuestas simuladas. |
| 2026-12-04 | Decisiones confirmadas: los riesgos 71, 83 y 84 se quedan con sus acciones cerradas (punto 19 de la sección 17) y **Origen** en Oportunidades se queda con su campo de búsqueda (con sugerencias y texto libre). |
| 2026-12-04 | **Fase 5: Información Visual de las tablas creadas** (sin migración): botón **Información Visual** arriba de cada tabla creada (también para visitantes); el panel se arma solo según el tipo de cada columna (indicadores, conteos por valor, mapa de calor y niveles de las matrices de cruce, registros por mes, más relacionados), usa las calculadas y filtra por la primera lista de opciones. Nuevos `InformacionTabla` y `src/utils/resumenTabla.ts`; `PanelVisual` admite paneles sin filtro; icono `grafica`. Probada con respuestas simuladas y en Supabase real (sección 17, punto 48). |
| 2026-12-04 | Fase 4 aplicada con la CLI y probada en Supabase real. Corrección: una fecha calculada se mostraba como "2026-11-05" en lugar de "05/11/2026" (la expresión que reconoce fechas había perdido sus escapes). |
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
| 1 | La carpeta `supabase/` (migraciones y datos de prueba) está en `.gitignore`, así que **las migraciones no están en el control de versiones**. | **Cerrado** el 2026-12-07: decidí que la carpeta siga fuera de git. Las migraciones aplicadas quedan anotadas en el historial de Supabase (`npx supabase migration list --remote`). |
| 2 | Hay **datos de prueba** cargados (riesgos con folio `PRUEBA-…`; aspectos y oportunidades si se ejecutaron sus archivos). | Borrarlos y publicar antes de usar el sistema con información real. |
| 3 | ~~Los procesos de riesgos se identifican por **nombre de texto** (por ejemplo "Cadena Suministro" sin "de").~~ | **Resuelto** el 2026-12-22 (`20261222060000`): los procesos y áreas nuevos se agregan desde el sitio y sus registros llevan una clave que no depende del nombre; renombrar cualquier proceso o área se hace con el lápiz del Modo editor (sección 2.7). Los originales siguen con su nombre de texto en la base. |
| 4 | Algunas tablas usan "riesgo" en singular (`actividad_riesgo_gvc`, `actividad_riesgo_ap`). | Inconsistencia solo de nombre; no afecta el funcionamiento. |
| 5 | La publicación es **global** (las tres tablas a la vez). | Si se requiere publicar por módulo o por proceso, hay que extender `publicar_cambios()`. |
| 6 | El botón "Relacionar riesgo" ofrece riesgos del **borrador** al editor. Si se relaciona un riesgo que aún no se publica, el visitante ve su número con el aviso "no está disponible en esta vista" hasta publicar. | Comportamiento esperado; publicar resuelve. |
| 7 | Los nombres de catálogos se cargaron tal como los entregó el área. Hay duplicados intencionales (la misma subactividad en dos principales) y algunas erratas conservadas a propósito. | Revisar con el área responsable si se desea depurar. |
| 8 | ~~El `README.md` del proyecto era la plantilla de Vite y no describía el sistema.~~ | **Resuelto** el 2026-12-21: borré la plantilla y este documento pasó a la raíz del repositorio como `README.md` (antes `sistemadegestion/DOCUMENTACION.md`), para que sea lo que se ve en GitHub. |
| 9 | Existe una carpeta vacía `sistemadegestion/utils/` de una estructura anterior. | Puede eliminarse; no la usa el código. |
| 10 | Las relaciones existentes antes de `20261126000000` quedaron como **preventivas**, salvo las que ya habían marcado ocurrencia (esas quedaron "Materializado"). Volver a ejecutar `seed_aspectos_prueba.sql` ya **no** sube la probabilidad de los riesgos: sus relaciones entran como preventivas. | Si alguna relación existente debe contar como ocurrencia, editarla y elegir "Porque ya se materializó". |
| 11 | La lógica en SQL se prueba en PGlite (sección 15), pero no contra Supabase: `pg_cron`, permisos y RLS reales solo se pueden comprobar ahí. | Verificar en Supabase después de aplicar las migraciones (sección 14). |
| 12 | Los cortes de frecuencia 4–11 (Periódica) y 12+ (Continua) son una propuesta: `frecuencia_aia` no da números para esos niveles. | Confirmarlos con el área; desde `20261202000000` se cambian en "Criterios de evaluación" de la Matriz de Aspectos. |
| 13 | La lógica en SQL de materializaciones (triggers, recálculo, tarea diaria) no se probó automáticamente por la misma razón que el punto 11. | Verificar en Supabase con las consultas de la sección 14. |
| 14 | Las materializaciones de un aspecto cuentan como ocurrencia de su riesgo **aunque la relación sea preventiva** (decisión tomada para respetar "si se registra que se materializó, que se actualice la probabilidad"). | Si solo deben contar las relaciones "Materializado", se cambia una condición en `fecha_ocurrencia_fuentes()`. |
| 15 | Servicios Generales no tiene matriz de riesgos asociada. | Si debe relacionar riesgos, indicar de qué matriz y cambiar `procesoRiesgos` en `aspectos.tsx`. |
| 16 | `20261127000000` elimina el texto libre `riesgo_aspecto` de las oportunidades (los 5 registros de prueba tenían textos como "Aspecto: Consumo de agua"). | Las relaciones se vuelven a hacer desde el modal. Si había datos reales en esa columna, respaldarlos antes de ejecutar la migración. |
| 17 | Las oportunidades con un proceso sin equivalente en la matriz de riesgos (p. ej. "Gestión Estratégica", "Optimización y seguridad de los procesos") conservan su nombre y **no aparecen en ningún dashboard**. Hoy no hay ninguna (las 5 existentes sí tienen equivalente). | Si aparecen, cambiarles el proceso por SQL o agregar ese proceso a la matriz de riesgos. |
| 18 | Al cerrar acciones la efectividad no cambia: pasa a "Efectivo" hasta que la probabilidad baja de 5 (un mes después del cierre). No se revierte la efectividad si se borra la ocurrencia que la cambió. | Revisar a mano si se borró una ocurrencia por error. |
| 19 | Los riesgos con ocurrencias previas a `20261127010000` quedaron con sus acciones "cerradas" en la fecha de su última ocurrencia (para no subir su probabilidad de golpe). Al 26/11/2026, en lo publicado, son los riesgos 71, 83 y 84 (los tres con P = 5, así que no cambian hoy). | **Lo decidí** el 2026-12-04: se quedan cerrados. (Si algún día deben abrirse: `acciones_cerradas = null` en esos riesgos, borrador y publicada, y recalcular.) |
| 20 | ~~Los buckets de documentos son **públicos**: un archivo del borrador se puede abrir si alguien conoce su URL (lleva un identificador aleatorio y la app no la muestra al modo lectura).~~ | **Resuelto** el 2026-12-22: buckets privados con enlaces firmados (sección 7.3, `20261222040000`). |
| 21 | ~~Al publicar un archivo nuevo (en cualquiera de los documentos), el publicado anterior queda en el bucket (no se borra solo).~~ | **Resuelto** el 2026-12-22: se borra después de publicar (sección 7.3, `20261222040000`). |
| 22 | La lógica de Storage (bucket y políticas) no se pudo probar fuera de Supabase: en PGlite se simuló el esquema `storage`. | Después de ejecutar la migración, subir un archivo de prueba y publicarlo. |
| 23 | El orden y la personalización de los menús se guardan por el **nombre original** del botón en el código. Renombrarlo desde el Modo editor no afecta, pero si se cambia el nombre **en el código**, el botón pierde su lugar, nombre y color hasta que se vuelvan a ajustar. | Volver a usar el Modo editor después de un cambio así en el código. |
| 24 | Las tablas de los menús no guardan quién hizo cada cambio ni cuándo (se quitaron para que "Publicar cambios" no se active sin cambios reales). | Si se necesita esa auditoría, agregar una tabla de historial aparte que no participe en la comparación. |
| 25 | ~~Un icono que estaba publicado y se reemplaza queda en el bucket `iconos-menus` después de publicar el nuevo (igual que los documentos).~~ | **Resuelto** el 2026-12-22: se borra después de publicar (sección 7.3). |
| 26 | Los criterios de evaluación **se aplican al guardar**: no pasan por el borrador ni por "Publicar Cambios". | Es intencional (son reglas, no registros); cada cambio pide confirmación y queda en `historial_criterios`. Si se necesitara revisarlos antes de publicarlos, habría que darles borrador y publicada como a los registros. |
| 27 | ~~Los nombres de los niveles no se podían cambiar ni agregar o quitar niveles.~~ | **Resuelto** el 2026-12-02 con `20261202010000` (sección 2.6). |
| 28 | Cambiar los plazos de la P o la F automáticas no cambia las descripciones de sus escalas (p. ej. "Ha ocurrido en el último mes"). | El aviso al guardar lo recuerda; actualizarlas en la tarjeta de la escala. |
| 29 | Cambiar los plazos de la P puede cambiar la efectividad: si un riesgo baja de 5 por el nuevo plazo, pasa a "Efectivo" (misma regla de la sección 8.7). | Esperado; revisar los riesgos afectados después de un cambio grande. |
| 30 | ~~No hay botón para deshacer un cambio de criterios.~~ | **Resuelto** el 2026-12-21: **Volver a como estaba** en el historial de criterios (sección 2.6). |
| 31 | **Plan "sin depender de un programador"** (acordado el 2026-12-02): 1) criterios editables (**hecho**); 2) constructor de tablas (**hecho** el 2026-12-03; los crean los editores): botón tipo Tabla en la portada, diseñar columnas y crear la tabla real con su borrador, publicada y permisos; 3) cambiar tablas creadas (agregar, renombrar, archivar columnas) y columna "Relación con…" (llave foránea real) (**hecho** el 2026-12-03); 4) matrices de cruce y columnas calculadas desde un menú (sin fórmulas libres) (**hecho** el 2026-12-04); 5) Información Visual genérica (**hecha** el 2026-12-04, sin migración). Para las fases 2–5 se recomendó un rol de **administrador** aparte del de editor y archivar columnas antes de borrarlas. | Las cinco fases están hechas y probadas en Supabase real (la 5, en el punto 48). |
| 32 | `20261202000000` se probó en PGlite (sin `pg_cron` ni Supabase real): permisos de `authenticated`, RLS de `historial_criterios` y la llamada RPC real no se han probado en Supabase. | Después de ejecutarla, cambiar y regresar un valor desde la pantalla con una cuenta de editor y revisar `historial_criterios`. |
| 33 | Al quitar un nivel de escala, sus registros pasan **solos** al nivel conservado de abajo (la confirmación dice cuántos). | Si se prefiere elegir a qué nivel pasan, o impedir quitarlo mientras se use, es un cambio en `guardar_criterios`. |
| 34 | `20261202010000` se probó en PGlite con las migraciones reales y la pantalla con respuestas simuladas. El 2026-12-03 se ejecutó en Supabase y se revisó con datos reales en modo editor: columnas nuevas con los valores esperados, las tres pantallas de criterios, la Información Visual de las tres secciones (indicadores con los niveles de la base: 47 de 80 riesgos, 2 de 5 oportunidades, 20 de 81 aspectos), insignias de nivel en una matriz, y la revisión de `guardar_criterios` sin aplicar (respondió con su resumen; no se escribió nada). También se probó un guardado real (`aplicar = true`): el color de «Bajo» (riesgos) pasó de blanco a gris y regresó a blanco; ambos cambios se aplicaron, quedaron en el historial con usuario y hora, y la base terminó como estaba (`#ffffff`). | **Resuelto.** |
| 35 | ~~Las columnas de una tabla creada no se podían cambiar. El **tipo** de una columna guardada seguía sin poder cambiarse.~~ Relación con… y Calculada siguen sin cambiar de tipo. | Resuelto en la fase 3 y, el tipo, el 2026-12-22 con vista previa (sección 2.7, `20261222030000`). |
| 36 | La base solo impide repetir el nombre entre los botones **creados** de un menú; contra los botones fijos (y sus nombres renombrados) lo revisa la pantalla de "Crear". | Suficiente mientras se cree desde el sitio. |
| 37 | ~~Las tablas creadas no tienen Información Visual ni se relacionan con otras tablas.~~ | **Resuelto:** relaciones en la fase 3; Información Visual en la fase 5 (2026-12-04). |
| 38 | `20261203000000` se probó en PGlite (con roles y RLS), con respuestas simuladas y, el 2026-12-03, en Supabase real con una tabla de prueba: crearla (se abre directo), capturar un registro ("3,75" se guardó como 3.75), el visitante no la ve antes de publicar, publicar (el visitante ve la tabla y su registro, y no puede leer el borrador: permiso denegado), borrar el registro, publicar y eliminar la tabla (desaparece para todos; quedó "Todo publicado"). La API reconoce la tabla nueva sin esperar. | **Resuelto.** |
| 39 | ~~Un botón creado no se puede mover a otro menú (habría que eliminarlo vacío y volver a crearlo).~~ | **Resuelto** el 2026-12-22: "Mover a…" en el Modo editor (sección 2.7, `20261222010000`). |
| 40 | `20261203010000` se probó en PGlite, con respuestas simuladas y, el 2026-12-03, en Supabase real (página, archivo con imagen y tabla dentro; publicar; visitante; quitar, publicar y eliminar). | **Resuelto.** |
| 41 | ~~Al **quitar** un archivo que ya estaba publicado y luego publicar, el archivo viejo se queda en el bucket (nadie lo borra: al quitarlo lo seguía usando lo publicado). Pasa en todas las pantallas de documento y en los botones de archivo; la prueba del 2026-12-03 dejó así una imagen (`localhost.png`, unos 30 KB) en `archivos-creados`. Los editores no pueden listar los buckets desde la app.~~ | **Resuelto** el 2026-12-22: después de publicar se borran los archivos que ya no usa nadie (sección 7.3, `20261222040000`). |
| 42 | Que un botón original "no tenga información" lo revisa la pantalla (no la base): un editor que use la API directamente podría ocultar uno con datos. | Ocultar no borra nada y se restaura desde el Modo editor; no hace falta más. |
| 43 | `20261203030000` se probó en PGlite, con respuestas simuladas y, el 2026-12-03, en Supabase real: tabla con relación a la Matriz de Riesgos; registro sin la obligatoria → "Completa: Concepto"; registro con un riesgo; editar estructura (renombrar, archivar, agregar una relación con la misma tabla); un registro apuntando a otro bloqueó borrar el apuntado; publicar (el visitante ve los dos); borrar, publicar y eliminar la tabla (quedó "Todo publicado"). El bloqueo de borrar un riesgo real no se probó a propósito (no se arriesgan datos de producción); es la misma llave foránea. | **Resuelto.** |
| 44 | Los encabezados de las matrices se identifican por su texto original en el código: si un programador cambia ese texto, el cambio guardado deja de aplicarse (vuelve el original) hasta guardarlo de nuevo. | Al cambiar un encabezado en el código, actualizar `columnas_matriz` (y `matriz_ocultables` si es una columna ocultable). |
| 45 | `20261203040000` se aplicó con la CLI y se probó en Supabase real (2026-12-03) en Evaluación de Oportunidades: «Enfoque» → «Enfoque (prueba)», ocultar Antecedentes y agregar «Prueba (borrar)» (se vieron así en TI y el visitante vio los cambios); luego se restauró todo y la columna se eliminó de las dos tablas reales. Siempre quedó "Todo publicado" (agregar o quitar una columna vacía no crea cambios por publicar). | **Resuelto.** |
| 46 | Las columnas calculadas se calculan en la pantalla (como el nivel de riesgo): no se pueden ordenar ni filtrar en la base. | La Información Visual de las tablas creadas sí las usa (fase 5, mismo motor `calcularFila`). |
| 47 | `20261204000000` se aplicó con la CLI y se probó en Supabase real (2026-12-04): tabla con Total = Cantidad × Precio, Vence = Fecha + 1 mes, Días = de hoy a Vence, Estado = condición sobre Días y Nivel = matriz Peligro × Volumen; con Cantidad 3, Precio "2,5" y una fecha de hace dos meses dio 7.5, -29 días, «Vencido» y el nivel de la matriz, también en la vista previa al editar. La base solo guardó las columnas capturadas; los cálculos se guardaron con campos reales. Publicar, revisar como visitante y eliminar dejaron "Todo publicado". | **Resuelto.** |
| 48 | La Información Visual de las tablas creadas (fase 5) se probó el 2026-12-04 con respuestas simuladas (24 comprobaciones): con una tabla de número, lista, Sí / No, fecha, relación con la Matriz de Riesgos, una calculada de operación y una matriz de cruce, dio los totales esperados (también de la calculada), el mapa de calor y la distribución por nivel, los conteos con "Sin valor", los registros por mes y los riesgos más relacionados; el filtro, el modo visitante (lee solo lo publicado) y una tabla vacía sin listas (sin filtro, "Todavía no hay registros"). El mismo día se probó en Supabase real con una tabla de prueba (Cantidad, Precio, Total = Cantidad × Precio, Tipo de lista, Atendido Sí / No y Fecha) y dos registros: el botón aparece arriba de la tabla y el panel mostró 2 registros, Cantidad 5, Precio 12.5, Total 27.5 (de la calculada), los conteos de Tipo y Atendido, registros por mes (nov y dic 2026) y el filtro por Tipo; publicar, borrar los registros, publicar y eliminar la tabla dejaron "Todo publicado", sin errores de consola. El filtro aplicado solo se comprobó con respuestas simuladas (en la prueba real falló la lectura del script, no la pantalla). Lee los registros completos de la tabla para calcular (como su panel de captura). | **Resuelto.** Si una tabla llega a miles de registros, conviene calcular los resúmenes en la base. |
| 49 | Usuarios (`20261205000000` y la función `usuarios`): la migración se probó en PGlite (30 comprobaciones: roles, protecciones, permisos e historial) y la pantalla con respuestas simuladas (16). El 2026-12-05 se aplicaron con la CLI (la función, la primera del proyecto, con `functions deploy --use-api --no-verify-jwt`) y se probaron en Supabase real con la cuenta de prueba `prueba.sgi@example.com` (dominio reservado para ejemplos): botón **Usuarios** debajo del separador de la portada; agregar (la cuenta entra con la contraseña inicial, es editora y no administradora); esa cuenta, sin ser administradora, recibe 403 de la función y el rechazo de `listar_usuarios`; un visitante sin sesión también recibe 403; cambiar a administrador y de vuelta a editor; asignar contraseña (la anterior deja de servir, la nueva sí); quitar acceso (ya no es editora); volver a agregarla (ya tenía cuenta: se le dio acceso); "Mi contraseña" pide la actual (no se cambió la del administrador). Sin errores de consola y "Todo publicado". | **Resuelto.** La cuenta de prueba quedó **sin acceso** en Supabase (la pantalla no borra cuentas); se puede borrar en Authentication → Users. |
| 50 | La contraseña inicial la escribe el administrador y la entrega él; el sitio no envía correos (lo decidí el 2026-12-05: sin invitaciones por correo). Al quitar el acceso, la cuenta sigue existiendo (sin permisos de edición). | Pedir a cada persona que cambie su contraseña en "Mi contraseña". |
| 51 | En la prueba real se vio que un **visitante sin sesión podía ejecutar las funciones internas** de `20261205000000` (`usuarios_correo`, `usuarios_exigir_admin` y, por lo tanto, `usuarios_anotar`: podía escribir movimientos falsos en `historial_usuarios`). Causa: Supabase da permiso de ejecución a `anon` y `authenticated` en funciones nuevas, y esa migración solo lo quitó de `public` (las anteriores sí lo quitan de los tres). No exponía datos ni permitía cambiar accesos (las demás exigen administrador por dentro). No se llamó a `usuarios_anotar` para comprobarlo (no se ensució el historial). Corrección: `20261205010000_usuarios_permisos` (probada en PGlite con los permisos por defecto de Supabase, 19 comprobaciones). | **Resuelto** el 2026-12-05: aplicada con la CLI. Comprobado en Supabase: un visitante recibe "permission denied" en `usuarios_correo`, `usuarios_exigir_admin`, `listar_usuarios` e `historial_de_usuarios` (sigue pudiendo preguntar `es_admin` y `es_editor`, que solo responden "no"), y la pantalla Usuarios sigue funcionando para el administrador (6 personas, 9 movimientos). |
| 52 | "Último acceso" es el último **inicio de sesión** (`auth.users.last_sign_in_at`): quien mantiene la sesión abierta en su navegador no lo actualiza aunque use el sitio. | Esperado. |
| 53 | Historial de cambios (`20261207000000`): probado en PGlite (con tablas simplificadas, con las migraciones reales de tablas creadas y con **las 72 migraciones reales en orden**: restaurar riesgos y aspectos con materializaciones, pendientes, relaciones y recálculos, 33 comprobaciones) y con respuestas simuladas en la pantalla. **Aplicada el 2026-12-07 y probada en Supabase real** (con visto bueno, sin tocar registros reales): · **Riesgo de prueba** (N. 87, Administración Financiera) con una materialización: se borró desde la pantalla y se restauró con «Historial → Borrados → Restaurar». Regresó idéntico: el riesgo (mismo número, probabilidad 5, efectividad), su materialización y su pendiente, sin pendientes nuevos. El reloj de la fila mostró Alta, Cambio, Cambio, Borrado y Restaurado. Después, una materialización nueva abrió su pendiente como siempre (los disparadores quedaron encendidos), así que apagar disparadores sí funciona en Supabase. · **Tabla de prueba:** alta, cambio (antes → después) y borrado con usuario; se restauró igual. · **Permisos:** un visitante recibe "permiso denegado" al leer el historial, y un editor no puede llamar las funciones internas. · **Limpieza:** se borró todo lo de prueba y quedó "Todo publicado", sin errores de consola. El historial del riesgo 87 y de la tabla de prueba se va solo con la limpieza (a los 30 días y al día siguiente, respectivamente); desde la API nadie lo puede borrar. | Cerrado. |
| 54 | Al restaurar, una relación de otro registro que mientras tanto se cambió a otro no se toca, y un registro que apunta a otro que sigue borrado no se puede restaurar hasta restaurar ese. Se apagan por un momento los disparadores de riesgos, aspectos y materializaciones: otras operaciones sobre esas tablas esperan a que termine la restauración (milisegundos). | Esperado. |
| 55 | ~~Los recálculos automáticos (probabilidad, frecuencia) dejan un movimiento "por el sistema" cada vez que cambian un valor.~~ | **Resuelto** el 2026-12-22 (`20261222050000`): los cambios sin persona ya no se registran; los anteriores se conservan. |
| 56 | ~~Al ejecutar todas las migraciones en orden en una base vacía (prueba del 2026-12-07) aparecieron dos detalles: `20261021000000_matriz_riesgos.sql` empieza con un `+` sobrante antes de `--` (error de sintaxis), y `20261109000000` supone que `tipo_riesgo` y `procesos` ya se renombraron a mano en el panel. En Supabase ya están aplicadas, así que no afecta.~~ | **Resuelto** el 2026-12-22: quité el `+` y `20261109000000` hace ella misma los dos renombres si faltan. Todas las migraciones se aplican en orden en una base vacía (PGlite) sin pasos a mano. |
| 57 | Los correos del pie de contacto los puede ver cualquiera que abra el sistema, también sin sesión (`contactos_sitio_publicados` y, de respaldo, `src/config/sitio.ts`). MASH empieza con el correo de Gestión de Calidad. | Lo decidí el 2026-12-21. Se cambian con el lápiz del Modo editor y «Publicar Cambios»; el del código solo se usa si no se puede leer la base. |
| 58 | El resaltado de cambios empieza a contar desde que se aplique `20261221010000`: lo editado antes no se resalta. Para saber que una edición la hizo una persona desde el sitio, la base usa la petición de la API (PATCH directo a la tabla, o `cerrar_acciones_riesgo`): un cambio hecho desde el panel de Supabase o con SQL no resalta. Si se agrega otra pantalla que edite filas con una función propia, hay que agregarla en `resaltado_marcar` para que cuente. | Esperado. Aplicada el 2026-12-21. |
| 59 | ~~Exportar a Excel guardaba las fechas y los números con comas como texto.~~ Búsqueda, filtros y orden se calculan en el navegador con lo que se ve, así que con tablas de miles de filas podrían tardar. | Fechas y números **resuelto** el 2026-12-21 (quedan como valores de Excel). Si alguna tabla crece mucho, se puede mover la búsqueda a la base. |
| 60 | El repositorio de GitHub es **público**: lo dejé así porque Vercel no me dejaba desplegarlo de otra forma. Cualquiera puede leer el código y este documento (diseño de seguridad, nombres de tablas y funciones, el correo de contacto) y el historial de git. No hay contraseñas, `.env` ni la clave `service_role` en el repositorio (revisado el 2026-12-21); la clave pública de Supabase está en el sitio por diseño, y lo que protege los datos son las políticas de la base (sección 9). Las migraciones y los datos de prueba no se suben. | Nunca subir `.env`, claves ni datos reales. Si algún día se necesita privado, Vercel lo permite con un repositorio privado de una cuenta personal o con un plan de pago para organizaciones. |
| 61 | El botón **Agregar** de «Importar desde Excel» no lo probé contra la base, para no escribir en los datos reales: la revisión sí la probé completa. Agregar usa la misma función que el botón **+** (mismas validaciones y mismo historial), uno por uno. El respaldo y la impresión salen del navegador y no escriben nada. | Probarlo una vez en "Prueba de tablas" con 2 o 3 filas y borrarlas después (se pueden restaurar 30 días desde el Historial). Importar dos veces el mismo archivo duplica los registros: revisar antes de agregar. |
| 62 | La bitácora de publicaciones dice qué registros cambiaron por número, no qué campos: para el detalle está el historial de cada registro. En documentos, menús y correos de contacto solo dice que cambiaron. | Esperado. |
| 63 | ~~Los comentarios de la Matriz de Riesgos no salían en el **Respaldo en Excel** ni en **Exportar a Excel**.~~ En la impresión siguen sin salir (solo el valor de cada celda). | **Resuelto** el 2026-12-22: en los dos van como notas de Excel en su celda (secciones 2.11 y 4.5). |
| 64 | Los enlaces firmados de los archivos duran 12 horas: si una pantalla se queda abierta más tiempo, abrir el documento desde ahí puede fallar. | Recargar la página pide enlaces nuevos. |
| 65 | Al cambiar el tipo de una columna, los valores de los borrados que todavía se pueden restaurar que no se puedan convertir quedan vacíos (la vista previa solo revisa los registros que existen). El historial de cambios conserva los valores de antes como estaban. | Esperado; revisar el registro después de restaurarlo. |
