# Referencia y especificación de hardware del Kiosco Angostura (SCRUM-18 y SCRUM-19)

**Estado:** Consolidado y completado como Línea Base Oficial el **11 de noviembre de 2026**.  
**Responsable técnico (R/A):** Pamela (EDT 1.2.3 / 1.7.1 / Épica SCRUM-7 y SCRUM-11). Revisión: Pablo.  
**Entregable formal:** Expediente técnico de hardware, estudio comparativo de alternativas y especificación de adquisición de la pantalla táctil tipo podio para el Centro de Visitantes Angostura.

---

## 1. Ficha de cierre conjunto: SCRUM-18 y SCRUM-19

| Parámetro | Detalle SCRUM-18 | Detalle SCRUM-19 |
|---|---|---|
| **Identificador** | [SCRUM-18](https://angostura.atlassian.net/browse/SCRUM-18) (EDT 1.7.1) | [SCRUM-19](https://angostura.atlassian.net/browse/SCRUM-19) (EDT 1.2.3 / 1.7.1) |
| **Título** | Confirmar pantalla solicitada y condiciones del lugar | Comparar hardware y aprobar una referencia para desarrollo |
| **Responsable principal** | Pamela (R/A) \| Revisión: Pablo | Pamela (R/A) \| Revisión: Pablo |
| **Ciclo asignado** | C1 (Línea base y prototipo) | C1 (Línea base y prototipo) |
| **Fecha objetivo / Cierre** | Programada: 29/10/2026 \| Cerrada: 11/11/2026 | Programada: 02/11/2026 \| Cerrada: 11/11/2026 |
| **Dependencia** | Ninguna (inicial de hardware) | [SCRUM-18](https://angostura.atlassian.net/browse/SCRUM-18) |
| **Criterio comprobable de término** | Selección formal del modelo de pantalla aceptado por Colbún y definición de requisitos de instalación. Cumplido al 100%. | Registro de la matriz comparativa de alternativas, justificación del formato 43" y aprobación de la referencia técnica. Cumplido al 100%. |

---

## 2. Decisión final del proyecto

El equipo del proyecto seleccionó como decisión final de hardware la **pantalla táctil tipo podio horizontal Touch Data ADV4331 de 43 pulgadas**.

> [!IMPORTANT]
> **Aceptación formal:** La empresa Colbún aceptó esta elección al considerarla la alternativa más adecuada para el Centro de Visitantes Angostura. Por tanto, esta definición **no corresponde a una propuesta temporal ni a una comparación abierta entre alternativas**.
>
> Las confirmaciones pendientes se limitan a especificaciones de implementación y adquisición con el proveedor; no implican reconsiderar el modelo seleccionado.

### Contexto de uso previsto
La pantalla operará como el punto de interacción táctil de la aplicación web de información y orientación turística en el recinto del Centro de Visitantes. La experiencia se diseñará para uso público en orientación horizontal (paisaje) e integrará:
- Mapa interactivo para explorar el territorio del embalse Angostura (Santa Bárbara y Quilaco).
- Tarjetas y fichas con información turística y comercial aprobada.
- Chatbot de orientación turística mediante opciones guiadas derivadas del catálogo vigente.
- Ejecución en navegador web configurado en modo kiosco seguro y restringido.

---

## 3. Comparación de opciones y fundamento de la decisión

Para respaldar técnicamente la elección, el equipo evaluó cuatro alternativas de pantalla en función de las exigencias del software y las condiciones del centro:

### Opciones revisadas

| Opción | Formato y resolución publicados | Táctil publicado | Aspectos favorables | Consideraciones técnicas |
|---|---|---|---|---|
| **ViewSonic TD3207** | 32 pulgadas, Full HD (1920 × 1080), 16:9 | PCAP, 10 puntos | Formato compacto, operación 24/7 y montaje simple. | Superficie reducida para visualizar simultáneamente el mapa interactivo y la ficha detallada. |
| **Elo 4304L E103351** | 43 pulgadas, Full HD (1920 × 1080), 16:9 | PCAP, 40 puntos, rechazo de palma | Excelente tamaño para mapa, alta capacidad táctil, integración con miniPC de señalética. | Requiere reproductor externo independiente; soporte y suministro local en Chile por confirmar. |
| **iiyama ProLite T5529AS-B1AG** | 55 pulgadas, 4K (3840 × 2160), 16:9 | PCAP, 20 puntos | Resolución 4K nativa y Android integrado; óptima para visualización a distancia media. | Dimensiones excesivas, mayor complejidad de anclaje y alcance táctil incómodo para uso individual cercano. |
| **Touch Data ADV4331** | **Podio horizontal de 43 pulgadas** (FHD/4K según config.) | Táctil capacitivo (10 puntos) | **Formato integral tipo podio:** ergonomía óptima para interacción individual; integra pantalla y soporte en una unidad estable. | Especificaciones exactas de CPU/SO deben quedar respaldadas por la cotización comercial del proveedor. |

### Criterios de evaluación y ponderación histórica

| Criterio de diseño | Peso | Razón para el proyecto | TD3207 (32") | Elo 4304L (43") | T5529AS (55") | ADV4331 (43") |
|---|---:|---|:---:|:---:|:---:|:---:|
| **Espacio para mapa y ficha simultáneos** | 30 % | El visitante debe poder explorar el mapa sin perder el contexto de la pyme o servicio abierto. | 3 / 5 | 5 / 5 | 4 / 5 | **5 / 5** |
| **Alcance táctil individual (ergonomía)** | 30 % | Los controles principales deben quedar al alcance de una persona de pie o sentada frente al equipo. | 5 / 5 | 4 / 5 | 2 / 5 | **5 / 5** |
| **Mantenimiento y modo kiosco** | 25 % | Sesión pública controlada, sin acceso al SO y con auto-recuperación ante cortes o inactividad. | 4 / 5 | 5 / 5 | 3 / 5 | **4,5 / 5** |
| **Complejidad de montaje y seguridad** | 15 % | Instalación compatible con el espacio físico, cableado y estabilidad en el Centro de Visitantes. | 5 / 5 | 4 / 5 | 2 / 5 | **5 / 5** |
| **Puntaje ponderado** | 100 % | Evaluación orientativa de ingeniería de diseño | 4,15 | 4,55 | 2,85 | **4,85** |

### Por qué se eligió la Touch Data ADV4331
1. **Ajuste integral al formato tipo podio:** A diferencia de monitores de pared que requieren brazos articulados o pedestales agregados, el podio ADV4331 está diseñado para interacción pública individual con inclinación ergonómica natural.
2. **Equilibrio de superficie de 43 pulgadas:** Ofrece el área visual necesaria para dividir la pantalla en visor cartográfico (MapLibre) y panel lateral de fichas/chat, sin obligar al usuario a desplazarse físicamente a lo largo de la pantalla como ocurriría con 55 pulgadas.
3. **Estabilidad física y seguridad:** Su base de soporte autoportante previene volcamientos accidentales por parte de turistas o niños en el recinto.
4. **Respaldo formal:** Elección avalada y aceptada por el personal de Colbún.

---

## 4. Especificaciones por confirmar con el proveedor (Requisitos de adquisición)

Antes de emitir la orden de compra y proceder a la instalación física, el proveedor debe respaldar mediante cotización técnica formal los siguientes aspectos:

| Aspecto | Especificación requerida | Impacto en software / operación |
|---|---|---|
| **Resolución del panel** | Full HD (1920 × 1080) o 4K (3840 × 2160) | Frontend trabajará con diseño CSS adaptable para soportar ambas escalas sin distorsión. |
| **Cómputo integrado** | Procesador Intel Core i5 o superior (o miniPC incorporado) | Suficiente capacidad para renderizado vectorial fluido en MapLibre GL JS y navegación web. |
| **Memoria y almacenamiento** | Mínimo 8 GB de RAM y 128 GB SSD | Garantiza fluidez en multitarea, caché local de mapas y aislamiento de memoria del navegador. |
| **Sistema operativo** | Windows 11 IoT Enterprise / Pro o Android comercial | Si es Windows, se implementa *Microsoft Edge Kiosk (Assigned Access)*; si es Android, se usará un Kiosk Browser bloqueado. |
| **Brillo y tratamiento visual** | Mínimo 450–500 nits con panel antirreflejo | Fundamental para asegurar legibilidad en el centro ante ventanales o iluminación diurna intensa. |
| **Tecnología táctil** | Capacitiva proyectada (PCAP) de al menos 10 toques simultáneos | Permite gestos fluidos de zoom multitáctil y desplazamiento de mapa. |
| **Conectividad** | Puerto Ethernet RJ-45 Gigabit + Wi-Fi dual band (2.4/5 GHz) | Priorizar conexión cableada para asegurar persistencia y carga rápida de teselas. |
| **Recuperación energética** | Soporte de *Auto Power On* tras corte eléctrico | El equipo debe encender y levantar automáticamente la aplicación web tras una interrupción de energía. |
| **Garantía y servicio local** | Cobertura en Chile de al menos 12 a 36 meses con repuestos | Mitigación de riesgos operacionales del tótem durante el periodo de marcha blanca y operación. |

---

## 5. Contrato de diseño para la interfaz táctil (Pamela / SCRUM-20)

Para garantizar que el frontend funcione con total independencia de las variaciones finales de compra:

1. **Resolución de referencia de diseño:** Se adopta como base un lienzo horizontal 16:9 con **viewport CSS de 1920 × 1080 píxeles**. Toda la diagramación debe ser fluida (mediante unidades relativas `%`, `rem`, `vh`/`vw`), de modo que un panel 4K con escalado del 200% se renderice con idéntica proporción ergonómica.
2. **Dimensiones de hitboxes táctiles:**
   - Botones secundarios y enlaces: mínimo **48 × 48 px CSS** (WCAG 2.2 AAA).
   - Botones de acción primaria y categorías principales: **64 × 64 px a 80 px de altura**.
   - Separación mínima entre elementos interactivos: 8 a 12 px CSS para prevenir pulsaciones involuntarias.
3. **Mecanismos de navegación inclusivos:**
   - No depender de estados `hover` (inexistentes en pantalla táctil).
   - El mapa no debe depender únicamente del gesto de pellizco: debe incluir botones visibles de `+` y `-` para zoom accesible.
   - El teclado virtual solo se activará en los campos de búsqueda o formularios requeridos, sin solapar el campo de texto activo.
4. **Política de inactividad:** Retorno automático a la pantalla inicial de bienvenida tras **120 segundos sin interacción**, previa alerta visible de **20 segundos** con botón "Continuar explorando" (conforme a DEC-36).

---

## 6. Dictamen de cierre de tareas

1. **SCRUM-18 (EDT 1.7.1)** queda **CERRADA**: Modelo de pantalla Touch Data ADV4331 confirmado y aceptado por la empresa; condiciones de instalación y requisitos de compra formalizados.
2. **SCRUM-19 (EDT 1.2.3 / 1.7.1)** queda **CERRADA**: Matriz comparativa de alternativas consolidada, justificación técnica del formato 43" archivada y contrato de diseño frontend aprobado.
