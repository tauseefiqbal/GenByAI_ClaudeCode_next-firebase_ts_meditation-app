import Link from "next/link";
import { Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/display";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="container-page py-20">
      <EmptyState
        icon={Leaf}
        title="There's nothing here"
        action={
          <Button asChild>
            <Link href="/meditations">Browse meditations</Link>
          </Button>
        }
      >
        This page may have moved. Take a breath, then pick up somewhere else.
      </EmptyState>
    </div>
  );
}
