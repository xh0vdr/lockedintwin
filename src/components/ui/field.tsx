import * as React from "react";
import { CircleAlert } from "lucide-react";

import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";

type ControlProps = { id: string; "aria-describedby"?: string; "aria-invalid"?: true };

/** Lets a composite control, such as a select, put the field's id on the part people focus. */
export const FieldControlContext = React.createContext<ControlProps | null>(null);

/** A persistent label, optional hint and error around one form control. */
export function Field({
  label,
  hint,
  error,
  className,
  children,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  className?: string;
  children: React.ReactElement<Partial<ControlProps>>;
}) {
  const autoId = React.useId();
  const id = children.props.id ?? autoId;
  const messageId = `${id}-message`;
  const message = error ?? hint;
  const control: ControlProps = {
    id,
    ...(message ? { "aria-describedby": messageId } : {}),
    ...(error ? { "aria-invalid": true as const } : {}),
  };
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      <FieldControlContext.Provider value={control}>{React.cloneElement(children, control)}</FieldControlContext.Provider>
      {message && (
        <p
          id={messageId}
          role={error ? "alert" : undefined}
          className={cn("flex items-start gap-1.5 text-sm", error ? "text-destructive" : "text-muted-foreground")}
        >
          {error && <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />}
          {message}
        </p>
      )}
    </div>
  );
}
