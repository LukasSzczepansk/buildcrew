import Link from "next/link";
import { Plus } from "lucide-react";
export function Shell({
  children,
  name,
  title,
  action,
  en,
  error,
}: {
  children: React.ReactNode;
  name: string;
  title: string;
  action: string;
  en: boolean;
  error?: string;
}) {
  const link = "/" + name.toLowerCase();
  return (
    <div className="m14">
      <header className="m14-head">
        <h1>{name}</h1>
        <Link className="m14-primary" href={link + "?tab=new"}>
          <Plus size={17} />
          {action}
        </Link>
      </header>
      {title && (
        <Link className="m14-back" href={link}>
          ← {title}
        </Link>
      )}
      {error && (
        <p role="alert" className="m14-panel mb-4">
          {error === "rate"
            ? en
              ? "Try again later."
              : "Spróbuj ponownie później."
            : error === "image"
              ? en
                ? "Use a JPG, PNG or WebP, 100 px minimum per side, up to 4 MB."
                : "Wybierz JPG, PNG lub WebP do 4 MB, minimum 100 px na bok."
              : error === "changed"
                ? en
                  ? "This action is no longer available."
                  : "Ta akcja nie jest już dostępna. Sprawdź bieżący status."
                : en
                  ? "Check the form."
                  : "Sprawdź dane formularza."}
        </p>
      )}
      {children}
    </div>
  );
}
export function Hidden({ op, id }: { op: string; id: string }) {
  return (
    <>
      <input type="hidden" name="op" value={op} />
      <input type="hidden" name="id" value={id} />
    </>
  );
}
