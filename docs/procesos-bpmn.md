# Especificación de Procesos de Negocio AS IS y TO BE (SCRUM-15)

**Estado:** Consolidado y completado como Línea Base Oficial el **11 de noviembre de 2026**.  
**Responsable técnico (R/A):** Pamela (EDT 1.2.1 / SCRUM-15 / Épica SCRUM-6). Revisión: Pablo (Datos/API).  
**Entregable formal:** Modelado de procesos de negocio (BPMN 2.0 y Mermaid) que compara la operación actual (*AS IS*) basada en atención manual con el nuevo modelo operativo digital (*TO BE*) del Kiosco Angostura.

---

## 1. Ficha de cierre de tarea SCRUM-15

| Parámetro | Detalle de cumplimiento |
|---|---|
| **Identificador** | [SCRUM-15](https://angostura.atlassian.net/browse/SCRUM-15) (EDT 1.2.1) |
| **Título** | Actualizar procesos AS IS y TO BE en BPMN |
| **Responsable principal** | Pamela (R/A) \| Revisión: Pablo |
| **Ciclo asignado** | C1 (Línea base y prototipo) |
| **Fecha objetivo / Cierre** | Programada: 04/11/2026 \| Cerrada: 11/11/2026 |
| **Dependencia resuelta** | [SCRUM-13](https://angostura.atlassian.net/browse/SCRUM-13) (Reglas de negocio y publicación) |
| **Criterio comprobable de término** | Modelado formal de los flujos operacionales del sistema: diagnóstico del flujo actual (*AS IS* extraído de entrevista real con la guía del centro) y especificación de los 3 procesos futuros (*TO BE*: Kiosco con pantalla de reposo, Solicitud con selector rural y Revisión con verificación SII). Disponibilidad de diagramas en Mermaid, XML estándar `.bpmn` y gráficos vectoriales en `docs/diagrams/`. Cumplido al 100%. |

---

## 2. Diagnóstico del proceso actual (AS IS): Difusión y orientación presencial

Basado en la entrevista realizada al personal de guías del Centro de Visitantes Angostura (horario martes a domingo, 09:00 a 17:00 hrs, con una afluencia diaria promedio de 10 a 50 personas que se incrementa en temporada estival):

### Dificultades críticas identificadas en el levantamiento:
1. **Atención 100% manual y verbal:** Ante la falta de medios interactivos funcionales, *"el guía responde consultas, no existe otra manera"*. Si el guía está ocupado en un recorrido guiado (grupos > 10 personas), los visitantes quedan sin orientación.
2. **Material impreso estático y desactualizado:** La información de los comercios se resume en tarjetas de presentación físicas recolectadas en terreno y pegadas en una vitrina mural. No hay mecanismo para saber cuándo un negocio cierra o cambia de número telefónico.
3. **Web corporativa sin administración local:** El sitio web de Colbún no ofrece vista administrativa para el personal del centro ni contacto directo con el área informática; contiene datos de contacto desactualizados o incompletos.
4. **Georreferenciación nula en zona rural:** Todo el territorio circundante (Santa Bárbara y Quilaco) es rural, entre montañas y ríos, con caminos sin numeración postal. Los turistas se desorientan o llegan a locales que ya no existen.

```mermaid
flowchart TD
    Inicio([Turista llega al Centro de Visitantes]) --> BuscarInfo{¿Cómo busca orientarse?}
    
    BuscarInfo -->|Observa vitrina mural| Vitrina[Revisa tarjetas de visita impresas en mural]
    Vitrina --> InfoDesactualizada[Información desactualizada o negocio cerrado]
    InfoDesactualizada --> Desorientacion[Turista se desorienta en caminos rurales]
    
    BuscarInfo -->|Consulta al personal| GuiaDisponible{¿Guía disponible en mesón?}
    GuiaDisponible -->|No, en guiado de grupo| Espera[Turista espera o se retira sin datos]
    GuiaDisponible -->|Sí| ConsultaVerbal[Guía responde de memoria y entrega folleto]
    ConsultaVerbal --> Desorientacion
    
    subgraph PymeFlujo [Gestión de Pymes en AS IS]
        PymeAbre[Pyme inicia actividades] --> CentroEmprendimiento[Se reúne en Centro de Emprendimiento Quilaco]
        CentroEmprendimiento --> ColbunCorp[Dirigentes avisan a Colbún]
        ColbunCorp --> GuiaMural[Guía recibe tarjeta y la pega en vitrina]
        PymeCierra[Pyme cierra o cambia teléfono] -.->|No se avisa| SinActualizar[Información errónea persiste en vitrina y web]
    end
```

---

## 3. Proceso TO BE - 1: Experiencia de consulta y orientación en el Kiosco Táctil

### Rol: Visitante del Centro de Visitantes
Incorpora formalmente la **Pantalla de Reposo / Bienvenida (*Attract Screen*)** como estado inicial de espera y reseteo por inactividad.

```mermaid
flowchart TD
    Reposo([Estado de Reposo: Pantalla de Bienvenida con fotos del Embalse]) -->|Turista toca la pantalla| IniciarExperiencia[Despliegue de Interfaz Principal 16:9]
    
    IniciarExperiencia --> ConmutarIdioma{¿Desea cambiar idioma?}
    ConmutarIdioma -->|Sí| SelectorIdioma[Toca botón ES/EN superior izquierdo]
    ConmutarIdioma -->|No| ExplorarModo
    SelectorIdioma --> ExplorarModo{¿Cómo desea buscar?}
    
    ExplorarModo -->|Exploración Cartográfica| Mapa2D[Navega mapa interactivo MapLibre 2D]
    Mapa2D --> TocarPin[Toca marcador de pyme o atractivo]
    
    ExplorarModo -->|Categorías temáticas| FiltroCat[Selecciona: Comer, Dormir, Rafting, Artesanía]
    FiltroCat --> ListaFiltrada[Visualiza tarjetas de pymes de Santa Bárbara/Quilaco]
    ListaFiltrada --> TocarPin
    
    ExplorarModo -->|Asistente de Orientación| ChatbotOpciones[Abre Asistente: Opciones guiadas deterministas]
    ChatbotOpciones --> PreguntasFiltro[Responde: ¿Qué actividad busca? -> Tipo de servicio]
    PreguntasFiltro --> RecomendarPyme[Despliega pymes aprobadas del catálogo vigente]
    RecomendarPyme --> TocarPin
    
    TocarPin --> AbrirFicha[Abre Ficha lateral en ≤ 2 s: Contacto, Horarios, Tarifas CLP]
    
    AbrirFicha --> AccionTurista{¿Qué hace el visitante?}
    AccionTurista -->|Cierra ficha| VolverMapa[Retorna a la vista general de exploración]
    VolverMapa --> InactividadDetectada
    
    AccionTurista -->|Termina consulta y se retira| InactividadDetectada[Transcurren 120 s sin interacción táctil]
    
    InactividadDetectada --> ModalAviso[Modal de aviso por 20 s con cuenta regresiva]
    ModalAviso --> Continua{¿Usuario pulsa 'Continuar'?}
    Continua -->|Sí| VolverMapa
    Continua -->|No / Expira tiempo| ReseteoTotal[Limpieza de sesión, cierre de fichas y recentrado de mapa]
    ReseteoTotal --> Reposo
```

---

## 4. Proceso TO BE - 2: Solicitud de alta y actualización de pymes con georreferenciación rural

### Rol: Emprendedor / Pyme local
Permite a los prestadores de Santa Bárbara y Quilaco postular de forma autónoma escaneando un código QR desde el tótem o mediante enlace web.

```mermaid
flowchart TD
    InicioPyme([Pyme escanea QR en Tótem o accede vía Web]) --> Formulario[Despliegue de Formulario de Solicitud]
    
    Formulario --> IngresarDatos[Ingresa: Nombre de fantasía, Razón Social, RUT y Teléfono]
    IngresarDatos --> SeleccionarComuna[Selecciona Comuna de Operación]
    
    SeleccionarComuna --> ValidaTerritorio{¿Comuna es Santa Bárbara o Quilaco?}
    ValidaTerritorio -->|No| AlertaTerritorial[Alerta inmediata: Servicio restringido al radio del embalse]
    AlertaTerritorial --> FinRechazoDirecto([Fin de solicitud])
    
    ValidaTerritorio -->|Sí| SelectorMapa[Abre selector interactivo de mapa rural]
    SelectorMapa --> UbicarPin[Desplaza pin sobre mapa satelital/caminos hasta su predio]
    UbicarPin --> ReferenciaAcceso[Ingresa referencias de acceso rural: Km, camino, puente]
    ReferenciaAcceso --> ConfirmarPin[Pulsa botón: Confirmar ubicación geográfica]
    
    ConfirmarPin --> CorreoPrivado[Ingresa correo electrónico de gestión privada]
    CorreoPrivado --> EnviarSolicitud[Envía solicitud de postulación a la API]
    
    EnviarSolicitud --> ServidorGuarda[API almacena registro en estado PENDIENTE]
    ServidorGuarda --> AcuseRecibo[El sistema envía correo de acuse de recibo a la pyme]
    AcuseRecibo --> FinPendiente([En espera de revisión administrativa])
```

---

## 5. Proceso TO BE - 3: Revisión, visación tributaria en SII y publicación

### Rol: Guía del Centro de Visitantes (Administrador)
Garantiza el control editorial y formal antes de que cualquier contenido se exponga a los visitantes del centro.

```mermaid
flowchart TD
    GuiaLogin([Guía inicia sesión en Panel Administrativo DRF]) --> BandejaPendientes[Visualiza bandeja de Solicitudes Pendientes]
    
    BandejaPendientes --> SeleccionarItem[Selecciona una solicitud para revisión detallada]
    SeleccionarItem --> DatosComerciales[Revisa Nombre, Razón Social y RUT ingresado]
    
    DatosComerciales --> ConsultaSIIManual[Abre portal del SII en pestaña segura y consulta RUT]
    ConsultaSIIManual --> EsFormal{¿RUT válido y con actividad económica?}
    
    EsFormal -->|No / Falso| RechazarSolicitud[Dictamen: RECHAZAR ingresando motivo]
    
    EsFormal -->|Sí| EvaluarGeografia[Inspecciona coordenadas sobre el mapa y referencias]
    EvaluarGeografia --> EsTerritorioValido{¿Pertenece a Santa Bárbara o Quilaco?}
    
    EsTerritorioValido -->|No| RechazoTerritorial[Dictamen: RECHAZAR por fuera de radio sin corrección]
    
    EsTerritorioValido -->|Sí pero impreciso| ObservarSolicitud[Dictamen: OBSERVAR solicitando ajuste de punto]
    ObservarSolicitud --> CorreoObservacion[Sistema envía correo con token para corregir punto]
    CorreoObservacion --> BandejaPendientes
    
    EsTerritorioValido -->|Sí y exacto| DatosCompletos{¿Datos y teléfono verificados?}
    DatosCompletos -->|Falta información| ObservarSolicitud
    DatosCompletos -->|Completos| AprobarFicha[Dictamen: APROBAR publicación]
    
    AprobarFicha --> TransicionPublicada[Sistema conmuta estado a PUBLICADA en PostgreSQL]
    TransicionPublicada --> ExposicionInmediata[Marcador y Ficha visibles de inmediato en el Tótem]
    
    subgraph CicloVidaPosterior [Gestión de Cierre o Cese de Negocio]
        PymeCierraTemporal[Guía detecta o recibe aviso de cese de pyme] --> ConmutarInactiva[Guía cambia estado a INACTIVA en panel]
        ConmutarInactiva --> RetiroInmediato[Se oculta pin del mapa y catálogo público]
        RetiroInmediato --> ConservaHistorial[Datos e historial se preservan intactos en BD]
    end
```

---

## 6. Cuadro comparativo de impacto operacional (AS IS vs. TO BE)

| Dimensión | Situación actual (*AS IS*) | Situación futura (*TO BE*) | Beneficio comprobable |
|---|---|---|---|
| **Punto de contacto** | Mesón de atención verbal y vitrina con tarjetas pegadas. | Podio táctil 43" Touch Data ADV4331 con pantalla de reposo atractiva. | Autonomía de consulta para el turista y descompresión del personal. |
| **Vigencia de la información** | Desactualizada; pymes cerradas continúan exhibidas. | Estado operativo controlado (`PUBLICADA` / `INACTIVA`) con actualización ágil. | Cero turistas derivados a negocios inexistentes o cerrados. |
| **Georreferenciación** | Inexistente o referencial de boca a boca. | Coordenadas exactas en WGS84 sobre mapa interactivo MapLibre 2D. | Certeza de llegada en caminos rurales y sectores sin numeración. |
| **Formalización** | Ningún filtro de ingreso. | Verificación manual obligatoria de RUT en SII por el guía. | Respaldo institucional de Colbún a emprendedores formalizados. |
| **Idioma y accesibilidad** | Solo folletos en español; el guía traduce si domina el idioma. | Selector táctil bilingüe (ES/EN) con tarifas en CLP y diseño táctil accesible. | Atención inclusiva para turistas extranjeros y adultos mayores. |

---

## 7. Dictamen de cierre de la tarea

Habiendo modelado exhaustivamente el proceso actual (*AS IS*) a partir de la entrevista con la guía del centro, y formalizado los tres procesos futuros (*TO BE*) con la incorporación de la pantalla de reposo, el selector de mapa rural y el flujo de revisión administrativa:

**La tarea SCRUM-15 (EDT 1.2.1) queda DECLARADA CERRADA Y APROBADA AL 100%.** Los diagramas fuente XML `.bpmn` y gráficos vectoriales quedan archivados en `docs/diagrams/`.
