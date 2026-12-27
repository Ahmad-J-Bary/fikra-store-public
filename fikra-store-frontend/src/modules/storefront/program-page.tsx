import { Loader2, LogIn } from "lucide-react";
import type { ReactNode } from "react";
import { authFormClass, authPageClass, authTitleClass } from "@/modules/storefront/auth/auth-form";

export const programPrimaryLinkClass =
  "inline-flex min-h-12 items-center justify-center rounded-xl bg-primary px-5 text-base font-extrabold text-primary-foreground";

export function ProgramPage({
  children,
  className,
}: {
  children: ReactNode;
  className?: string | undefined;
}) {
  return <div className={className ?? authPageClass}>{children}</div>;
}

export function ProgramLoading() {
  return (
    <div className="mt-10 flex justify-center">
      <Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden />
    </div>
  );
}

export function ProgramCard({
  title,
  children,
  status,
}: {
  title: string;
  children: ReactNode;
  status?: boolean | undefined;
}) {
  return (
    <div className={authFormClass} role={status ? "status" : undefined}>
      <h1 className={authTitleClass}>{title}</h1>
      {children}
    </div>
  );
}

export function ProgramGuestCard({
  title,
  body,
  action,
  extra,
}: {
  title: string;
  body: string;
  action: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <ProgramCard title={title}>
      <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-surface-muted">
        <LogIn className="size-5 text-muted-foreground" aria-hidden />
      </span>
      <p className="text-center text-sm text-muted-foreground">{body}</p>
      {action}
      {extra}
    </ProgramCard>
  );
}

export function ProgramBlockedCard({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action: ReactNode;
}) {
  return (
    <ProgramCard title={title}>
      <p className="text-center text-sm text-muted-foreground">{body}</p>
      {action}
    </ProgramCard>
  );
}
