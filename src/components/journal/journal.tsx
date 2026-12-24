"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BookOpen, CloudOff, PenLine, Pencil, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState, Skeleton } from "@/components/ui/display";
import { Field, Input } from "@/components/ui/form";
import { ConfirmDialog, Dialog } from "@/components/ui/overlays";
import { useAuth } from "@/contexts/auth-context";
import { JOURNAL_PROMPTS, MOODS } from "@/lib/constants";
import {
  deleteEntry,
  listEntries,
  type JournalFilter,
  type JournalPage,
} from "@/services/journal.service";
import type { JournalEntry } from "@/types";
import { EntryForm } from "./entry-form";

const NO_FILTER: JournalFilter = { search: "", from: "", to: "" };
const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "full" });

type Load =
  | { status: "loading" | "error"; page: JournalPage | null }
  | { status: "ready"; page: JournalPage };
type Editing = { entry?: JournalEntry; prompt?: string } | null;

export function Journal({ uid }: { uid: string }) {
  const { user } = useAuth();
  const ready = user?.uid === uid; // Rules need the browser's own sign-in, which loads just after the page.
  const [filter, setFilter] = useState(NO_FILTER);
  const [query, setQuery] = useState(NO_FILTER);
  const [version, setVersion] = useState(0);
  const [load, setLoad] = useState<Load>({ status: "loading", page: null });
  const [editing, setEditing] = useState<Editing>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [prompt] = useState(() => JOURNAL_PROMPTS[new Date().getDate() % JOURNAL_PROMPTS.length]!);
  const request = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(filter), 350);
    return () => clearTimeout(timer);
  }, [filter]);

  useEffect(() => {
    if (!ready) return;
    const id = ++request.current;
    listEntries(uid, query).then(
      (page) => id === request.current && setLoad({ status: "ready", page }),
      () => id === request.current && setLoad((prev) => ({ status: "error", page: prev.page })),
    );
  }, [ready, uid, query, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const filtering = query !== NO_FILTER && Boolean(query.search || query.from || query.to);
  const { page } = load;

  async function more() {
    if (!page?.cursor) return;
    setLoadingMore(true);
    const id = request.current;
    try {
      const next = await listEntries(uid, query, page.cursor);
      if (id === request.current)
        setLoad({
          status: "ready",
          page: { entries: [...page.entries, ...next.entries], cursor: next.cursor },
        });
    } catch {
      toast.error("We couldn't load older entries. Try again.");
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <div className="mt-8">
      <section className="flex flex-wrap items-center justify-between gap-6 rounded-[2rem] bg-lavender p-7 text-lavender-foreground sm:p-9">
        <div>
          <h2 className="text-sm font-semibold">Today&apos;s reflection</h2>
          <p className="heading-display mt-2 text-2xl sm:text-3xl">{prompt}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setEditing({ prompt })}>
            <PenLine /> Answer this
          </Button>
          <Button variant="outline" onClick={() => setEditing({})}>
            New entry
          </Button>
        </div>
      </section>

      <search className="mt-8 grid items-end gap-4 sm:grid-cols-[1fr_auto_auto]">
        <Field label="Search">
          {(p) => (
            <span className="relative block">
              <Search
                aria-hidden
                className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                placeholder="Whole words, such as gratitude"
                className="pl-11"
                value={filter.search}
                onChange={(e) => setFilter({ ...filter, search: e.target.value })}
                {...p}
              />
            </span>
          )}
        </Field>
        <Field label="From">
          {(p) => (
            <Input
              type="date"
              max={filter.to || undefined}
              value={filter.from}
              onChange={(e) => setFilter({ ...filter, from: e.target.value })}
              {...p}
            />
          )}
        </Field>
        <Field label="To">
          {(p) => (
            <Input
              type="date"
              min={filter.from || undefined}
              value={filter.to}
              onChange={(e) => setFilter({ ...filter, to: e.target.value })}
              {...p}
            />
          )}
        </Field>
      </search>

      <div className="mt-8" aria-live="polite" aria-busy={load.status === "loading"}>
        {load.status === "error" && (
          <EmptyState
            icon={CloudOff}
            title="Your journal didn't load"
            action={<Button onClick={reload}>Try again</Button>}
          >
            Check your connection. Your entries are safe.
          </EmptyState>
        )}
        {load.status === "loading" && (
          <div className="space-y-4">
            <span className="sr-only">Loading entries</span>
            <Skeleton className="h-40 rounded-3xl" />
            <Skeleton className="h-40 rounded-3xl" />
          </div>
        )}
        {load.status === "ready" &&
          load.page.entries.length === 0 &&
          (filtering ? (
            <EmptyState
              icon={Search}
              title="No entries match"
              action={
                <Button variant="outline" onClick={() => setFilter(NO_FILTER)}>
                  Clear search
                </Button>
              }
            >
              Search looks for whole words. Try a different word or date.
            </EmptyState>
          ) : (
            <EmptyState
              icon={BookOpen}
              title="Your first page is blank"
              action={<Button onClick={() => setEditing({})}>Write an entry</Button>}
            >
              A sentence is plenty.
            </EmptyState>
          ))}
        {load.status === "ready" && load.page.entries.length > 0 && (
          <ul className="space-y-5">
            {load.page.entries.map((e) => (
              <li key={e.id}>
                <article className="rounded-3xl border bg-card p-6 sm:p-7">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm text-muted-foreground">
                        <time dateTime={e.createdAt}>
                          {dateFormat.format(new Date(e.createdAt))}
                        </time>
                      </p>
                      <h2 className="heading-display mt-1 text-2xl break-words">{e.title}</h2>
                    </div>
                    <div className="flex shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${e.title}`}
                        onClick={() => setEditing({ entry: e })}
                      >
                        <Pencil />
                      </Button>
                      <ConfirmDialog
                        trigger={
                          <Button variant="ghost" size="icon" aria-label={`Delete ${e.title}`}>
                            <Trash2 />
                          </Button>
                        }
                        title="Delete this entry?"
                        description="It will be gone for good. This can't be undone."
                        confirmLabel="Delete entry"
                        onConfirm={async () => {
                          try {
                            await deleteEntry(uid, e.id);
                            toast.success("Entry deleted.");
                            reload();
                          } catch {
                            toast.error("That entry wasn't deleted. Try again.");
                          }
                        }}
                      />
                    </div>
                  </div>
                  <p className="mt-4 max-w-prose leading-relaxed break-words whitespace-pre-wrap">
                    {e.content}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Badge tone="lavender">
                      <span aria-hidden>{MOODS[e.mood].emoji}</span> {MOODS[e.mood].label}
                    </Badge>
                    {e.tags.map((t) => (
                      <Badge key={t} tone="outline">
                        #{t}
                      </Badge>
                    ))}
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
        {load.status === "ready" && load.page.cursor && (
          <div className="mt-8 text-center">
            <Button variant="outline" disabled={loadingMore} onClick={more}>
              {loadingMore ? "Loading…" : "Older entries"}
            </Button>
          </div>
        )}
      </div>

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title={editing?.entry ? "Edit entry" : "New entry"}
        className="max-w-2xl"
      >
        {editing && (
          <EntryForm
            uid={uid}
            {...editing}
            onSaved={() => {
              setEditing(null);
              reload();
            }}
          />
        )}
      </Dialog>
    </div>
  );
}
