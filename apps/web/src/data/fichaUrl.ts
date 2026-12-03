import { REGISTRO_URL } from '../components/RegistroQr'

/** Dirección pública de la ficha de un local: la misma base del formulario de registro, en /ficha. */
export const fichaUrl = (id: number) => `${REGISTRO_URL.replace(/\/registro\/?$/, '')}/ficha?id=${id}`
