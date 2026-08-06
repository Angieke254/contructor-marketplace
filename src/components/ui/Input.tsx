import * as React from "react";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  function Input({ className = "", ...rest }, ref) {
    return (
      <input
        ref={ref}
        className={
          // text-base for legibility on smaller inputs (was text-sm).
          // placeholder colors chosen to clear WCAG AA 4.5:1 on white
          // (zinc-500 = 5.1:1) and on near-black (zinc-300 = 10.4:1).
          // Typed text uses zinc-900 / zinc-100 which clears AA easily.
          "block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-base text-zinc-900 " +
          "placeholder:text-zinc-500 " +
          "focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 " +
          "disabled:cursor-not-allowed disabled:opacity-50 " +
          "dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-300 " +
          className
        }
        {...rest}
      />
    );
  },
);
