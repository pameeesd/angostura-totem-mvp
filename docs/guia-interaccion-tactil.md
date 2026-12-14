# Guía de interacción táctil · Tótem Angostura del Biobío

**Tarea:** SCRUM-20 · Diseñar prototipo visitante horizontal y guía de interacción táctil
**Versión:** 0.2 · 25/11/2026 · Responsable: Pamela
**Estado:** propuesta basada en el prototipo navegable `apps/web/prototype/boceto-inicio.html`. Las medidas están verificadas en navegador y se hizo una **prueba preliminar en una pantalla de 43" con mouse** (19/11/2026, ver [resultados](resultados-prueba-preliminar-pantalla-43.md)); **falta validarla con el dedo y en el centro** (ver §11).

Esta guía concreta y amplía el *Contrato de diseño para la interfaz táctil* de [hardware.md §5](hardware.md). Sirve como referencia para implementar la aplicación del visitante (SCRUM-27 y SCRUM-34) y para revisar cualquier pantalla nueva.

---

## 1. Contexto de uso

| Aspecto | Definición | Fuente |
|---|---|---|
| Pantalla | Touch Data ADV4331, podio horizontal de 43", táctil capacitiva de 10 puntos | DEC-10, hardware.md |
| Lienzo de diseño | 1920 × 1080 px, 16:9 horizontal | hardware.md §5.1 |
| Escala física | En 43" a 1920 × 1080, **1 px ≈ 0,5 mm** (ancho útil ≈ 952 mm) | cálculo |
| Usuario | Una persona de pie frente al podio, a 50–80 cm; visitantes de todas las edades, en español o inglés | DEC-15 |
| Entorno | Centro de Visitantes con luz diurna y posibles reflejos | hardware.md §4 |
| Conexión | Wi-Fi del centro (buena según el equipo); la interfaz debe informar si falla | SCRUM-35 |

**Escalado:** el prototipo dibuja un lienzo fijo de 1920 × 1080 y lo escala completo a la pantalla. En una pantalla 4K (3840 × 2160) se ve con la misma proporción y las imágenes están preparadas al doble de resolución. La implementación final puede usar unidades relativas, siempre que conserve las medidas de esta guía expresadas sobre el lienzo de 1920 × 1080.

---

## 2. Principios

1. **Todo se ve y todo se toca.** No hay `hover`, menús ocultos ni acciones que solo se descubran con gestos.
2. **Un toque = una acción.** La acción principal nunca requiere doble toque, toque largo ni gestos complejos.
3. **Respuesta inmediata.** Cada toque produce un cambio visible en menos de 100 ms: estado presionado, apertura de panel o cambio de filtro.
4. **Siempre hay salida.** Cada panel tiene un botón visible para cerrar o volver, y la inactividad devuelve todo al inicio.
5. **Mismo lenguaje visual.** Vidrio translúcido, bordes redondeados, Asap (títulos y botones) y Montserrat (texto), con la paleta de §7.
6. **Bilingüe sin perder el lugar.** Cambiar entre español e inglés conserva el filtro, la ficha abierta, la búsqueda y la conversación.
7. **Datos honestos.** Las fichas de prueba se marcan como «Ficha de ejemplo»; el chat no inventa sugerencias si no hay lugares publicados.

---

## 3. Zonas de la pantalla principal

```
┌──────────────────────────────────────────────────────────────────────┐
│ Logo · [ES|EN]                                  [¿Eres Pyme? + QR]   │ ← barra fija
│                                                                      │
│ Filtros      ┌────────── Mapa (marco de vidrio) ──────────┐   Sol    │
│ (columna)    │  silueta Quilaco + Santa Bárbara            │          │
│              │  pines · «Usted está aquí»            [3D]  │  Quibar   │
│              │                                       [ + ] │          │
│              │                                       [ − ] │          │
│              │                                       [ ◎ ] │          │
│              └─────────────────────────────────────────────┘ [Quibar 💬]│ ← fijo
└──────────────────────────────────────────────────────────────────────┘
        ↓ scroll: «¡Ven a disfrutar nuestro parque!» → «Detalles Pymes»
```

| Zona | Contenido | Comportamiento |
|---|---|---|
| Barra superior (fija) | Logo, selector ES/EN arriba a la izquierda (DEC-25), píldora «¿Eres Pyme?» con QR arriba a la derecha | Permanece visible al hacer scroll; aparece una franja difuminada para mantener la lectura |
| Columna izquierda | 8 filtros por categoría | Se desplaza con la sección del mapa |
| Centro | Mapa recortado a la silueta de las comunas, dentro de un marco | El mapa nunca se sale del marco al hacer zoom |
| Derecha | Quibar (ilustración) y sol | Decorativos, se desplazan con la sección |
| Panel lateral derecho | Ficha del lugar | Entra deslizando; queda a 24 px del marco del mapa |
| Esquina inferior derecha (fija) | Pop-up «¿Te puedo dar una sugerencia?» | Se reduce a burbuja con la foto de Quibar cuando hay una ficha abierta |
| Inferior central | Teclado en pantalla | Solo aparece al tocar el buscador |

Las acciones frecuentes (filtros, mapa, ficha, chat) quedan entre 180 y 1020 px de alto, dentro del alcance cómodo de una persona de pie frente al podio.

---

## 4. Medidas mínimas de objetivos táctiles

Todas las medidas están sobre el lienzo de 1920 × 1080 (multiplicar por 0,5 para milímetros aproximados).

| Elemento | Medida en el prototipo | Mínimo de la guía |
|---|---|---|
| Botón de acción primaria («Reintentar», «Ver ficha», «Listo», «Seguir explorando») | alto 80–88 px | **80 px de alto** |
| Filtro de categoría | 80 px inactivo · 94 px seleccionado | **80 px de alto** |
| Controles del mapa (3D, +, −, inicio) | 80 × 80 px | **80 × 80 px** |
| Tecla del teclado en pantalla | 92 × 80 px (≈ 45 × 39 mm) | **80 px de alto** |
| Opción del chat | alto ≥ 80 px | **80 px de alto** |
| Fila de la lista de pymes | alto ≥ 98 px (toda la fila es tocable) | **80 px de alto** |
| Cerrar ficha / chat | 72 × 72 px · 64 × 64 px | **64 × 64 px** |
| Pin del mapa | 78 px de ancho | **64 px** |
| Botón secundario o ícono | ≥ 48 × 48 px | **48 × 48 px** (hardware.md §5.2) |
| Separación entre elementos tocables | 10–16 px | **8–12 px** como mínimo |

Ningún objetivo táctil debe quedar tapado por otro elemento fijo. Por ejemplo, el pop-up de Quibar se oculta mientras el teclado está abierto.

---

## 5. Gestos

| Gesto | Uso | Alternativa obligatoria |
|---|---|---|
| **Toque** | Todas las acciones | — |
| **Arrastre en el mapa** | Mover el mapa, empezando en cualquier punto del marco (también fuera de la silueta) | Botón «inicio» (◎) para volver a la vista completa |
| **Pellizco en el mapa** | Zoom | Botones **+** y **−** siempre visibles |
| **Arrastre vertical fuera del mapa** | Desplazar la página (parque y listado) | Accesos directos («Ver listado de pymes» en el estado de error) |
| Doble toque, toque largo, deslizar lateral | **No se usan** | — |
| Rueda del mouse | Solo en desarrollo: desplaza la página (no hace zoom en el mapa) | — |

---

## 6. Componentes y comportamiento

### 6.1 Pantalla de reposo
- El tótem arranca y vuelve a esta pantalla. Fondos fotográficos que se funden cada ~8 s, atenuados con una máscara para destacar a Quibar y el botón.
- Tocar **cualquier parte** entra al mapa; el botón circular «Descubrir Angostura» es la invitación visual.

### 6.2 Filtros por categoría
- Cada filtro combina **ícono + texto**: nunca solo color.
- El seleccionado crece (alto, ícono y negrita) y pasa a fondo blanco; los demás quedan en vidrio oscuro.
- Una categoría sin lugares muestra un mensaje con el botón «Ver todo».

### 6.3 Mapa
- Recortado al contorno unido de Quilaco y Santa Bárbara; no se puede alejar ni arrastrar fuera de las comunas. Todo el marco responde a arrastre y gestos, no solo la silueta.
- Botones visibles: **3D** (inclina hasta 60° y muestra relieve), **+**, **−** e **inicio** (vuelve a la vista completa).
- «Usted está aquí» con pulso amarillo en la ubicación del tótem.
- Tocar un pin abre su ficha; el pin seleccionado se agranda.
- Abrir una ficha desde el listado limpia el filtro del mapa si este ocultaba ese lugar.

### 6.4 Ficha del lugar
- Panel lateral derecho con: categoría, nombre, comuna, descripción, horario («Atención previa reserva» si no hay horario, DEC-30), precio en **CLP** (DEC-32), dirección, teléfono y canales de contacto, y un QR para llevarse la ficha.
- Botón de cierre de 72 px en la esquina superior.

### 6.5 Listado «Detalles Pymes» y buscador
- Agrupado por categoría; **toda la fila** abre la ficha.
- El buscador ignora tildes y busca por nombre, categoría, dirección o comuna. Diferencia «búsqueda sin resultados» de «catálogo vacío».

### 6.6 Teclado en pantalla
- Propio del kiosco: el campo usa `inputmode="none"`, así que el teclado del sistema nunca aparece.
- Filas: números, QWERTY con **Ñ**, borrar, cerrar teclado, espacio, guion y «Listo». No incluye tildes porque la búsqueda las ignora.
- Al abrirse, sube el buscador bajo la barra superior para que los resultados queden visibles sobre el teclado (hardware.md §5.3).
- Se cierra con «Listo», con el botón de cerrar, al tocar fuera o por inactividad.

### 6.7 Asistente Quibar (chat guiado)
- **Solo opciones táctiles, sin texto libre ni teclado** (DEC-21). Las opciones salen del catálogo publicado (DEC-31): categoría → lugares → ver en el mapa.
- Al elegir un lugar, el chat se minimiza, la página vuelve al mapa y se abre la ficha. La conversación se conserva hasta «Empezar de nuevo» o la inactividad.
- El chat siempre se muestra desde el **inicio del último mensaje de Quibar**, para leer la pregunta antes de las opciones.

### 6.8 Estados del sistema
| Estado | Mensaje | Acción ofrecida |
|---|---|---|
| Cargando el mapa | «Cargando el mapa…» | — |
| Error del mapa (falla de red, proveedor o 15 s sin cargar) | «No pudimos cargar el mapa» | «Reintentar» · «Ver listado de pymes» |
| Catálogo vacío | «Aún no hay pymes publicadas» | — (el chat tampoco ofrece sugerencias) |
| Categoría sin lugares | «Aún no hay lugares en {categoría}» | «Ver todo» |
| Sin conexión | Aviso bajo la barra superior | Al volver la red, el mapa se reintenta solo |

---

## 7. Lectura y contraste

- **Contraste WCAG 2.1 AA:** 4,5:1 para texto normal y 3:1 para texto grande (≥ 24 px, o ≥ 19 px en negrita).
- **Tamaños:** texto de contenido **≥ 20 px**; texto principal de párrafos 27 px; títulos de sección 50 px; etiquetas en mayúsculas 17–18 px en negrita; avisos legales (atribución del mapa) 13 px.
- **Tokens de color usados como texto o fondo de texto:**

| Uso | Color | Contraste |
|---|---|---|
| Texto principal | `#0F2A3D` sobre blanco | 14,8:1 |
| Texto secundario | `#3D5A6C` sobre blanco | 7,3:1 |
| Etiquetas grises | `#4F6B7C` sobre blanco | 5,6:1 |
| Botón primario / acción | blanco sobre `#0A6FAE` | 5,4:1 |
| Texto blanco sobre vidrio | vidrio oscuro `rgba(10,50,80,.46–.54)` | ≥ 4,5:1 |
| Títulos de sección | blanco sobre placa `rgba(10,50,80,.62)` (cielo) o `rgba(30,90,60,.62)` (verde) | ≥ 4,5:1 |
| Texto de categoría | tono oscuro de cada categoría (p. ej., Artesanía `#A35F00`) | ≥ 4,7:1 |

- El celeste `#1EA7F0` se usa **solo como decoración** (anillos, bordes), nunca como color de texto ni de fondo de texto blanco.

---

## 8. Idioma

- Selector ES/EN siempre visible arriba a la izquierda (DEC-25).
- Cambiar de idioma traduce la interfaz, el chat, la ficha, la lista y el teclado **sin perder** la selección, la búsqueda ni la conversación.
- Los precios conservan su importe y se rotulan en CLP en ambos idiomas (DEC-32).

---

## 9. Inactividad y privacidad del siguiente visitante (DEC-36)

1. Tras **120 s sin toques** aparece «¿Sigues ahí?» con un anillo de cuenta regresiva de **20 s**.
2. Tocar el aviso (o «Seguir explorando») continúa exactamente donde estaba.
3. Si expira: se cierran la ficha, el chat y el teclado; se borran la conversación y la búsqueda; el filtro vuelve a «Todo», el idioma a **español**, el mapa a la vista inicial en 2D, la página arriba, y se muestra la pantalla de reposo.
4. Solo los toques, el scroll y el teclado del visitante cuentan como actividad; las animaciones del sistema no reinician el contador.

---

## 10. Movimiento y animación

| Elemento | Animación | Motivo |
|---|---|---|
| Pop-up de Quibar | Pulso suave cada 5 s | Invitar a usar el asistente |
| Botón «Descubrir Angostura» | Respiración y halo | Invitar a tocar en el reposo |
| Quibar sentado (reposo) | Pies balanceándose (8 fotogramas) | Dar vida sin distraer |
| «Usted está aquí» | Pulso de ubicación | Orientación |
| Paneles (ficha, chat, teclado, avisos) | Entrada de 0,25–0,45 s | Mostrar de dónde viene cada panel |
| Sol y Quibar de pie | **Sin animación** | Decisión de diseño: evitar distracción |

Las animaciones no transmiten información que no esté también en texto.

---

## 11. Verificación en pantalla física

Prueba preliminar del 19/11/2026 (pantalla de 43" no táctil, mouse, 5 participantes). Detalle y hallazgos en [resultados-prueba-preliminar-pantalla-43.md](resultados-prueba-preliminar-pantalla-43.md).

| # | Criterio | Resultado preliminar (en casa, con mouse) | Pendiente para SCRUM-38 (en el centro) |
|---|---|---|---|
| 1 | Lectura cómoda de textos de 20 px y etiquetas de 17–18 px a 50–80 cm | ✅ Cumple (legibilidad 5/5 en los 5 participantes) | Confirmar con la luz del centro |
| 2 | Teclas de 92 × 80 px sin errores de pulsación | ✅ Tamaño visual adecuado | Precisión con el dedo |
| 3 | Filtros, botones del mapa y filas aciertan al primer toque | ✅ Cumple; hallazgos de descubrimiento H1–H4 | Precisión con el dedo |
| 4 | Reflejos y brillo no impiden leer el vidrio translúcido | ✅ Sin problemas en casa | Luz real del centro |
| 5 | Escala correcta en el modo de resolución configurado (FHD o 4K) | ✅ 1920 × 1080, escala 100 % | Equipo del podio (y 4K si aplica) |
| 6 | Primera vista útil ≤ 5 s y ficha ≤ 2 s (DEC-35) | ✅ Peor mapa 896 ms · peor ficha 548 ms | Red del centro |
| 7 | 4 de 5 personas encuentran y abren una ficha en ≤ 180 s sin ayuda (DEC-34) | 4 / 5, **con reservas**: umbral justo y 2 de 5 conocían el prototipo | Visitantes reales |
| 8 | Ubicación real del tótem para «Usted está aquí» | — | Confirmar coordenadas del podio |
| 9 | Altura del podio y alcance de los controles | Centro de la pantalla a 150 cm en la prueba | Altura real del ADV4331 |
| 10 | Pellizco y arrastre en el mapa con el dedo | No verificable con mouse | Pantalla táctil |

---

## 12. Diferencias con el contrato de hardware.md §5

- **Escalado:** el prototipo usa un lienzo fijo de 1920 × 1080 escalado proporcionalmente, en lugar de unidades relativas en cada elemento. El resultado es el mismo en FHD y 4K; la implementación en React puede usar cualquiera de los dos enfoques respetando estas medidas.
- **Texto del botón de inactividad:** hardware.md propone «Continuar explorando»; el prototipo usa «Seguir explorando» (en inglés, «Keep exploring»). Ambos son válidos; conviene fijar uno al implementar.
