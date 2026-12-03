# Diseño · Rectificación de solicitudes por enlace de un solo uso

**Estado:** implementado el 03/12/2026 (migración `0002_rectificacion_por_enlace`, endpoints `solicitudes/corregir/…`, formulario con `?token=`, insignia «Corregida por el solicitante» en el panel). Pruebas: `pymes/tests_rectificacion.py`. Diferencias con la propuesta: el correo del solicitante no cambia al corregir (el enlace llega a ese correo), y una ficha sin horario se precarga con «Martes a domingo, 10:00–18:00».
**Cubre:** RF-07 («Observar»), RF-08.3 y ADR-05 §3 (la pyme actualiza sin cuenta ni contraseña, con un enlace enviado a su correo privado).

## 1. Problema

Hoy, cuando el guía **observa** una solicitud, la pyme recibe un correo que dice «responde este correo con la información».
Eso obliga al guía a copiar los cambios a mano y no deja registro de lo que cambió la pyme. Se necesita que la pyme
corrija **ella misma** su solicitud, con un acceso seguro y sin crear cuenta.

## 2. Flujo

```
Guía pulsa «Observar» ──► la ficha pasa a OBSERVADA ──► se crea un token y se envía el correo con el enlace
                                                              │
Pyme abre  /registro?token=…  ◄───────────────────────────────┘
   │  (el front guarda el token en sessionStorage y lo quita de la barra de direcciones)
   ▼
POST /api/v1/solicitudes/corregir/abrir/   { token }  ──► datos actuales + mensaje del guía
   │  el formulario se abre precargado, con el mensaje del guía arriba; la pyme edita y revisa
   ▼
PUT  /api/v1/solicitudes/corregir/         { token, …FormData }
   │  mismas validaciones que el alta · la ficha vuelve a PENDIENTE · el token queda usado
   ▼
Correo «Recibimos tus correcciones» a la pyme · el guía la ve de nuevo en «Pendientes», marcada como corregida
```

## 3. Reglas de negocio

1. **Solo se corrige una ficha en estado OBSERVADA.** En cualquier otro estado el enlace responde que ya no admite cambios (409).
2. **Un token activo por ficha.** Una nueva observación invalida el enlace anterior.
3. **Vence a los 14 días** y se **consume solo al guardar correctamente** (abrirlo no lo gasta, para tolerar recargas).
4. **Mismas validaciones que el alta** (se reutiliza `SolicitudEntradaSerializer`): RUT con dígito verificador, comuna solo
   Santa Bárbara o Quilaco (RN-03), al menos 3 ofertas, pin confirmado, etc.
5. **Coordenadas (RF-12 / RNF-05):** solo pueden cambiar por este flujo, porque la pyme debe **volver a confirmar el pin**.
   El valor anterior queda en la auditoría. El guía sigue sin poder editarlas.
6. **Al corregir se reinician las verificaciones** (`rut_verificado` y `ubicacion_verificada` pasan a falso): el guía debe
   revisar de nuevo, porque los datos cambiaron.
7. **Auditoría (DEC-05 / RNF-08):** se registra «Corrección recibida del solicitante» con los valores anteriores.

## 4. Datos nuevos (una migración, solo agrega)

| Cambio | Detalle |
|---|---|
| Tabla `TokenActualizacion` | `pyme` (FK), `token_hash` (SHA-256, único), `creado`, `expira`, `usado` (fecha o nulo) |
| Campo `Pyme.idioma` | `'es'` o `'en'` (por defecto `'es'`); el formulario lo envía según el idioma elegido |
| Campo `Pyme.corregida` (booleano) | `True` tras una corrección, hasta que el guía dictamina; sirve para la etiqueta en el panel |

La migración **solo agrega** tablas y columnas con valor por defecto: no altera ni borra datos existentes, así que se puede
aplicar sobre la base compartida (Supabase) con la API de producción encendida. `idioma` también resuelve el pendiente de los
correos en inglés.

## 5. API

| Método | Ruta | Acceso | Respuesta |
|---|---|---|---|
| POST | `solicitudes/corregir/abrir/` | público, 20/h por IP | `{ code, name, observation, expiresAt, form }` con la forma de `FormData`; 404 si el token no existe, venció o ya se usó (mismo mensaje en los tres casos) |
| PUT | `solicitudes/corregir/` | público, 20/h por IP | `{ id }` (código de la solicitud); 400 con el detalle por campo si algo no valida |

**El token va en el cuerpo de la petición, nunca en la URL de la API**, para que no quede en los registros de acceso
(gunicorn, proxy de Render). Solo se guarda su **hash**; el valor original existe únicamente en el correo.

## 6. Cambios en el front

- `RegistroApp` detecta `?token=`, lo guarda en `sessionStorage` y lo borra de la barra de direcciones (`history.replaceState`).
- Se carga el formulario con los datos actuales, con un aviso con el mensaje del guía y el código de la solicitud.
- Mientras el token no se haya validado se muestra un estado de carga; si no es válido, una pantalla amable
  («Este enlace no es válido o ya fue usado») con el contacto del Centro de Visitantes.
- Al enviar se usa `PUT` en vez de `POST`; la pantalla final dice «Recibimos tus correcciones».
- Textos nuevos en español e inglés (`registro/texts.ts`).
- Panel del guía: etiqueta «Corregida por el solicitante» y el historial muestra los campos que cambiaron.
- Encabezado `Referrer-Policy: no-referrer` en la página, para que el enlace no se filtre a sitios externos (mapa, etc.).

## 7. Correos

| Correo | Cuándo | Contenido |
|---|---|---|
| Observación (cambia) | El guía observa | Mensaje del guía, **botón/enlace «Corregir mi solicitud»** y fecha de vencimiento |
| Corrección recibida (nuevo) | La pyme guarda | Acuse: «Recibimos tus correcciones; el guía las revisará» |
| Acuse, rechazo, aprobación | Sin cambios | Pasan a usar `Pyme.idioma` (ES o EN) |

## 8. Pruebas (backend, base local)

1. La observación genera un token y el correo contiene un enlace con él (el token guardado es solo el hash).
2. Un token válido abre los datos; uno inválido, vencido o usado da el mismo 404.
3. Corregir con datos válidos: vuelve a PENDIENTE, `corregida=True`, verificaciones en falso, historial con valores anteriores.
4. Corregir con comuna fuera de territorio, RUT malo, menos de 3 ofertas o pin sin confirmar: 400 y no cambia nada.
5. El token no sirve dos veces ni para una ficha que dejó de estar OBSERVADA.
6. Una segunda observación invalida el enlace anterior.
7. Las coordenadas anteriores quedan en la auditoría; el catálogo público no muestra la ficha mientras esté pendiente.

## 9. Orden de trabajo y puntos a acordar

1. **Acordar con quien administra la base de Supabase** aplicar la migración (sección 4); es aditiva.
2. Backend: modelos, migración, endpoints, correos, pruebas (~1 día).
3. Front: carga con token, PUT, textos ES/EN, etiqueta en el panel (~1 día).
4. Probar el ciclo completo: observar → correo → corregir → ver en «Pendientes».

**Decisiones abiertas:** ¿14 días de vigencia es adecuado? ¿Una ficha **rechazada no definitiva** debería poder reenviarse con
este mismo mecanismo? (Hoy queda fuera de este diseño.)

**Fuera de alcance:** subida de fotos y sugerencia de IA.
