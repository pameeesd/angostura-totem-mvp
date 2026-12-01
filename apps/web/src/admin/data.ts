import { formatRut, rutDv } from '../registro/validation'

export type Status = 'PENDIENTE' | 'OBSERVADA' | 'PUBLICADA' | 'RECHAZADA' | 'INACTIVA'

export const STATUS_LABEL: Record<Status, string> = {
  PENDIENTE: 'Pendiente',
  OBSERVADA: 'Observada',
  PUBLICADA: 'Publicada',
  RECHAZADA: 'Rechazada',
  INACTIVA: 'Inactiva',
}

/** Orden de las pestañas de la bandeja. */
export const STATUS_ORDER: Status[] = ['PENDIENTE', 'OBSERVADA', 'PUBLICADA', 'INACTIVA', 'RECHAZADA']

export interface AuditEntry {
  at: string
  by: string
  action: string
  detail?: string
}

export interface OfferRow {
  id: string
  kind: 'Producto' | 'Servicio'
  name: string
  price: number
  duration?: string
}

/** Solicitud de alta de una pyme (lo que envía el formulario de registro). */
export interface Request {
  id: string
  code: string
  status: Status
  createdAt: string
  name: string
  rubro: string
  rut: string
  email: string
  phone: string
  whatsapp: string
  offers: OfferRow[]
  hours: { days: string; from: string; to: string; byReservation: boolean } | null
  address: string
  comuna: string
  lat: number
  lng: number
  description: string
  /** Verificaciones manuales del guía antes de aprobar */
  checks: { rut: boolean; location: boolean }
  observation?: string
  rejection?: { reason: string; final: boolean }
  audit: AuditEntry[]
}

/** Pertinencia territorial (RN-03): solo Santa Bárbara y Quilaco. */
export const territorialOk = (r: Pick<Request, 'comuna'>) => r.comuna === 'Santa Bárbara' || r.comuna === 'Quilaco'

const rut = (body: string) => formatRut(body + rutDv(body))
const day = (n: number, h = 10) => new Date(Date.UTC(2026, 10, 30 - n, h + 3, 15)).toISOString()
const log = (n: number, action: string, detail?: string, by = 'Sistema'): AuditEntry => ({ at: day(n), by, action, detail })
const GUIDE = 'Guía (demostración)'

/** Datos ficticios de demostración. En producción vienen de la API (Django REST Framework). */
export function seed(): Request[] {
  return [
    {
      id: 'r1', code: 'ANG-2026-0148', status: 'PENDIENTE', createdAt: day(1, 9),
      name: 'Ribera Nativa', rubro: 'Experiencias y productos locales', rut: rut('76543210'),
      email: 'contacto@riberanativa.example', phone: '+56 9 6123 4567', whatsapp: '+56 9 6123 4567',
      offers: [
        { id: 'o1', kind: 'Producto', name: 'Miel de bosque nativo · 500 g', price: 6500 },
        { id: 'o2', kind: 'Producto', name: 'Mermelada de murta · 250 g', price: 4500 },
        { id: 'o3', kind: 'Servicio', name: 'Caminata interpretativa', price: 18000, duration: '120 minutos' },
      ],
      hours: { days: 'Martes a domingo', from: '10:00', to: '18:00', byReservation: true },
      address: 'Camino a Rucalhue, km 3, sector rural. Acceso junto al letrero de Ribera Nativa.',
      comuna: 'Quilaco', lat: -37.684, lng: -71.955,
      description: 'En Ribera Nativa compartimos sabores del bosque y caminatas interpretativas en Quilaco, junto al Biobío. Te esperamos con miel, mermeladas y experiencias de naturaleza con reserva previa.',
      checks: { rut: false, location: false },
      audit: [log(1, 'Solicitud recibida', 'Estado inicial: Pendiente')],
    },
    {
      id: 'r2', code: 'ANG-2026-0151', status: 'PENDIENTE', createdAt: day(0, 8),
      name: 'Cabañas Los Coihues', rubro: 'Alojamiento', rut: rut('77123456'),
      email: 'reservas@loscoihues.example', phone: '+56 9 7000 1122', whatsapp: '',
      offers: [
        { id: 'o1', kind: 'Servicio', name: 'Cabaña para 4 personas (por noche)', price: 55000, duration: '1 noche' },
        { id: 'o2', kind: 'Servicio', name: 'Cabaña para 6 personas (por noche)', price: 75000, duration: '1 noche' },
        { id: 'o3', kind: 'Producto', name: 'Desayuno campesino', price: 6000 },
      ],
      hours: null,
      address: 'Ruta Q-61, km 9, sector Los Coihues, frente al puente.',
      comuna: 'Santa Bárbara', lat: -37.628, lng: -71.742,
      description: 'Cabañas con quincho y vista al río, a pasos del embalse.',
      checks: { rut: false, location: false },
      audit: [log(0, 'Solicitud recibida', 'Estado inicial: Pendiente')],
    },
    {
      id: 'r3', code: 'ANG-2026-0139', status: 'PENDIENTE', createdAt: day(4, 16),
      name: 'Almacén Doña Rosa', rubro: 'Gastronomía', rut: rut('76999888'),
      email: 'rosa@almacen.example', phone: '', whatsapp: '+56 9 8111 2233',
      offers: [
        { id: 'o1', kind: 'Producto', name: 'Pan amasado (docena)', price: 3500 },
        { id: 'o2', kind: 'Producto', name: 'Empanadas de horno', price: 2200 },
        { id: 'o3', kind: 'Producto', name: 'Queso de campo', price: 5000 },
      ],
      hours: { days: 'Todos los días', from: '09:00', to: '19:00', byReservation: false },
      address: 'Calle Principal 45, Mulchén.',
      comuna: 'Mulchén', lat: -37.719, lng: -72.241,
      description: '',
      checks: { rut: false, location: false },
      audit: [log(4, 'Solicitud recibida', 'Estado inicial: Pendiente')],
    },
    {
      id: 'r4', code: 'ANG-2026-0127', status: 'OBSERVADA', createdAt: day(8, 11),
      name: 'Kayak Biobío', rubro: 'Turismo aventura', rut: rut('76222333'),
      email: 'info@kayakbiobio.example', phone: '+56 9 5555 0101', whatsapp: '+56 9 5555 0101',
      offers: [
        { id: 'o1', kind: 'Servicio', name: 'Kayak guiado en el embalse', price: 25000, duration: '90 minutos' },
        { id: 'o2', kind: 'Servicio', name: 'Rafting de baja dificultad', price: 35000, duration: '150 minutos' },
        { id: 'o3', kind: 'Servicio', name: 'Arriendo de kayak por hora', price: 12000, duration: '60 minutos' },
      ],
      hours: { days: 'Todos los días', from: '10:00', to: '17:00', byReservation: true },
      address: 'Ribera del Biobío s/n, acceso por el camino de tierra.',
      comuna: 'Santa Bárbara', lat: -37.7, lng: -71.85,
      description: 'Salidas guiadas en kayak y rafting. Equipo de seguridad incluido.',
      checks: { rut: true, location: false },
      observation: 'El pin parece estar sobre el río. Por favor confirma el punto de embarque en tierra y responde este correo.',
      audit: [
        log(8, 'Solicitud recibida', 'Estado inicial: Pendiente'),
        log(6, 'Observada', 'Se pidió ajustar el marcador. Correo enviado al solicitante (simulado).', GUIDE),
      ],
    },
    {
      id: 'r5', code: 'ANG-2026-0098', status: 'PUBLICADA', createdAt: day(30, 10),
      name: 'Restaurante Los Robles', rubro: 'Gastronomía', rut: rut('76111222'),
      email: 'losrobles@example.cl', phone: '+56 9 0000 0001', whatsapp: '+56 9 0000 0001',
      offers: [
        { id: 'o1', kind: 'Producto', name: 'Cazuela de vacuno', price: 9000 },
        { id: 'o2', kind: 'Producto', name: 'Asado al palo (porción)', price: 14000 },
        { id: 'o3', kind: 'Producto', name: 'Postre de la casa', price: 3500 },
      ],
      hours: { days: 'Martes a domingo', from: '12:00', to: '22:00', byReservation: false },
      address: 'Calle Los Robles 123.', comuna: 'Santa Bárbara', lat: -37.664, lng: -72.03,
      description: 'Cocina campesina con productos de la zona.',
      checks: { rut: true, location: true },
      audit: [
        log(30, 'Solicitud recibida', 'Estado inicial: Pendiente'),
        log(28, 'Aprobada y publicada', 'RUT revisado en el SII y ubicación validada.', GUIDE),
      ],
    },
    {
      id: 'r6', code: 'ANG-2026-0102', status: 'PUBLICADA', createdAt: day(26, 15),
      name: 'Artesanía Mapuche', rubro: 'Artesanía', rut: rut('76444555'),
      email: 'telar@example.cl', phone: '+56 9 0000 0004', whatsapp: '',
      offers: [
        { id: 'o1', kind: 'Producto', name: 'Chal en telar', price: 28000 },
        { id: 'o2', kind: 'Producto', name: 'Canasto de cestería', price: 12000 },
        { id: 'o3', kind: 'Servicio', name: 'Taller de telar', price: 20000, duration: '180 minutos' },
      ],
      hours: { days: 'Lunes a viernes', from: '10:00', to: '19:00', byReservation: false },
      address: 'Feria artesanal, local 5.', comuna: 'Quilaco', lat: -37.85 + 0.1, lng: -71.79 - 0.15,
      description: 'Tejidos en telar, cestería y platería hechos por artesanas de la zona.',
      checks: { rut: true, location: true },
      audit: [
        log(26, 'Solicitud recibida', 'Estado inicial: Pendiente'),
        log(24, 'Aprobada y publicada', undefined, GUIDE),
      ],
    },
    {
      id: 'r7', code: 'ANG-2026-0115', status: 'RECHAZADA', createdAt: day(14, 12),
      name: 'Tienda Ruta 5', rubro: 'Gastronomía', rut: rut('76777666'),
      email: 'ruta5@example.cl', phone: '+56 9 3333 2211', whatsapp: '',
      offers: [
        { id: 'o1', kind: 'Producto', name: 'Bebidas', price: 1500 },
        { id: 'o2', kind: 'Producto', name: 'Snacks', price: 1200 },
        { id: 'o3', kind: 'Producto', name: 'Café', price: 1800 },
      ],
      hours: null, address: 'Ruta 5 Sur, km 510.', comuna: 'Los Ángeles', lat: -37.47, lng: -72.35,
      description: '',
      checks: { rut: true, location: false },
      rejection: { reason: 'El negocio está en la comuna de Los Ángeles, fuera de Santa Bárbara y Quilaco.', final: true },
      audit: [
        log(14, 'Solicitud recibida', 'Estado inicial: Pendiente'),
        log(13, 'Rechazada (definitivo)', 'Fuera del territorio. Sin derecho a reenvío.', GUIDE),
      ],
    },
    {
      id: 'r8', code: 'ANG-2026-0104', status: 'INACTIVA', createdAt: day(22, 9),
      name: 'Termas del Bosque', rubro: 'Relajo y salud', rut: rut('76888999'),
      email: 'termas@example.cl', phone: '+56 9 0000 0007', whatsapp: '+56 9 0000 0007',
      offers: [
        { id: 'o1', kind: 'Servicio', name: 'Tinaja caliente', price: 18000, duration: '90 minutos' },
        { id: 'o2', kind: 'Servicio', name: 'Masaje de relajación', price: 25000, duration: '60 minutos' },
        { id: 'o3', kind: 'Producto', name: 'Té de hierbas', price: 2500 },
      ],
      hours: { days: 'Sábado y domingo', from: '11:00', to: '18:00', byReservation: true },
      address: 'Camino interior km 9.', comuna: 'Santa Bárbara', lat: -37.62, lng: -71.775,
      description: 'Tinajas calientes y masajes entre robles nativos.',
      checks: { rut: true, location: true },
      audit: [
        log(22, 'Solicitud recibida', 'Estado inicial: Pendiente'),
        log(20, 'Aprobada y publicada', undefined, GUIDE),
        log(5, 'Inactivada', 'Cierre por temporada. La ficha y su historial se conservan.', GUIDE),
      ],
    },
  ]
}
