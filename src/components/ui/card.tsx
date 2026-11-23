import * as React from "react";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import { Button } from "./button";

function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-xl border border-caramel/20 bg-white shadow-card", className)}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col space-y-1 p-5 pb-3", className)} {...props} />;
}

function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn("font-display text-lg font-semibold text-chocolate", className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-sm text-mutedbrown", className)} {...props} />;
}

function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5 pt-0", className)} {...props} />;
}

function Badge({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        className
      )}
      {...props}
    />
  );
}

// ---------------------------------------------------------------------------
// Modal dialog
// ---------------------------------------------------------------------------

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  size?: "md" | "lg" | "xl";
}

function Modal({ open, onClose, title, description, children, size = "md" }: ModalProps) {
  if (!open) return null;
  const widths = { md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-charcoal/50" onClick={onClose} />
      <div
        className={cn(
          "relative z-10 w-full rounded-xl bg-white shadow-xl max-h-[90vh] overflow-y-auto",
          widths[size]
        )}
      >
        <div className="flex items-start justify-between border-b border-cream-dark p-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-chocolate">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-mutedbrown">{description}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-mutedbrown hover:bg-cream hover:text-charcoal"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Confirmation dialog for destructive actions
// ---------------------------------------------------------------------------

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message?: string;
  description?: string;
  confirmLabel?: string;
  destructive?: boolean;
  variant?: string;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
  onClose?: () => void;
}

function ConfirmDialog({
  open,
  title,
  message,
  description,
  confirmLabel = "Confirm",
  destructive = true,
  variant,
  loading = false,
  onConfirm,
  onCancel,
  onClose,
}: ConfirmDialogProps) {
  const handleClose = onClose ?? onCancel ?? (() => {});
  const isDestructive = variant ? (variant === "destructive" || variant === "danger") : destructive;
  const displayMessage = description ?? message ?? "";

  return (
    <Modal open={open} onClose={handleClose} title={title} size="md">
      <p className="text-sm text-charcoal">{displayMessage}</p>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="outline" onClick={handleClose} disabled={loading}>
          Batal
        </Button>
        <Button
          variant={isDestructive ? "destructive" : "default"}
          onClick={onConfirm}
          disabled={loading}
        >
          {loading ? "Memproses..." : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export { Card, CardHeader, CardTitle, CardDescription, CardContent, Badge, Modal, ConfirmDialog };
