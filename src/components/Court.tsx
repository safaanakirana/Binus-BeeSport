/**
 * Court line drawings: the one visual signature of BeeSport.
 * Real proportions (badminton 13.4 × 6.1 m, basketball half court),
 * drawn as plain strokes so they read as floor markings, not decoration.
 */
export function BadmintonCourt({ className, stroke = 'currentColor' }: { className?: string; stroke?: string }) {
  // 134 x 61 units = metres x 10
  return (
    <svg className={className} viewBox="-2 -2 138 65" fill="none" stroke={stroke} strokeWidth="0.8" aria-hidden="true">
      <rect x="0" y="0" width="134" height="61" />
      <line x1="0" y1="4.6" x2="134" y2="4.6" />
      <line x1="0" y1="56.4" x2="134" y2="56.4" />
      <line x1="7.6" y1="0" x2="7.6" y2="61" />
      <line x1="126.4" y1="0" x2="126.4" y2="61" />
      <line x1="47" y1="0" x2="47" y2="61" />
      <line x1="87" y1="0" x2="87" y2="61" />
      <line x1="0" y1="30.5" x2="47" y2="30.5" />
      <line x1="87" y1="30.5" x2="134" y2="30.5" />
      <line x1="67" y1="-2" x2="67" y2="63" strokeWidth="1.6" strokeDasharray="1.2 1.2" />
    </svg>
  );
}

export function BasketballHalfCourt({ className, stroke = 'currentColor' }: { className?: string; stroke?: string }) {
  // half court 15 x 14 m, units = m x 10
  return (
    <svg className={className} viewBox="-2 -2 154 144" fill="none" stroke={stroke} strokeWidth="1" aria-hidden="true">
      <rect x="0" y="0" width="150" height="140" />
      <rect x="51" y="0" width="48" height="58" />
      <path d="M57 58a18 18 0 0 0 36 0" />
      <path d="M57 58a18 18 0 0 1 36 0" strokeDasharray="3 3" />
      <path d="M9 0v29a66 66 0 0 0 132 0V0" />
      <circle cx="75" cy="15.75" r="2.25" />
      <line x1="66" y1="12" x2="84" y2="12" />
      <path d="M57 140a18 18 0 0 1 36 0" />
    </svg>
  );
}
