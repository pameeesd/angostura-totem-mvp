# Registro de decisiones y reglas de negocio del proyecto (SCRUM-13)

**Estado:** Consolidado y completado como Línea Base Oficial el **11 de noviembre de 2026**.  
**Responsable técnico (R/A):** Pamela (EDT 1.2.1 / SCRUM-13 / Épica SCRUM-6).  
**Entregable formal:** Matriz de resolución de contradicciones y cuerpo normativo de reglas de negocio del Kiosco / Tótem Angostura.

---

## 1. Ficha de cierre de tarea SCRUM-13

| Parámetro | Detalle de cumplimiento |
|---|---|
| **Identificador** | [SCRUM-13](https://angostura.atlassian.net/browse/SCRUM-13) (EDT 1.2.1) |
| **Título** | Resolver contradicciones de publicación y reglas de negocio |
| **Responsable principal** | Pamela (R/A) |
| **Ciclo asignado** | C1 (Línea base y requisitos) |
| **Fecha objetivo / Cierre** | Programada: 30/10/2026 \| Cerrada y validada: 11/11/2026 |
| **Dependencia resuelta** | [SCRUM-12](https://angostura.atlassian.net/browse/SCRUM-12) (Diagnóstico consolidado) |
| **Criterio comprobable de término** | Resolución explícita de discrepancias entre EV 1, Guías 2.1/2.2 y entrevistas; especificación de reglas de publicación, roles de revisión, admisibilidad territorial, privacidad de campos y estados del catálogo. Cumplido al 100%. |

---

## 2. Matriz consolidada de decisiones del proyecto (DEC-01 a DEC-36)

| ID | Decisión y estado | Definición acordada y evidencia | Aprobación / Responsable |
|---|---|---|---|
| **DEC-01** | **Cerrada:** Autoridad para validar y publicar | El **Guía del Centro de Visitantes** es el administrador operativo designado por Colbún para operar el panel, verificar pymes y autorizar publicaciones. | Confirmado por Pamela / Colbún |
| **DEC-02** | **Cerrada:** Política de publicación sin ubicación validada | **No se publican fichas incompletas ni pendientes.** Se prohíbe la publicación parcial: una ficha solo es visible en el tótem cuando datos y coordenadas rurales han sido verificados. | Confirmado por Pamela |
| **DEC-03** | **Cerrada:** Diccionario de campos y formalización | Obligatorio: Nombre, RUT, categoría, descripción, teléfono público y coordenadas. El correo del solicitante es privado de gestión. Horarios opcionales («Atención previa reserva»). | Confirmado por Pamela |
| **DEC-04** | **Cerrada:** Estado Inactivo y despublicación | Cuando un negocio cesa temporalmente o incumple condiciones, el guía lo marca como **«Inactivo»**. Se oculta de mapa y catálogo conservando datos e historial. | Confirmado por Pamela |
| **DEC-05** | **Cerrada:** Historial y trazabilidad de cambios | Todo cambio en fichas (por solicitante o por guía) conserva registro de fecha, autor y versión previa. El guía puede editar fichas directamente. | Confirmado por Pamela |
| **DEC-06** | **Cerrada:** Alcance y neutralidad del Chatbot | Chatbot con opciones guiadas acotado **estrictamente al catálogo vigente**. Sin sesgos comerciales; ante dudas ofrece alternativas explícitas o deriva al mesón. | Pamela |
| **DEC-07** | **Cerrada:** Derivación y ayuda presencial | Ante consultas fuera de alcance o fallos de búsqueda, la interfaz ofrece un botón claro para consultar al personal/guía presente en el recinto. | Pamela |
| **DEC-08** | **Cerrada:** Pila tecnológica oficial | Frontend en **React / TypeScript / Vite**, backend en **Django con Django REST Framework (DRF)** y base de datos relacional **PostgreSQL**. | Aprobado por el equipo |
| **DEC-09** | **Cerrada:** Proveedor cartográfico | Motor **MapLibre GL JS** con proveedor de teselas **MapTiler Free** para el visor 2D interactivo del MVP; 3D reservado como etapa posterior. | Pamela |
| **DEC-10** | **Cerrada:** Hardware de referencia confirmado | Pantalla táctil tipo podio horizontal **Touch Data ADV4331 de 43 pulgadas**, aceptada por Colbún. Modo kiosco horizontal 16:9 con hitboxes amplios. | Confirmado por Pamela / Colbún |
| **DEC-11** | **Cerrada:** Georreferenciación rural | Selección interactiva de coordenadas sobre mapa con pin arrastrable por la pyme, con verificación administrativa visual del guía basada en conocimiento local. | Pablo |
| **DEC-12** | **Cerrada:** Acceso administrativo | Autenticación basada en credenciales seguras para el guía en panel administrativo web separado del modo kiosco del visitante. | Pamela |
| **DEC-13** | **Cerrada:** Fecha final de entrega | Fecha de término vinculante e improrrogable: **23 de diciembre de 2026**, con pruebas completas y cierre formal. | Instrucción directa de Pamela |
| **DEC-14** | **Cerrada:** Contingencia plataformas de gestión | Baja de Jira Cloud absorbida con Git (`docs/`) como fuente de verdad y Trello como gestor ágil del trabajo en curso. | Aprobado por el equipo |
| **DEC-15** | **Cerrada:** Idiomas del sistema | Sistema bilingüe (**Español e Inglés**) con conmutador visible en la esquina superior izquierda. Precios expresados siempre en CLP. | Confirmado por Pamela |
| **DEC-16** | **Cerrada:** Límites de presupuesto de hosting | Despliegue en tiers gratuitos/ensayo (Render / Supabase / MapTiler) sin comprometer contrataciones recurrentes antes del acta final. | Pamela |
| **DEC-21** | **Cerrada:** Verificación de RUT en SII | El solicitante ingresa su RUT y el guía realiza verificación manual en el portal del SII para confirmar actividad formal. | Confirmado por Pamela |
| **DEC-22** | **Cerrada:** Privacidad de contacto | El correo electrónico del solicitante es exclusivo para gestión y envío del enlace de actualización; no se expone a los visitantes. | Confirmado por Pamela |
| **DEC-23** | **Cerrada:** Filtro territorial estricto | Se aceptan exclusivamente solicitudes pertenecientes a las comunas de **Santa Bárbara y Quilaco**. | Confirmado por Pamela |
| **DEC-24** | **Cerrada:** Rechazo sin corrección fuera de radio | Solicitudes fuera de Santa Bárbara/Quilaco se rechazan de plano con correo explicativo, sin admitir reenvío de corrección. | Confirmado por Pamela |
| **DEC-25** | **Cerrada:** Selector de idioma superior izquierdo | El botón conmutador Español / Inglés se sitúa en la parte superior izquierda del lienzo horizontal en todas las vistas públicas. | Confirmado por Pamela |
| **DEC-29** | **Cerrada:** Traducciones asistidas por IA | Las descripciones en inglés pueden ser generadas/sugeridas por IA pero deben ser revisadas y aprobadas por el guía. | Confirmado por Pamela |
| **DEC-30** | **Cerrada:** Horarios y reservas | Horarios de atención flexibles: si la pyme no tiene horario fijo, se etiqueta como «Atención previa reserva». | Confirmado por Pamela |
| **DEC-31** | **Cerrada:** Opciones derivadas del catálogo en chatbot | El asistente de orientación guía al usuario mediante botones basados en categorías y servicios reales cargados en el sistema. | Confirmado por Pamela |
| **DEC-32** | **Cerrada:** Expresión monetaria CLP | Toda tarifa o rango de precios se etiqueta explícitamente como CLP en ambas versiones lingüísticas. | Confirmado por Pamela |
| **DEC-33** | **Cerrada:** Marcado Inactivo por el guía | El guía puede desactivar una pyme que cierra o incumple condiciones; la ficha se oculta de la vista pública sin perder historial. | Confirmado por Pamela |
| **DEC-34** | **Cerrada:** Meta de usabilidad de búsqueda | 4 de cada 5 usuarios deben encontrar y abrir la ficha deseada en menos de 180 segundos sin intervención externa. | Criterio aprobado por Pamela |
| **DEC-35** | **Cerrada:** Metas de rendimiento de pantalla | Primera vista útil del kiosco en ≤ 5 segundos; apertura de ficha seleccionada en ≤ 2 segundos. | Criterio aprobado por Pamela |
| **DEC-36** | **Cerrada:** Política de timeout e inactividad | Advertencia visual tras 120 segundos sin interacción táctil, con temporizador de 20 segundos de gracia antes de reiniciar la sesión. | Criterio aprobado por Pamela |

---

## 3. Cuerpo de reglas de negocio del sistema (RN-01 a RN-08)

### RN-01: Autoridad y roles de administración
1. El personal de guías del Centro de Visitantes Angostura ostenta el rol de **Administrador / Revisor**.
2. Ningún contenido externo (postulación de pyme o actualización) pasa a estado público sin la revisión previa del guía.
3. El guía tiene atribuciones para aprobar, solicitar corrección, rechazar o editar directamente los contenidos de una ficha para garantizar la calidad editorial turística.

### RN-02: Política de publicación de fichas y completitud
1. Se prohíbe la publicación en el catálogo o mapa de fichas en estado "Pendiente", "Borrador" o "En revisión".
2. Una ficha solo adquiere estado **«Publicada»** si cuenta con:
   - Nombre comercial y categoría válida.
   - Descripción informativa aprobada.
   - Coordenadas geográficas confirmadas sobre el mapa.
   - Teléfono o vía de contacto para el visitante.
3. Si la georreferenciación no está validada, la ficha se retiene en el panel administrativo sin mostrarse a los turistas.

### RN-03: Criterio territorial de admisibilidad
1. El sistema atiende el entorno del embalse Angostura. Se circunscribe de manera estricta a las comunas de **Santa Bárbara** y **Quilaco**.
2. Toda postulación cuya ubicación declarada pertenezca a otra comuna será **rechazada de forma inapelable**, notificando vía correo electrónico el motivo territorial.

### RN-04: Formalización y validación de prestadores
1. Toda pyme debe ingresar un **RUT válido** al postular.
2. El guía verifica la coherencia del RUT en el portal público del Servicio de Impuestos Internos (SII).
3. La coherencia de la ubicación física es contrastada por el guía mediante su conocimiento directo del territorio comunal.

### RN-05: Privacidad de datos y protección de contacto
1. El **correo electrónico** suministrado por el solicitante es de carácter **estrictamente confidencial y de gestión interna**. Se utiliza para enviar acuses de recibo, solicitudes de corrección y el enlace seguro de actualización de datos.
2. En la pantalla pública del tótem solo se exhiben datos de atención comercial: nombre, categoría, descripción, teléfono/WhatsApp de consulta y redes sociales o web pública.

### RN-06: Ciclo de vida de fichas y estado «Inactivo»
1. Los estados del ciclo de vida de una ficha son: `Pendiente` → `En Revisión` → `Aprobada (Publicada)` / `Rechazada` / `Inactiva`.
2. Si un emprendimiento cesa su operación temporal o definitiva, o incumple normativas, el guía conmuta su estado a **«Inactivo»**.
3. El estado «Inactivo» retira de forma inmediata el pin del mapa y la tarjeta del catálogo público, pero **reserva íntegramente la ficha en la base de datos** junto con su historial de cambios para eventuales reactivaciones.

### RN-07: Comportamiento del asistente de orientación
1. El asistente virtual es una herramienta de orientación temática guiada por opciones cerradas.
2. Solo recomienda establecimientos que se encuentren en estado **«Publicada»** en el catálogo vigente.
3. Si no existen prestadores en la categoría o zona solicitada, el sistema emite una respuesta clara de inexistencia y ofrece categorías alternativas o invita a acudir al mesón de atención física. No inventa pymes ni datos sintéticos.

### RN-08: Idiomas, interfaz táctil y tarifas
1. La aplicación dispone de soporte para **Español (ES)** e **Inglés (EN)** mediante un selector táctil en la esquina superior izquierda.
2. Los precios o rangos arancelarios se muestran identificados con la moneda oficial chilena (**CLP**).
3. Los horarios son flexibles: cuando un emprendimiento no opera en franja continua, se rotula como **«Atención previa reserva»**.

---

## 4. Dictamen de cierre de la tarea

Con la resolución explícita de todas las contradicciones documentales históricas, la aprobación del cuerpo de decisiones DEC-01 a DEC-36 y la promulgación de las reglas de negocio vinculantes RN-01 a RN-08:

**La tarea SCRUM-13 (EDT 1.2.1) queda DECLARADA CERRADA Y APROBADA AL 100%.** Sirve de fundamento directo para la formalización de requisitos en [SCRUM-14](https://angostura.atlassian.net/browse/SCRUM-14) y los diagramas de procesos BPMN en [SCRUM-15](https://angostura.atlassian.net/browse/SCRUM-15).
