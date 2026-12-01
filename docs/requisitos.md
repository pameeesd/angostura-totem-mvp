# Requisitos del sistema turístico del Centro de Visitantes Angostura (SCRUM-14)

**Estado:** Consolidado y completado como Línea Base Oficial el **11 de noviembre de 2026**.  
**Responsable técnico (R/A):** Pablo (EDT 1.2.1 / SCRUM-14 / Épica SCRUM-6). Revisión: Pamela (Frontend, UX e Infraestructura).  
**Entregable formal:** Especificación formal de requisitos funcionales y no funcionales, reglas de negocio incorporadas y criterios de aceptación comprobables del MVP.

---

## 1. Ficha de cierre de tarea SCRUM-14

| Parámetro | Detalle de cumplimiento |
|---|---|
| **Identificador** | [SCRUM-14](https://angostura.atlassian.net/browse/SCRUM-14) (EDT 1.2.1) |
| **Título** | Versionar requisitos y matriz de trazabilidad con aceptación |
| **Responsable principal** | Pablo (R/A) \| Revisión: Pamela |
| **Ciclo asignado** | C1 (Línea base y prototipo) |
| **Fecha objetivo / Cierre** | Programada: 03/11/2026 \| Cerrada y validada: 11/11/2026 |
| **Dependencias resueltas** | [SCRUM-12](https://angostura.atlassian.net/browse/SCRUM-12) (Diagnóstico) y [SCRUM-13](https://angostura.atlassian.net/browse/SCRUM-13) (Reglas de negocio) |
| **Criterio comprobable de término** | Especificación formal de RF-01 a RF-13 y RNF-01 a RNF-08 con criterios de aceptación comprobables; formalización de metas cuantitativas de usabilidad y rendimiento (DEC-34 a 36); delimitación de IA como módulo complementario manteniendo el árbol determinista como obligatorio; y vinculación completa en la matriz de trazabilidad (CP-01 a CP-34). Cumplido al 100%. |

---

## 2. Alcance del MVP y delimitación técnica

El sistema **Tótem Kiosco Interactivo Angostura** comprende:
1. **Experiencia pública táctil en podio horizontal 16:9 de 43" (Touch Data ADV4331):** mapa interactivo 2D (MapLibre GL JS + MapTiler), catálogo de pymes filtrable, fichas detalladas y asistente de orientación guiado.
2. **Formulario web de solicitud y actualización para emprendedores:** accesible vía código QR o enlace web, con georreferenciación rural interactiva sobre mapa.
3. **Panel web de administración para el Guía Turístico de Colbún:** autenticación segura, revisión y dictamen de solicitudes, verificación manual de RUT en el SII, edición directa de fichas y control del estado operativo («Publicada», «Inactiva», «Rechazada»).

> [!IMPORTANT]
> **Delimitación del Asistente Virtual:**
> - **Requisito obligatorio e indispensable:** Árbol de navegación y opciones temáticas guiadas deterministas basadas de forma exclusiva en el catálogo vigente publicado, sin alucinación de datos y con derivación al mesón del centro.
> - **Función complementaria y opcional:** Inferencia por Inteligencia Artificial (traducción supervisada de descripciones y sugerencias textuales para el guía) sujeta a conectividad y recursos de hardware (no bloqueante para la operación del kiosco).
>
> **Exclusiones explícitas del MVP:** Aplicación móvil nativa descargable, geolocalización de teléfonos personales, reservas en línea, pasarelas de pago y comercio electrónico.

---

## 3. Requisitos funcionales (RF-01 a RF-13)

### RF-01: Vista principal táctil del kiosco
- **Actor:** Visitante del Centro de Visitantes.  
- **Prioridad:** Alta.  
- **Descripción:** Presentar una interfaz gráfica optimizada para el podio táctil horizontal Touch Data ADV4331 (1920 × 1080 CSS base).  
- **Criterios de aceptación:**
  1. La pantalla inicial ofrece acceso inmediato y táctil a mapa, catálogo de pymes, categorías temáticas y asistente de orientación.
  2. Todas las zonas de pulsación (*hitboxes*) de acciones primarias tienen un tamaño mínimo de **64 × 64 px a 80 px de altura** (y secundarias ≥ 48 × 48 px), cumpliendo WCAG 2.2 AAA.
  3. No requiere cursor (*hover*), clic secundario ni teclado físico para ninguna acción de consulta.
  4. Dispone de conmutador bilingüe (**Español / Inglés**) visible en la esquina superior izquierda (DEC-25).
  5. Incorpora temporizador de inactividad: tras **120 segundos** sin pulsaciones táctiles, despliega aviso de advertencia de **20 segundos** antes de reiniciar la sesión al estado inicial (DEC-36).

### RF-02: Mapa interactivo del territorio
- **Actor:** Visitante.  
- **Prioridad:** Alta.  
- **Descripción:** Visualizar el mapa interactivo del embalse Angostura (Santa Bárbara y Quilaco) con la referencia fija del Centro de Visitantes y los marcadores de pymes publicadas.  
- **Criterios de aceptación:**
  1. Renderizado cartográfico 2D fluido mediante MapLibre GL JS y teselas vectoriales de MapTiler Free.
  2. El mapa muestra un icono distintivo fijo que indica la posición del tótem (*«Usted está aquí»*).
  3. Solo se renderizan marcadores de pymes con estado **«Publicada»** y georreferenciación validada.
  4. Incluye controles táctiles de zoom (`+` / `-`) y botón de recentrado al Centro de Visitantes.
  5. En caso de corte momentáneo de red Wi-Fi, el mapa mantiene en pantalla las teselas cargadas y emite una alerta no intrusiva sin bloquear la interfaz (ADR-04).

### RF-03: Apertura y consulta de fichas desde el mapa
- **Actor:** Visitante.  
- **Prioridad:** Alta.  
- **Descripción:** Tocar un marcador geográfico o tarjeta del catálogo para abrir la ficha descriptiva correspondiente.  
- **Criterios de aceptación:**
  1. Al pulsar un pin en el mapa o una tarjeta, la ficha se despliega en un panel lateral en un tiempo **≤ 2 segundos** (DEC-35), sin ocultar por completo el contexto espacial del mapa.
  2. Permite cerrar la ficha en cualquier momento mediante un botón de retorno táctil visible para volver a la navegación general.
  3. Si una ficha pasa a estado «Inactiva» o es despublicada, cualquier intento de consulta por URL o identificador devuelve un mensaje controlado de indisponibilidad.

### RF-04: Información validada y tarifas en moneda nacional
- **Actor:** Visitante.  
- **Prioridad:** Alta.  
- **Descripción:** Exhibir la información comercial aprobada de cada pyme en español e inglés.  
- **Criterios de aceptación:**
  1. Contenido visible: nombre comercial, categoría, descripción aprobada, vías de contacto público (teléfono/WhatsApp, web o redes) y coordenadas.
  2. **Privacidad estricta:** El correo de gestión de la pyme y las notas internas del guía **nunca se exhiben** al público (RN-05).
  3. Precios y tarifas se etiquetan expresamente en pesos chilenos (**CLP**) en ambas versiones lingüísticas (DEC-32).
  4. Los horarios son flexibles: ante ausencia de horario fijo comercial, se rotula como **«Atención previa reserva»** (DEC-30).

### RF-05: Asistente virtual de orientación turística
- **Actor:** Visitante.  
- **Prioridad:** Media.  
- **Descripción:** Proveer orientación guiada mediante árbol de decisiones determinista y asistencia de información turística.  
- **Criterios de aceptación:**
  1. **Núcleo determinista (obligatorio):** El visitante navega mediante botones temáticos de opciones guiadas (¿Dónde comer?, ¿Qué hacer hoy?, Alojamiento, Artesanías), recomendando exclusivamente pymes vigentes en estado «Publicada».
  2. **Neutralidad:** No prioriza comercialmente a ningún emprendedor; las opciones se presentan de forma equitativa por cercanía o categoría.
  3. **Módulo IA (complementario):** Si la inferencia local/API está activa, asiste en la interpretación de consultas; si no está disponible o falla la red, el sistema opera al 100% mediante las opciones deterministas sin interrupción.
  4. Ante búsquedas sin coincidencias o consultas fuera de ámbito, ofrece alternativas temáticas o invita a acudir al mesón presencial de guías (RN-07). No inventa datos.

### RF-06: Formulario de solicitud de alta de pyme
- **Actor:** Emprendedor / Pyme.  
- **Prioridad:** Alta.  
- **Descripción:** Formulario web accesible vía código QR en el kiosco o enlace directo para postular un negocio.  
- **Criterios de aceptación:**
  1. Campos obligatorios: Nombre de fantasía, Razón Social, **RUT del titular/empresa**, comuna de pertenencia (**Santa Bárbara o Quilaco** exclusivamente), categoría, descripción, teléfono de contacto y correo electrónico privado de gestión.
  2. Si la comuna seleccionada no pertenece a Santa Bárbara o Quilaco, el formulario alerta de la restricción territorial (RN-03).
  3. El envío exitoso asigna estado inicial **«Pendiente»** y emite acuse de recibo al correo del solicitante.
  4. La pyme en estado pendiente **no aparece** en mapa, catálogo ni chatbot.

### RF-07: Revisión y visación administrativa por el Guía
- **Actor:** Guía del Centro de Visitantes (Administrador).  
- **Prioridad:** Alta.  
- **Descripción:** Panel administrativo para revisar antecedentes, verificar formalización y dictaminar solicitudes.  
- **Criterios de aceptación:**
  1. El guía accede mediante autenticación de credenciales seguras.
  2. Verificación de formalización: El guía contrasta el RUT ingresado en el portal público del SII y evalúa la pertinencia territorial (RN-04).
  3. Opciones de dictamen:
     - **Aprobar:** Solo posible si datos y ubicación geográfica están confirmados (transiciona a «Publicada»).
     - **Observar:** Envía correo al solicitante solicitando corrección de datos específicos.
     - **Rechazar:** Requiere ingresar motivo obligatorio. Si es por causa territorial fuera de Santa Bárbara/Quilaco, se rechaza de plano sin derecho a reenvío (DEC-24).

### RF-08: Gestión continua del catálogo y edición directa
- **Actor:** Guía Turístico.  
- **Prioridad:** Alta.  
- **Descripción:** Actualizar contenidos, editar fichas directamente o cambiar estados operativos.  
- **Criterios de aceptación:**
  1. El guía puede editar textos, descripciones y datos de contacto de cualquier ficha directamente para asegurar calidad editorial.
  2. Todo cambio registra fecha, hora y usuario autor en el historial de auditoría (DEC-05).
  3. Las actualizaciones solicitadas por la pyme requieren aprobación administrativa previa antes de impactar la versión pública.

### RF-09: Gestión de ubicaciones geográficas verificadas
- **Actor:** Guía Turístico.  
- **Prioridad:** Alta.  
- **Descripción:** Contrastar y visar la exactitud geográfica de las coordenadas rurales declaradas.  
- **Criterios de aceptación:**
  1. El panel permite visualizar sobre el mapa satelital/vectorial el punto propuesto por la pyme junto con referencias textuales de acceso (ej. *"Km 12 Ruta Q-61"*).
  2. El guía valida el punto basándose en conocimiento local o solicita ajuste de marcador si la posición cae en zona incoherente.

### RF-10: Separación estricta de registros en base de datos
- **Actor:** Sistema / Guía.  
- **Prioridad:** Alta.  
- **Descripción:** Aislar física y lógicamente el contenido público del contenido administrativo y en revisión.  
- **Criterios de aceptación:**
  1. Los endpoints públicos (`/api/v1/catalogo/`) filtran a nivel de consulta SQL (`status = 'PUBLICADA'`).
  2. Registros en estado `PENDIENTE`, `OBSERVADA`, `RECHAZADA` o `INACTIVA` quedan completamente inaccesibles para el visitante del kiosco.

### RF-11: Selector y confirmación interactiva de ubicación rural
- **Actor:** Emprendedor / Pyme.  
- **Prioridad:** Alta.  
- **Descripción:** Selector cartográfico con marcador arrastrable para ubicar locales sin numeración postal estándar.  
- **Criterios de aceptación:**
  1. El solicitante puede desplazar un pin sobre el mapa de la comuna y confirmar las coordenadas resultantes (latitud/longitud con precisión mínima de 6 decimales).
  2. El sistema exige confirmación explícita del punto antes de permitir el envío del formulario.

### RF-12: Persistencia e integridad de coordenadas
- **Actor:** Sistema.  
- **Prioridad:** Alta.  
- **Descripción:** Almacenamiento persistente e inmutable de coordenadas geográficas en PostgreSQL.  
- **Criterios de aceptación:**
  1. Las coordenadas se persisten en formato EPSG:4326 (WGS 84).
  2. La edición de campos comerciales (nombre, teléfono, precios) no altera ni corrompe las coordenadas almacenadas (RNF-05).

### RF-13: Bloqueo de publicación incompleta o despublicación preventiva
- **Actor:** Sistema / Guía.  
- **Prioridad:** Alta.  
- **Descripción:** Impedir que una ficha sin georreferenciación o datos mínimos obligatorios se publique (DEC-02).  
- **Criterios de aceptación:**
  1. La API rechaza cualquier intento de cambiar a estado «Publicada» si faltan coordenadas validadas o campos esenciales.
  2. Si un negocio cesa temporalmente, el guía lo conmuta a **«Inactivo»** (DEC-33); la ficha desaparece de inmediato de la vista pública pero conserva sus datos e historial.

---

## 4. Requisitos no funcionales (RNF-01 a RNF-08)

| ID | Atributo | Especificación cuantitativa y criterio de aceptación | Validación |
|---|---|---|---|
| **RNF-01** | **Usabilidad táctil** | - **Meta Pamela (DEC-34):** Al menos **4 de cada 5 usuarios (80%)** deben ser capaces de explorar el mapa, encontrar una pyme y abrir su ficha en **≤ 180 segundos** sin requerir asistencia externa.<br>- **Hitboxes:** Acciones primarias ≥ 64 × 64 px a 80 px de altura; secundarias ≥ 48 × 48 px.<br>- **Inactividad (DEC-36):** Timeout de 120 s con aviso de 20 s antes de reiniciar la sesión. | Pruebas de usabilidad física en podio ADV4331 ([SCRUM-38](https://angostura.atlassian.net/browse/SCRUM-38)). |
| **RNF-02** | **Rendimiento** | - **Arranque (DEC-35):** Primera vista útil del kiosco lista para interactuar en **≤ 5 segundos**.<br>- **Interacción (DEC-35):** Apertura de ficha descriptiva al pulsar pin/tarjeta en **≤ 2 segundos**.<br>- Carga de teselas de mapa en red Wi-Fi institucional en ≤ 1,5 s por cuadrante. | Medición integrada en entorno de ensayo ([SCRUM-37](https://angostura.atlassian.net/browse/SCRUM-37)). |
| **RNF-03** | **Disponibilidad y contingencia** | - Sistema disponible en horario continuo del centro (Martes a Domingo 09:00–17:00).<br>- Ante microcortes de red, la aplicación retiene en memoria las pymes activas y muestra aviso de conexión inestable sin colapsar (ADR-04).<br>- Recuperación automática (*Auto Power On*) tras interrupción eléctrica. | Prueba de resiliencia de red y reinicio forzado ([SCRUM-39](https://angostura.atlassian.net/browse/SCRUM-39)). |
| **RNF-04** | **Seguridad** | - Panel administrativo protegido por autenticación basada en credenciales seguras (Django auth / sesiones HTTP-Only).<br>- Frontend público en modo kiosco sin acceso al SO, sin herramientas de desarrollador y con restricción estricta de navegación a URLs externas. | Pruebas de penetración básica y modo kiosco ([SCRUM-31](https://angostura.atlassian.net/browse/SCRUM-31)). |
| **RNF-05** | **Integridad geográfica** | Coordenadas inmutables ante actualizaciones de datos no geográficos. Tolerancia de desplazamiento involuntario = **0,000000°**. | Prueba de regresión de actualización de pymes ([SCRUM-37](https://angostura.atlassian.net/browse/SCRUM-37)). |
| **RNF-06** | **Consistencia pública** | El 100% de los elementos visibles en el mapa y catálogo coinciden con registros en estado `PUBLICADA` en PostgreSQL. Cero fugas de solicitudes pendientes o rechazadas. | Consulta cruzada API pública vs. base de datos. |
| **RNF-07** | **Precisión geográfica** | Precisión de coordenadas persistidas en 6 decimales (~0,11 metros de resolución teórica en terreno), suficiente para georreferenciación de accesos rurales. | Verificación de tipos de datos `DECIMAL(9,6)`. |
| **RNF-08** | **Trazabilidad y auditoría** | Todo cambio de estado de una ficha o edición directa registra: identificador de registro, usuario que dictamina (Guía), marca temporal y motivo/versión anterior. | Tabla de auditoría en PostgreSQL. |

---

## 5. Dictamen de cierre de la tarea

Habiendo articulado formalmente los 13 requisitos funcionales y 8 requisitos no funcionales, formalizado las metas cuantitativas de usabilidad y rendimiento aprobadas por Pamela (DEC-34 a 36), delimitado el asistente de orientación con núcleo determinista e IA complementaria, y cerrado las reglas de negocio RN-01 a RN-08:

**La tarea SCRUM-14 (EDT 1.2.1) queda DECLARADA CERRADA Y APROBADA AL 100%.** Sirve de fundamento directo para la matriz de trazabilidad y casos de prueba (CP-01 a CP-34) en [docs/trazabilidad-jira.md](file:///c:/Users/pamel/proyectos/angostura-totem/docs/trazabilidad-jira.md) y los diagramas BPMN en [SCRUM-15](https://angostura.atlassian.net/browse/SCRUM-15).

