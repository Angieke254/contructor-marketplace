import * as React from "react";

export const Label = React.forwardRef<HTMLLabelElement, React.LabelHTMLAttributes<HTMLLabelElement>>(
  function Label({ className = "", ...rest }, ref) {
    return (
      <label
        ref={ref}
        className={"text-sm font-medium text-zinc-700 dark:text-zinc-300 " + className}
        {...rest}
      />
    );
  },
);
