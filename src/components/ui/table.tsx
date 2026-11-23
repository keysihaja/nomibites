import * as React from "react";
import { cn } from "@/lib/utils";
import { Inbox, AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "./button";

// ---------------------------------------------------------------------------
// Table
// ---------------------------------------------------------------------------

function Table({ className, ...props }: React.TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="w-full overflow-x-auto rounded-xl border border-caramel/20 bg-white shadow-card">
      <table className={cn("w-full text-left text-sm", className)} {...props} />
    </div>
  );
}

function THead({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      className={cn("border-b border-cream-dark bg-cream/60 text-xs uppercase tracking-wide text-mutedbrown", className)}
      {...props}
    />
  );
}

function TH({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return <th className={cn("px-4 py-3 font-semibold", className)} {...props} />;
}

function TBody({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className={cn("divide-y divide-cream-dark", className)} {...props} />;
}

function TR({ className, ...props }: React.HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={cn("transition-colors hover:bg-cream/40", className)} {...props} />;
}

function TD({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn("px-4 py-3 text-charcoal", className)} {...props} />;
}

// ---------------------------------------------------------------------------
// States: Loading / Empty / Error
// ---------------------------------------------------------------------------

function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-mutedbrown">
      <Loader2 className="h-8 w-8 animate-spin text-caramel" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
  icon,
}: {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
      <div className="rounded-full bg-cream p-4 text-caramel">
        {icon ?? <Inbox className="h-8 w-8" />}
      </div>
      <h3 className="mt-2 font-display text-base font-semibold text-chocolate">{title}</h3>
      {message && <p className="max-w-sm text-sm text-mutedbrown">{message}</p>}
      {actionLabel && onAction && (
        <Button className="mt-3" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
      <div className="rounded-full bg-red-50 p-4 text-red-500">
        <AlertTriangle className="h-8 w-8" />
      </div>
      <h3 className="mt-2 font-display text-base font-semibold text-chocolate">
        Something went wrong
      </h3>
      <p className="max-w-sm text-sm text-mutedbrown">{message}</p>
      {onRetry && (
        <Button variant="outline" className="mt-3" onClick={onRetry}>
          Try Again
        </Button>
      )}
    </div>
  );
}

// Page header used across admin pages
function PageHeader({
  title,
  description,
  actions,
  action,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  action?: React.ReactNode;
}) {
  const renderedActions = actions ?? action;
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-bold text-chocolate">{title}</h1>
        {description && <p className="mt-1 text-sm text-mutedbrown">{description}</p>}
      </div>
      {renderedActions && <div className="flex flex-wrap gap-2">{renderedActions}</div>}
    </div>
  );
}

export { Table, THead, TH, TBody, TR, TD, LoadingState, EmptyState, ErrorState, PageHeader };
