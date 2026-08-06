import * as React from "react";
import { Input, type InputProps } from "@/components/ui/Input";

/**
 * Password input with a show/hide toggle. The toggle is a real
 * <button type="button"> so it works with keyboard nav (Tab into,
 * Space/Enter to toggle) and screen readers (aria-label + aria-pressed).
 *
 * Why a separate component instead of putting the toggle inside the
 * generic <Input>? Password fields need extra room for the button,
 * a different right-padding, and the type flip — easier to keep all of
 * that contained here than to thread button slots through the base.
 */
export const PasswordInput = React.forwardRef<HTMLInputElement, Omit<InputProps, "type">>(
  function PasswordInput({ className = "", ...rest }, ref) {
    const [visible, setVisible] = React.useState(false);
    const label = visible ? "Hide password" : "Show password";

    return (
      <div className="relative">
        <Input
          ref={ref}
          type={visible ? "text" : "password"}
          // right padding reserves room for the toggle button so typed
          // characters don't slide under it.
          className={"pr-10 " + className}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={label}
          aria-pressed={visible}
          // tabIndex={-1} would skip keyboard reachability, which is
          // worse than slightly awkward tab order. Keep tabIndex default
          // so keyboard users can tab into the toggle like any other
          // form control.
          className="absolute inset-y-0 right-0 flex items-center justify-center px-3 text-zinc-500 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:rounded-md dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>
    );
  },
);

// Inline SVGs to avoid pulling in an icon package. Stroke uses
// currentColor so the button's text-* class controls the color and the
// icons stay legible on light + dark themes.
function EyeIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17.94 17.94A10.5 10.5 0 0 1 12 19c-6.5 0-10-7-10-7a18.5 18.5 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A10.7 10.7 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19" />
      <path d="M14.12 14.12A3 3 0 1 1 9.88 9.88" />
      <line x1="2" y1="2" x2="22" y2="22" />
    </svg>
  );
}