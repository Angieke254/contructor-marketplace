// Flat cartoon illustrations for the marketing hero. Server-rendered — no
// client JS, no asset network round-trips. Stroke / fill use `currentColor`
// so the surrounding text color drives the palette; opacity rules keep them
// present but quiet next to the headline.
//
// Hidden below `sm` so the hero stays focused on mobile; the cards below
// already cover the value prop on small screens.

export function ContractorIllustration() {
  return (
    <svg
      role="img"
      aria-label="Cartoon contractor with a hard hat"
      viewBox="0 0 160 160"
      className="h-28 w-28 text-emerald-600/80 dark:text-emerald-400/70"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Hard hat */}
      <path d="M50 70 Q50 40 80 40 Q110 40 110 70" />
      <path d="M44 70 L116 70" />
      <path d="M75 40 L75 32 Q80 28 85 32 L85 40" />
      {/* Face */}
      <circle cx="80" cy="80" r="18" fill="currentColor" fillOpacity="0.08" />
      {/* Eyes */}
      <circle cx="73" cy="80" r="1.5" fill="currentColor" />
      <circle cx="87" cy="80" r="1.5" fill="currentColor" />
      {/* Smile */}
      <path d="M73 88 Q80 93 87 88" />
      {/* Body / shoulders */}
      <path d="M52 130 Q52 105 80 105 Q108 105 108 130" />
      <path d="M52 130 L108 130" />
      {/* Wrench in hand */}
      <path d="M108 118 L130 96" />
      <circle cx="132" cy="94" r="6" />
      <path d="M129 91 L135 97" />
    </svg>
  );
}

export function ClientAndHouseIllustration() {
  return (
    <svg
      role="img"
      aria-label="Cartoon client with a house and clipboard"
      viewBox="0 0 160 160"
      className="h-28 w-28 text-sky-600/80 dark:text-sky-400/70"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* House roof */}
      <path d="M40 80 L80 50 L120 80" />
      {/* House body */}
      <path d="M48 80 L48 130 L112 130 L112 80" />
      {/* Door */}
      <path d="M72 130 L72 100 L88 100 L88 130" />
      <circle cx="84" cy="115" r="1.5" fill="currentColor" />
      {/* Window */}
      <path d="M56 90 L66 90 L66 100 L56 100 Z" />
      <path d="M94 90 L104 90 L104 100 L94 100 Z" />
      {/* Clipboard (client) */}
      <path d="M22 110 L22 150 L52 150 L52 110 L42 110" />
      <path d="M30 106 L44 106 L44 114 L30 114 Z" />
      <path d="M28 122 L46 122" />
      <path d="M28 130 L42 130" />
      <path d="M28 138 L46 138" />
      {/* Checkmark on clipboard */}
      <path d="M34 142 L38 146 L46 138" />
    </svg>
  );
}

export function ElectricianIllustration() {
  return (
    <svg
      role="img"
      aria-label="Cartoon electrician with a lightbulb and plug"
      viewBox="0 0 160 160"
      className="h-24 w-24 text-amber-500/85 dark:text-amber-400/75"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Lightbulb glass */}
      <path d="M60 70 Q60 38 80 38 Q100 38 100 70" />
      {/* Bulb base */}
      <path d="M68 70 L68 82 L92 82 L92 70" />
      <path d="M70 86 L90 86" />
      <path d="M73 90 L87 90" />
      {/* Filament */}
      <path d="M72 60 Q80 50 88 60" />
      {/* Rays */}
      <path d="M80 24 L80 14" />
      <path d="M52 38 L44 30" />
      <path d="M108 38 L116 30" />
      <path d="M44 70 L34 70" />
      <path d="M116 70 L126 70" />
      {/* Plug + cord */}
      <path d="M40 110 L80 110" />
      <path d="M40 110 L40 130" />
      <path d="M48 110 L48 130" />
      <path d="M40 130 L48 130" />
      <path d="M80 110 L96 110 L96 124 L80 124 Z" />
      <circle cx="88" cy="117" r="1.5" fill="currentColor" />
    </svg>
  );
}

export function PlumberIllustration() {
  return (
    <svg
      role="img"
      aria-label="Cartoon plumber with a tap, pipe, and wrench"
      viewBox="0 0 160 160"
      className="h-24 w-24 text-cyan-600/80 dark:text-cyan-400/75"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Tap spout */}
      <path d="M30 50 L30 70 Q30 90 50 90 L80 90" />
      {/* Tap handle */}
      <path d="M22 50 L50 50 L50 38 L22 38 Z" />
      <circle cx="36" cy="32" r="3" />
      {/* Wall mount */}
      <path d="M22 90 L22 110" />
      <path d="M14 90 L30 90" />
      {/* Pipe vertical */}
      <path d="M80 90 L80 130" />
      <path d="M80 130 L110 130" />
      {/* Joint */}
      <circle cx="80" cy="100" r="5" />
      <circle cx="80" cy="100" r="2" fill="currentColor" />
      {/* Drip */}
      <path d="M80 130 L80 138" />
      {/* Wrench in corner */}
      <path d="M112 40 L138 66" />
      <path d="M108 36 L116 28 L122 34 L114 42 Z" />
      <circle cx="110" cy="42" r="3" />
    </svg>
  );
}

export function MasonIllustration() {
  return (
    <svg
      role="img"
      aria-label="Cartoon mason with bricks and trowel"
      viewBox="0 0 160 160"
      className="h-24 w-24 text-orange-600/80 dark:text-orange-400/75"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Wall - three rows of bricks */}
      {/* Row 1 (offset) */}
      <path d="M30 50 L70 50 L70 70 L30 70 Z" />
      <path d="M70 50 L100 50 L100 70 L70 70" />
      <path d="M100 50 L130 50 L130 70 L100 70" />
      {/* Row 2 (centered) */}
      <path d="M30 70 L50 70 L50 90 L30 90" />
      <path d="M50 70 L90 70 L90 90 L50 90" />
      <path d="M90 70 L130 70 L130 90 L90 90" />
      {/* Row 3 */}
      <path d="M30 90 L70 90 L70 110 L30 110" />
      <path d="M70 90 L100 90 L100 110 L70 110" />
      <path d="M100 90 L130 90 L130 110 L100 110" />
      {/* Trowel (foreground) */}
      <path d="M50 130 L130 110 L138 122 L58 142 Z" />
      <path d="M130 110 L138 122 L142 118 L138 110 Z" />
      {/* Mortar dab */}
      <circle cx="80" cy="124" r="2" fill="currentColor" />
      <circle cx="95" cy="120" r="1.5" fill="currentColor" />
      <circle cx="110" cy="116" r="1.5" fill="currentColor" />
    </svg>
  );
}
