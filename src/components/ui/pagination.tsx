import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "./button";

export function Pagination({
  page,
  pages,
  hrefFor,
}: {
  page: number;
  pages: number;
  hrefFor: (page: number) => string;
}) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-12 flex items-center justify-center gap-4">
      {page > 1 && (
        <Button asChild variant="outline">
          <Link href={hrefFor(page - 1)}>
            <ArrowLeft aria-hidden /> Previous
          </Link>
        </Button>
      )}
      <p className="text-sm text-muted-foreground">
        Page {page} of {pages}
      </p>
      {page < pages && (
        <Button asChild variant="outline">
          <Link href={hrefFor(page + 1)}>
            Next <ArrowRight aria-hidden />
          </Link>
        </Button>
      )}
    </nav>
  );
}
