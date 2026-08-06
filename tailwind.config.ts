import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    // Two color families carry the "wine" identity, with different roles:
    //
    // - `emerald-*` (re-mapped to a wine ramp) is the SATURATED wine used
    //   for CTAs, focus rings, Verified badges, active tab strips, and
    //   cream/pink panel fills (badges, info strips, hover states).
    //   Anchor: 600 = #B91C2E (canonical Wine).
    //
    // - `wine-*` is the PAGE CANVAS ramp — desaturated tints for light
    //   mode and deep wines for dark mode. The body className in
    //   src/app/layout.tsx sets the page background to `bg-wine-50`
    //   (light) and `dark:bg-wine-950` (dark). Cards and forms float on
    //   top in `bg-white` / `dark:bg-zinc-900` for separation.
    //
    // CRITICAL: `theme.colors` REPLACES the default palette, it doesn't
    // extend it. The default `zinc`, `red`, `amber`, etc. families must
    // be re-declared explicitly below or every `text-zinc-900`,
    // `border-zinc-300`, `bg-white`, `text-red-600`, `text-amber-500`...
    // will silently resolve to nothing in the compiled CSS — which means
    // inputs have no color, no background, no border, etc.
    //
    // We re-declare only the families actually used in src/ (zinc, red,
    // amber, white, black) — that keeps the bundle small and avoids
    // pulling in the full Tailwind default palette when we only need a
    // handful of ramps.
    colors: {
      transparent: "transparent",
      current: "currentColor",
      background: "var(--background)",
      foreground: "var(--foreground)",
      white: "#ffffff",
      black: "#000000",
      zinc: {
        50: "#fafafa",
        100: "#f4f4f5",
        200: "#e4e4e7",
        300: "#d4d4d8",
        400: "#a1a1aa",
        500: "#71717a",
        600: "#52525b",
        700: "#3f3f46",
        800: "#27272a",
        900: "#18181b",
        950: "#09090b",
      },
      red: {
        50: "#fef2f2",
        100: "#fee2e2",
        200: "#fecaca",
        300: "#fca5a5",
        400: "#f87171",
        500: "#ef4444",
        600: "#dc2626",
        700: "#b91c1c",
        800: "#991b1b",
        900: "#7f1d1d",
        950: "#450a0a",
      },
      amber: {
        50: "#fffbeb",
        100: "#fef3c7",
        200: "#fde68a",
        300: "#fcd34d",
        400: "#fbbf24",
        500: "#f59e0b",
        600: "#d97706",
        700: "#b45309",
        800: "#92400e",
        900: "#78350f",
        950: "#451a03",
      },
      emerald: {
        // Wine palette for CTAs, focus rings, badges, and cream-tinted
        // panel fills. Anchor: 600 = #B91C2E (canonical Wine).
        //
        // 50 = cream / Chardonnay ivory — used for badge fills,
        // info-strip panels, and the landing hero CTA hover state.
        // Sits a clear step lighter than the wine-50 page canvas so
        // panels read as raised surfaces against the page.
        // 100 = slightly deeper cream for badge pills.
        // 200..400 = pink-wine tints for hover states and active filter
        // chips.
        // 500 = bright wine red, used for focus rings and dark-mode
        // accents.
        // 600 = primary CTA / link color.
        // 700..950 = deeper wines for hover/active/text-on-light.
        //
        // Note: `theme.colors` REPLACES the default palette, so `zinc`,
        // `red`, `amber` had to be re-declared above to keep their
        // utility classes working (otherwise `text-zinc-900` etc. would
        // silently resolve to nothing).
        50: "#EFE2B8",
        100: "#EAD9B0",
        200: "#f8c5cd",
        300: "#f29ba9",
        400: "#e86070",
        500: "#d63046",
        600: "#b91c2e",
        700: "#8b1422",
        800: "#5e0d17",
        900: "#3a070d",
        950: "#1f0306",
      },
      // Page/canvas wine ramp. Lighter than the emerald ramp so the
      // background reads as a soft tint, not a saturated accent. 50 is
      // the light-mode body background; 950 is the dark-mode body
      // background. Card and form surfaces stay on `bg-white` /
      // `dark:bg-zinc-900` for separation.
      wine: {
        50: "#FBE9EC", // page background, light mode (rosé / blush)
        100: "#F5D5DA",
        200: "#EDBAC3",
        300: "#E08D9B",
        400: "#C75466",
        500: "#A8283B",
        600: "#8B1422",
        700: "#6B0E1A",
        800: "#4A0911",
        900: "#34070D",
        950: "#2A0810", // page background, dark mode (deep wine)
      },
    },
    extend: {},
  },
  plugins: [],
};
export default config;