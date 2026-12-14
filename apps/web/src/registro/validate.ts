import type { TextKey } from './texts'
import type { FormData, Offer } from './types'
import { checkRut, isEmail, isPhone, isRed, parsePrice } from './validation'

/** Errores por campo: clave → texto a mostrar. Las ofertas usan `offer:<id>:<campo>`. */
export type Errors = Record<string, TextKey>

export const offerComplete = (o: Offer) =>
  o.name.trim() !== '' && parsePrice(o.price) !== null && (o.kind === 'producto' || o.duration.trim() !== '')

export const completeOffers = (f: FormData) => f.offers.filter(offerComplete).length

export function validateStep(step: number, f: FormData): Errors {
  const e: Errors = {}
  if (step === 1) {
    if (!f.name.trim()) e.name = 'errRequired'
    if (!f.rubro) e.rubro = 'errRequired'
    const r = checkRut(f.rut)
    if (r === 'empty') e.rut = 'errRequired'
    else if (r === 'format') e.rut = 'errRutFormat'
    else if (r === 'dv') e.rut = 'errRutDv'
  }
  if (step === 2) {
    if (!isEmail(f.email)) e.email = 'errEmail'
    const hasPhone = f.phone.trim() !== ''
    const hasWsp = f.whatsapp.trim() !== ''
    if (hasPhone && !isPhone(f.phone)) e.phone = 'errPhone'
    if (hasWsp && !isPhone(f.whatsapp)) e.whatsapp = 'errPhone'
    if (!isRed('instagram', f.instagram)) e.instagram = 'errRed'
    if (!isRed('facebook', f.facebook)) e.facebook = 'errRed'
    if (!isRed('website', f.website)) e.website = 'errRed'
    if (!hasPhone && !hasWsp) {
      e.phone = 'errNeedOne'
      e.whatsapp = 'errNeedOne2'
    }
  }
  if (step === 3) {
    f.offers.forEach((o) => {
      if (offerComplete(o)) return
      if (!o.name.trim()) e[`offer:${o.id}:name`] = 'errRequired'
      if (parsePrice(o.price) === null) e[`offer:${o.id}:price`] = 'errPrice'
      if (o.kind === 'servicio' && !o.duration.trim()) e[`offer:${o.id}:duration`] = 'errDuration'
    })
    if (completeOffers(f) < 3) e.offers = 'errRequired'
  }
  if (step === 4 && f.to <= f.from) e.to = 'errTimes'
  if (step === 5) {
    if (!f.address.trim()) e.address = 'errRequired'
    if (!f.comuna || f.comuna === 'other') e.comuna = 'errRequired'
    if (!f.pinConfirmed) e.pin = 'pinMustConfirm'
  }
  return e
}
