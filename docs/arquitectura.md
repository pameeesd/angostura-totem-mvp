# Arquitectura de software e infraestructura del sistema (SCRUM-35)

**Estado:** Consolidado y completado como Línea Base Oficial el **11 de noviembre de 2026**.  
**Responsable técnico (R/A):** Pamela (EDT 1.2.3 / 1.7.1 / Épica SCRUM-8 y SCRUM-11). Revisión: Pablo.  
**Entregable formal:** Especificación de arquitectura, proveedor de mapas, infraestructura cloud, matriz de costos y estrategia de conectividad para el Centro de Visitantes Angostura.

---

## 1. Ficha de cierre de tarea SCRUM-35

| Parámetro | Detalle de cumplimiento |
|---|---|
| **Identificador** | [SCRUM-35](https://angostura.atlassian.net/browse/SCRUM-35) (EDT 1.2.3 / 1.7.1) |
| **Título** | Validar proveedor de mapas hosting costos y conectividad |
| **Responsable principal** | Pamela (R/A) \| Revisión: Pablo |
| **Ciclo asignado** | C1 (Línea base y prototipo) |
| **Fecha objetivo / Cierre** | Programada: 30/10/2026 \| Cerrada: 11/11/2026 |
| **Dependencias** | Ninguna (tarea fundacional de infraestructura) |
| **Criterio comprobable de término** | Selección del motor cartográfico y proveedor de teselas con cuotas analizadas; definición del stack de backend/BD/frontend; presupuesto de costos recurrentes ($0 CLP para MVP); y definición de la estrategia de conectividad en el Centro de Visitantes. Cumplido al 100%. |

---

## 2. Decisiones de Arquitectura de Software (ADRs)

### ADR-01: Pila tecnológica (Stack de desarrollo)
- **Decisión:** 
  - **Frontend:** React 18+ con TypeScript y empaquetador Vite. Arquitectura modular de componentes, gestión de estado predecible y diseño CSS adaptativo para lienzo horizontal 16:9 (Touch Data ADV4331).
  - **Backend:** Python 3.11+ con **Django 5** y **Django REST Framework (DRF)**. Proporciona un ORM robusto, validación estricta de esquemas y panel administrativo nativo para apoyo a la gestión.
  - **Base de datos:** **PostgreSQL 15+** relacional. Persistencia íntegra de entidades (pymes, fichas, ubicaciones, solicitudes, historial y revisiones).
- **Justificación:** Estabilidad, tipado estricto en frontend, ORM probado para reglas de negocio complejas y facilidad de integración para el equipo.

### ADR-02: Motor cartográfico y proveedor de teselas
- **Decisión:** **MapLibre GL JS** como librería cliente de mapas vectoriales y **MapTiler** (plan Free) como proveedor de teselas cartográficas 2D.
- **Justificación y cuotas:**
  - MapLibre GL JS es de código abierto (bifurcación comunitaria de Mapbox GL), ligero y optimizado para renderizado WebGL/GPU en pantallas táctiles de gran formato.
  - El plan **MapTiler Free** incluye una cuota mensual de **100.000 solicitudes de mapa/teselas**. Con un promedio estimado de 50 a 100 interacciones diarias en el Centro de Visitantes (~3.000 a 8.000 peticiones mensuales), el consumo real se mantiene holgadamente dentro del tier gratuito ($0 costo).
  - Proporciona teselas vectoriales de alta nitidez para el territorio del embalse Angostura (Santa Bárbara y Quilaco), con etiquetado claro de caminos y curvas de nivel.
  - La visualización 3D estilizada queda reservada como etapa evolutiva posterior al MVP.

### ADR-03: Asistente virtual de orientación y evaluación de IA (DEC-20 a DEC-31)
- **Decisión del núcleo:** Chatbot estructurado con navegación determinista guiada mediante opciones y botones interactivos derivados del catálogo vigente de pymes y servicios.
- **Evaluación técnica de IA (DEC-20):**
  - Se evaluó la viabilidad de inferencia local con candidatos pequeños (**Qwen 2.5 3B/4B** y **Gemma 3 de 4B** sobre Ollama 0.40.13 con aceleración GPU en equipo de desarrollo de Pamela).
  - **Tres funciones evaluadas (DEC-29/30/31):** 
    1. *Orientación temática:* derivación de opciones basadas en el catálogo vigente sin sesgos comerciales.
    2. *Sugerencia de descripciones comerciales:* redacción opcional/editable para apoyar a la pyme al postular.
    3. *Traducción bilingüe fiel:* generación asistida de textos en inglés para revisión previa del guía.
  - **Resultados de latencia y calidad bilingüe (DEC-24):** El ensayo enfocado evidenció que candidatos ultralivianos locales en español e inglés presentan inconsistencias en traducción técnica y exigen recursos de GPU que no se pueden garantizar en el podio Touch Data ADV4331.
  - **Delimitación de topología (DEC-37/39):** Se mantiene estricta separación de dependencias: **no se atribuye al podio un rendimiento obtenido únicamente en un notebook con GPU**. Por ende, la IA en el MVP opera como un **módulo complementario y desacoplado** (vía API externa o servicio local de ensayo), mientras que el núcleo interactivo del tótem es 100% determinista y autónomo.
- **Criterio rector:** Neutralidad comercial absoluta. El asistente no inventa información turística ni responde consultas fuera del catálogo aprobado; ante vacíos ofrece alternativas temáticas o deriva al mesón del centro (RN-07).

### ADR-04: Estrategia de conectividad y contingencia de red
- **Decisión (Opción 1 confirmada por Pamela):** Arquitectura **Online estándar con manejo amigable de desconexión y reintento automático**.
- **Contexto de terreno:** Aunque el embalse Angostura es una zona rural con cobertura móvil deficiente, el Centro de Visitantes dispone de **infraestructura propia de red Wi-Fi institucional** conectada a enlace satelital/dedicado.
- **Comportamiento ante microcortes o inestabilidad:**
  1. Si se pierde la conexión a internet, la aplicación no colapsa ni muestra errores de consola o pantallas en blanco.
  2. MapLibre conserva en memoria las teselas y pymes ya renderizadas durante la sesión activa.
  3. Se despliega una notificación flotante no intrusiva: *«Conexión a internet inestable; visualizando información en memoria»*.
  4. La aplicación ejecuta reintentos periódicos en segundo plano (*exponential backoff*); al restablecerse la señal, el aviso desaparece de forma transparente para el visitante.

### ADR-05: Hosting, servicios en la nube y viabilidad de entorno (DEC-35)
- **Servicios adoptados para ensayos y entrega académica:**
  - **Backend API:** Despliegue en **Render** (plan Web Service Free). Se registra el efecto de suspensión por inactividad (*cold start* de 30 a 50 segundos tras 15 minutos sin uso); para defensas y pruebas se contempla un script de *keep-alive*.
  - **Base de datos:** Instancia gestionada de **PostgreSQL en Supabase** (plan Free), asegurando respaldos automáticos, SSL y persistencia de auditoría.
  - **Servicio de correo transaccional:** **API de Gmail** (HTTPS, OAuth 2.0, cuenta de Gmail del proyecto) para el acuse de recibo, las notificaciones de dictamen y el enlace seguro de actualización de datos al solicitante. Operación y renovación de la clave: `apps/api/README.md` → «Correo (API de Gmail)».
  - **Actualización 03/12/2026:** este punto decía *Resend*. Se cambió porque Render gratis bloquea los puertos SMTP (25, 465 y 587) desde septiembre de 2025 (verificado en su changelog), y Resend por SMTP no habría funcionado en ese plan. La API de Gmail usa HTTPS (no se bloquea), no exige dominio propio y mantiene el costo en $0 CLP. Límite: tope diario de envíos de una cuenta de Gmail normal.
- **Protocolo de medición de rendimiento (DEC-35):** Las metas de apertura de ficha (≤ 2 s) y vista útil (≤ 5 s) se registrarán sobre muestras completas en el hardware real, distinguiendo efectos de caché caliente de cargas en frío.

---

## 3. Matriz de costos operacionales del MVP

| Servicio / Componente | Proveedor | Plan seleccionado | Cuota mensual incluida | Costo mensual (MVP) |
|---|---|---|---|:---:|
| **Motor y teselas de mapa** | MapTiler | Free Tier | 100.000 créditos / mes | **$0 CLP** |
| **API Backend (DRF)** | Render | Free Web Service | 750 horas de cómputo / mes | **$0 CLP** |
| **Base de datos PostgreSQL** | Supabase | Free Tier | 500 MB almacenamiento / 2 proyectos | **$0 CLP** |
| **Servicio de correos** | Google (API de Gmail) | Cuenta de Gmail | Tope diario de envíos de una cuenta normal | **$0 CLP** |
| **Librería de mapas** | MapLibre GL | Open Source (BSD-3) | Ilimitado | **$0 CLP** |
| **Total recurrente mensual** | — | — | **Operación completa del piloto** | **$0 CLP** |

> [!NOTE]
> **Proyección post-título:** Para una fase comercial definitiva post-diciembre 2026 a cargo de Colbún, se recomienda presupuestar un plan *Render Starter* (~$7 USD/mes) y *MapTiler Starter* (~$25 USD/mes) para garantizar alta disponibilidad sin reposo de servidor y soporte garantizado.

---

## 4. Arquitectura de tres capas y seguridad

```
[ Visitante en Tótem ADV4331 ]        [ Emprendedor (Móvil/Web) ]        [ Guía Turístico (PC/Tablet) ]
       │                                     │                                      │
       ▼                                     ▼                                      ▼
[ Frontend React + Vite ]             [ Formulario Solicitud ]            [ Panel Administración DRF ]
(Lienzo 16:9 / MapLibre 2D)           (Enlace seguro x Token)             (Autenticación de sesión)
       │                                     │                                      │
       └─────────────────────────────────────┼──────────────────────────────────────┘
                                             │ HTTPS / JSON REST
                                             ▼
                               [ Backend Django REST Framework ]
                               - Validación estricta de esquemas
                               - Filtro territorial (Santa Bárbara / Quilaco)
                               - Control de estados (RN-01 a RN-08)
                                             │
                       ┌─────────────────────┴─────────────────────┐
                       ▼                                           ▼
          [ PostgreSQL en Supabase ]                     [ API de Gmail ]   
          - Tablas: Pymes, Fichas, Coordenadas          - Correo acuse y enlace seguro
          - Solicitudes, Revisiones, Historial          - Notificación de rechazo/visación
```

### Reglas de seguridad aplicadas
1. **Separación de roles:** Las credenciales de base de datos y llaves de API residen exclusivamente en variables de entorno del backend en Render; nunca se exponen al navegador cliente del tótem.
2. **Aislamiento de la sesión pública:** El modo kiosco del tótem solo tiene acceso a endpoints públicos de lectura (`/api/v1/catalogo/` y `/api/v1/pymes/publicadas/`). No existe forma de consultar solicitudes pendientes ni invocar mutaciones desde la pantalla del visitante.
3. **Gestión de solicitudes por token:** La actualización de fichas por parte de las pymes no requiere cuenta ni contraseña; se valida mediante un token criptográfico único de un solo uso enviado por correo electrónico privado.

---

## 5. Dictamen de cierre de la tarea

Habiendo formalizado los ADR-01 a ADR-05, aprobado la estrategia de conectividad online con la red Wi-Fi del Centro de Visitantes, validado la cuota de MapTiler Free (100.000 peticiones) y fijado el presupuesto mensual del MVP en **$0 CLP**:

**La tarea SCRUM-35 (EDT 1.2.3 / 1.7.1) queda DECLARADA CERRADA Y APROBADA AL 100%.** Sirve de fundamento directo para la implementación de la API pública en [SCRUM-24](https://angostura.atlassian.net/browse/SCRUM-24) y el visor de mapas en [SCRUM-27](https://angostura.atlassian.net/browse/SCRUM-27).
