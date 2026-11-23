"use client";

import * as React from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastKind = "success" | "error" | "info";

export type ToastOptions = {
  title?: string;
  description?: string;
  message?: string;
  variant?: "default" | "destructive" | "success" | "error" | string;
};

export type ToastInput = string | ToastOptions;

interface ToastItem {
  id: number;
  kind: ToastKind;
  title?: string;
  message: string;
}

interface ToastContextValue {
  toast: (input: ToastInput, kind?: ToastKind) => void;
}

const ToastContext = React.createContext<ToastContextValue>({
  toast: () => {},
});

export function useToast() {
  return React.useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<ToastItem[]>([]);
  const idRef = React.useRef(0);

  const dismiss = React.useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = React.useCallback(
    (input: ToastInput, kindOverride?: ToastKind) => {
      let message = "";
      let title: string | undefined;
      let kind: ToastKind = kindOverride ?? "success";

      if (typeof input === "string") {
        message = input;
      } else if (input && typeof input === "object") {
        title = input.title;
        message = input.description || input.message || input.title || "";
        if (input.variant === "destructive" || input.variant === "error") {
          kind = "error";
        } else if (input.variant === "info") {
          kind = "info";
        } else {
          kind = kindOverride ?? "success";
        }
      }

      const id = ++idRef.current;
      setItems((prev) => [...prev, { id, kind, title, message }]);
      setTimeout(() => dismiss(id), 5000);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-80 flex-col gap-2">
        {items.map((t) => (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto flex items-start gap-2 rounded-xl border p-3 shadow-card-hover bg-white",
              t.kind === "success" && "border-green-200",
              t.kind === "error" && "border-red-200",
              t.kind === "info" && "border-caramel/30"
            )}
            role="status"
          >
            {t.kind === "success" && (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />
            )}
            {t.kind === "error" && (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
            )}
            {t.kind === "info" && (
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-caramel" />
            )}
            <div className="flex-1 text-sm text-charcoal">
              {t.title && <p className="font-semibold text-chocolate text-xs">{t.title}</p>}
              {t.message && (
                <p className={cn("text-xs", t.title ? "text-mutedbrown mt-0.5" : "text-charcoal")}>
                  {t.message}
                </p>
              )}
            </div>
            <button
              onClick={() => dismiss(t.id)}
              className="rounded p-0.5 text-mutedbrown hover:text-charcoal"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
