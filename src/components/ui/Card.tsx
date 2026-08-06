import * as React from "react";

export function Card({ className = "", ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={
        "rounded-lg border border-zinc-200 bg-white shadow-sm " +
        "dark:border-zinc-800 dark:bg-zinc-900 " +
        className
      }
      {...rest}
    />
  );
}

export function CardHeader({ className = "", ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={"px-6 pt-6 " + className} {...rest} />;
}

export function CardTitle({ className = "", ...rest }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={"text-lg font-semibold " + className} {...rest} />;
}

export function CardDescription({ className = "", ...rest }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={"mt-1 text-sm text-zinc-500 dark:text-zinc-400 " + className} {...rest} />;
}

export function CardContent({ className = "", ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={"px-6 py-6 " + className} {...rest} />;
}

export function CardFooter({ className = "", ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={"px-6 pb-6 " + className} {...rest} />;
}
