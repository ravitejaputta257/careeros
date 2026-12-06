import { LoaderCircle } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";

type AuthSubmitButtonProps = Omit<ButtonProps, "children" | "disabled" | "type"> & {
  pending: boolean;
  children: string;
  pendingLabel: string;
};

export function AuthSubmitButton({
  pending,
  children,
  pendingLabel,
  className,
  ...props
}: AuthSubmitButtonProps) {
  return (
    <Button type="submit" disabled={pending} className={className} {...props}>
      {pending ? (
        <>
          <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
