import './Scenery.css'

/** Cielo con nubes y cerros en capas: fondo fijo detrás del contenido con scroll. */
export default function Scenery() {
  return (
    <>
      <div className="cloud" style={{ top: 120, left: 760, width: 320, height: 70 }} />
      <div className="cloud" style={{ top: 250, left: 1560, width: 260, height: 56, animationDuration: '75s' }} />
      <div className="cloud" style={{ top: 60, left: 1080, width: 200, height: 44, opacity: 0.6, animationDuration: '90s' }} />
      <svg className="landscape" viewBox="0 0 1920 1080" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8ccbe8" />
            <stop offset="1" stopColor="#b6e2f2" />
          </linearGradient>
          <linearGradient id="mid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5fae9a" />
            <stop offset="1" stopColor="#86c6a5" />
          </linearGradient>
        </defs>
        <path d="M0 720 L140 600 L230 650 L380 520 L470 590 L600 500 L720 610 L860 540 L1000 640 L1140 520 L1260 600 L1380 470 L1500 560 L1620 480 L1760 580 L1920 500 L1920 1080 L0 1080 Z" fill="url(#far)" />
        <path d="M1380 470 L1420 505 L1400 510 L1440 530 L1500 560 L1470 520 Z M1620 480 L1660 512 L1640 516 L1700 545 L1660 505 Z M1140 520 L1175 552 L1158 556 L1200 568 Z" fill="#ffffff" opacity=".85" />
        <path d="M0 860 C 200 760, 380 800, 560 760 S 900 700, 1100 770 S 1500 690, 1700 740 S 1880 720, 1920 730 L1920 1080 L0 1080 Z" fill="url(#mid)" />
      </svg>
    </>
  )
}
