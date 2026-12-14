# Resultados · Prueba preliminar en pantalla de 43" (SCRUM-20)

**Fecha:** 19/11/2026 · **Responsable:** Pamela · **Hoja usada:** [prueba-preliminar-pantalla-43.md](prueba-preliminar-pantalla-43.md)
**Fuente de los datos:** hoja impresa completada a mano, transcrita por Pamela. Las fotos de la hoja quedan en poder de Pamela; este documento no contiene nombres de participantes.

> **Alcance y limitaciones (se registran, no se ocultan):**
> - Interacción con **mouse** sobre una pantalla de 43" **no táctil**: no valida la precisión con el dedo.
> - Luz y red de una casa, no las del Centro de Visitantes.
> - **5 participantes cercanos**, no visitantes reales; **P4 y P5 ya conocían el prototipo**.
>
> Por eso este resultado es **preliminar**. La validación formal queda en **SCRUM-38** (ver §7).

---

## 1. Equipo y condiciones

| Dato | Valor |
|---|---|
| Resolución / escala | 1920 × 1080 · DPR 1 · escala 100 % |
| Proporciones | Correctas: el lienzo ocupa toda la pantalla sin deformarse ni cortarse |
| Altura del centro de la pantalla | 150 cm |
| Distancia de uso | De pie, 50–80 cm |
| Conexión | Notebook por HDMI, «Solo segunda pantalla» |

> Nota para SCRUM-38: el centro de la pantalla estaba a **150 cm** del suelo. Hay que confirmar la altura real del podio ADV4331 y que los controles principales queden al alcance (guía §3).

## 2. Mediciones técnicas (DEC-35, DEC-36)

Medido con `?diag=1`, servidor local e internet de la casa (el mapa se descarga de MapTiler).

| Medición | Resultado | Meta | Estado |
|---|---|---|---|
| Reposo listo | 335 ms | — | — |
| Mapa con pines (3 recargas en frío) | 866 · 896 · 742 ms → **peor 896 ms** | ≤ 5000 ms | ✅ Cumple |
| Apertura de ficha (5 fichas) | 548 · 33 · 67 · 49 · 45 ms → **peor 548 ms** | ≤ 2000 ms | ✅ Cumple |
| Inactividad: aviso a los 120 s y vuelta al reposo 20 s después | Sí | DEC-36 | ✅ Cumple |
| Estados (`error`, `vacio`, `offline`) se leen bien | Sí | — | ✅ Cumple |

La primera ficha tarda más (548 ms) que las siguientes (33–67 ms), que ya tienen sus recursos en memoria. Los tiempos de la red del centro quedan para SCRUM-38.

## 3. Participantes

| Código | Edad | Familiaridad con tecnología | ¿Conocía el prototipo? |
|---|---|---|---|
| P1 | 43 | Media | No |
| P2 | 50–60 | Media | No |
| P3 | 16 | Baja | No |
| P4 | 22 | Alta | **Sí** |
| P5 | 21 | Alta | **Sí** |

## 4. Resultados por tarea

Éxito: **S** = sin ayuda · **A** = con ayuda. Tiempos en segundos.

| Código | T1 | T2 | T3 | T4 | T5 |
|---|---|---|---|---|---|
| P1 | 25 · S | 90 · A | 24 · S | 41 · S | 45 · A |
| P2 | 17 · S | 120 · A | 20 · S | 110 · S | 46 · S |
| P3 | 54 · A | 41 · A | 28 · S | 120 · A | 120 · S |
| P4 | 10 · S | 24 · A | 12 · S | 23 · S | 47 · S |
| P5 | 10 · S | 17 · A | 14 · S | 12 · S | 20 · S |
| **Sin ayuda** | **4 / 5** | **0 / 5** | **5 / 5** | **4 / 5** | **4 / 5** |
| **Mediana (s)** | 17 | 41 | 20 | 41 | 46 |

| Tarea | Instrucción |
|---|---|
| T1 *(DEC-34)* | Encontrar un lugar para comer en Quilaco y abrir su información |
| T2 | Buscar la pyme de kayak escribiendo en el buscador y abrir su información |
| T3 | Pedirle a Quibar una sugerencia de alojamiento y verla en el mapa |
| T4 | Cambiar el idioma a inglés y decir cuánto cuestan las Termas del Bosque |
| T5 | Acercar el mapa a la parte sur de Quilaco y volver a ver el mapa completo |

**Total sin ayuda: 17 de 25 intentos (68 %).** La tarea más difícil fue **T2 (buscador)**: ningún participante la completó sin ayuda.

## 5. Criterio DEC-34 (preliminar)

> Al menos **4 de 5** personas completan **T1** en **≤ 180 s** sin ayuda.

- **Resultado: 4 / 5** (P1, P2, P4 y P5; todos entre 10 y 25 s). P3 necesitó ayuda (54 s).
- **Veredicto: cumple el umbral numérico, con reservas:**
  1. Está **justo en el límite** (4 de 5).
  2. **P4 y P5 conocían el prototipo**. Entre quienes lo veían por primera vez, **2 de 3** completaron T1 sin ayuda.
  3. Muestra pequeña, con mouse y no con visitantes reales.
- **No se da por validado el criterio.** Se repetirá con visitantes reales en SCRUM-38.

## 6. Satisfacción

| Código | Facilidad de uso (1–5) | Legibilidad (1–5) | Lo más fácil | Lo más difícil |
|---|---|---|---|---|
| P1 | 5 («con instrucciones de guía es muy sencillo») | 5 | Buscar por categorías | Darse cuenta de que se puede bajar (scroll) |
| P2 | 5 | 5 | Pedir sugerencias a Quibar | Cambiar a inglés |
| P3 | 4 | 5 | Pedir sugerencias a Quibar | Cambiar a inglés |
| P4 | 5 | 5 | Explorar el mapa | Darse cuenta de que se puede bajar (scroll) |
| P5 | 5 | 5 | Cambiar idioma | Scroll |
| **Promedio** | **4,8** | **5,0** | | |

**Lo más difícil:** bajar con scroll (3 de 5) y cambiar a inglés (2 de 5).

## 7. Checklist de la guía (§11)

| # | Criterio | Resultado en casa | Queda para SCRUM-38 |
|---|---|---|---|
| 1 | Lectura de textos de 20 px y etiquetas de 17–18 px a 50–80 cm | ✅ Cumple (legibilidad 5/5 en los 5 participantes) | Confirmar con la luz del centro |
| 2 | Teclas de 92 × 80 px | ✅ Tamaño visual adecuado | Precisión con el dedo |
| 3 | Filtros, botones y filas aciertan al primer intento | ✅ Cumple (ver hallazgos H1–H4 sobre descubrimiento) | Precisión con el dedo |
| 4 | Reflejos y brillo | ✅ Sin problemas en casa | Luz real del centro |
| 5 | Escala correcta en la resolución configurada | ✅ Cumple | Equipo del podio |
| 6 | Tiempos DEC-35 | Peor mapa: 896 ms · peor ficha: 548 ms | Red del centro |
| 7 | Usabilidad DEC-34 (preliminar) | 4 / 5, con reservas (§5) | Visitantes reales |
| 8 | Ubicación real del tótem | — | Coordenadas del podio |

---

## 8. Hallazgos y su estado

| ID | Hallazgo | Evidencia | Estado |
|---|---|---|---|
| **H1** | El **buscador no se descubre**: está debajo del mapa y hay que hacer scroll | T2: 0/5 sin ayuda; «lo más difícil» = scroll (3/5); P3 buscó el buscador en T1; a P1 y P2 hubo que indicarles que bajaran | 🟡 **Propuesta** pendiente de aprobación |
| **H2** | El **selector de idioma no se reconoce** como tal («ES \| EN») | T4: P2 110 s, P3 120 s y preguntó si la píldora cambiaba el idioma; «lo más difícil» = cambiar a inglés (2/5) | 🟡 **Propuesta** pendiente de aprobación |
| **H3** | **Quilaco y Santa Bárbara no se distinguen** sin conocer el mapa (se quitó la línea divisoria) | Observación de Pamela durante la prueba | 🟡 **Propuesta** pendiente de aprobación |
| **H4** | El ícono **◎ no se entiende** como «volver al mapa completo» | T5: P1 usó «−» en vez de ◎ | 🟡 **Propuesta** pendiente de aprobación |
| **H5** | Al abrir el chat, se mostraba **el final** de la conversación (el saludo quedaba arriba, fuera de vista) | Observación en T3 | ✅ **Corregido**: se muestra desde el inicio del último mensaje de Quibar |
| **H6** | **Arrastrar el mapa fuera de la silueta** (pero dentro del marco) no hacía nada | P2 | ✅ **Corregido**: el contenedor del mapa cubre todo el marco. Verificado con mouse: sin el arreglo no se mueve; con el arreglo sí |
| **H7** | **Tocar un resultado con el teclado abierto** no abría la ficha, solo cerraba el teclado | P4 (venía de T1 con el filtro «Restaurantes» activo y abrió una pyme de otra categoría) | ✅ **Corregido**. Causa demostrada: el filtro del mapa seguía activo (de T1) y, al abrir una pyme de otra categoría desde la lista, la ficha se abría y se cerraba de inmediato; ahora el filtro se limpia. Verificado con mouse (antes: ficha cerrada; ahora: abierta). Además, por precaución, el teclado ahora se cierra al terminar el toque y no al empezarlo; **no se logró demostrar que eso fuera una causa** (con el comportamiento antiguo y sin filtro, la ficha sí se abría) |
| **H8** | El **mapa 3D se rompe al moverlo** (corte en diagonal) | Dos capturas de Pamela | ✅ **Corregido**: la silueta se recorta contra el suelo visible antes de proyectarla (los vértices detrás de la cámara se proyectaban al revés) y la inclinación máxima baja de 70° a 60°. Prueba numérica: 88 de 88 lugares dentro del recorte (antes 57 de 88) |
| **H9** | Idea: **zoom con los dedos** dentro del marco, además de los botones | Observación de Pamela | 🟠 **Habilitado, sin verificar con tacto**: el arreglo de H6 hace que los gestos funcionen en todo el marco. Confirmar en SCRUM-38 |
| **H10** | Idea: **«¿Cómo llegar?»** en la ficha, con una línea desde el centro (ubicación actual) hasta el lugar | Observación de Pamela | ⚪ **Fuera de SCRUM-20**: requiere decidir el alcance (línea recta con distancia vs. ruta real) y su funcionamiento sin conexión. Candidato para SCRUM-27 |

---

## 9. Traspaso a SCRUM-38 (validación en el centro)

- Precisión táctil con el dedo (teclas, filtros, botones, filas, arrastre y pellizco en el mapa).
- Reflejos y brillo con la luz real del centro.
- Tiempos DEC-35 en la red del centro.
- Repetir el criterio DEC-34 con **visitantes reales** (la muestra preliminar incluye 2 participantes que conocían el prototipo).
- Altura real del podio y alcance de los controles.
- Ubicación real del tótem («Usted está aquí»).
- Verificar el pellizco en el mapa (H9) y, si se aprueban, las mejoras H1–H4.
