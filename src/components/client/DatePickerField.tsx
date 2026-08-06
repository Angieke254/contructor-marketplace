"use client";

import * as React from "react";
import { Controller, useFormContext } from "react-hook-form";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
import { format, isValid, startOfTomorrow } from "date-fns";
import { Label } from "@/components/ui/Label";

interface DatePickerFieldProps {
  /** RHF field name — value is the ISO date string "yyyy-mm-dd" or "" */
  name: string;
  label: string;
  /** Optional helper text shown below the input */
  hint?: string;
}

/**
 * Wraps react-day-picker's `DayPicker` and bridges it to React Hook Form.
 *
 * - The form value is a string ("yyyy-mm-dd" or ""). We convert to/from `Date`
 *   via date-fns so the picker can render.
 * - Min date is tomorrow (deadlines for posting a job should be in the future).
 * - v10's CSS class modifiers are mapped to our Tailwind palette for visual
 *   consistency with the rest of the app.
 */
export function DatePickerField({ name, label, hint }: DatePickerFieldProps) {
  const { control } = useFormContext();
  const minDate = React.useMemo(() => startOfTomorrow(), []);

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        // Convert string value -> Date for the picker; "" -> undefined.
        const selected = field.value && typeof field.value === "string"
          ? new Date(`${field.value}T00:00:00`)
          : undefined;
        const safeSelected = selected && isValid(selected) ? selected : undefined;

        return (
          <div className="space-y-1.5">
            <Label>{label}</Label>
            <div className="flex items-center gap-3">
              <DayPicker
                mode="single"
                selected={safeSelected}
                onSelect={(d) => {
                  if (!d) {
                    field.onChange("");
                    return;
                  }
                  // Compare on the date-only value so timezone shifts don't
                  // push the user one day forward/back.
                  const local = new Date(d.getFullYear(), d.getMonth(), d.getDate());
                  field.onChange(format(local, "yyyy-MM-dd"));
                }}
                disabled={{ before: minDate }}
                showOutsideDays
                fixedWeeks
                classNames={{
                  root: "rdp-custom text-sm",
                  month_caption: "text-base font-medium text-zinc-900 dark:text-zinc-100",
                  caption_label: "text-base font-medium",
                  nav: "flex items-center gap-1",
                  button_previous:
                    "inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800",
                  button_next:
                    "inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800",
                  chevron: "fill-current",
                  month_grid: "mt-3 w-full border-collapse",
                  weekdays: "flex",
                  weekday: "flex-1 text-xs font-medium text-zinc-500 dark:text-zinc-400 py-1",
                  week: "flex w-full mt-1",
                  day: "flex-1 p-0",
                  day_button:
                    "mx-auto inline-flex h-9 w-9 items-center justify-center rounded-md text-sm text-zinc-700 hover:bg-emerald-50 dark:text-zinc-200 dark:hover:bg-emerald-900/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500",
                  selected:
                    "[&>button]:bg-emerald-600 [&>button]:text-white [&>button]:hover:bg-emerald-700",
                  today: "[&>button]:font-bold [&>button]:ring-1 [&>button]:ring-emerald-500",
                  disabled:
                    "[&>button]:text-zinc-300 dark:[&>button]:text-zinc-700 [&>button]:cursor-not-allowed [&>button]:hover:bg-transparent dark:[&>button]:hover:bg-transparent",
                  outside: "[&>button]:text-zinc-400 dark:[&>button]:text-zinc-600",
                }}
              />
            </div>
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-zinc-500 dark:text-zinc-400">
                {safeSelected ? format(safeSelected, "PPP") : "No deadline selected"}
              </span>
              {field.value ? (
                <button
                  type="button"
                  onClick={() => field.onChange("")}
                  className="text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
                >
                  Clear
                </button>
              ) : null}
            </div>
            {hint ? <p className="text-xs text-zinc-500 dark:text-zinc-400">{hint}</p> : null}
            {fieldState.error ? (
              <p className="text-sm text-red-600">{fieldState.error.message}</p>
            ) : null}
          </div>
        );
      }}
    />
  );
}
