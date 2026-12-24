"use client";

import { useId, useState } from "react";
import { Check, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/display";
import { MEDIA, uploadMedia, type MediaKind } from "@/services/media.service";

export function UploadField({
  label,
  kind,
  folder,
  value,
  error,
  onChange,
  onFile,
}: {
  label: string;
  kind: MediaKind;
  folder: string;
  value: string;
  error?: string;
  onChange: (url: string) => void;
  onFile?: (file: File) => void;
}) {
  const id = useId();
  const [percent, setPercent] = useState<number | null>(null);
  const [problem, setProblem] = useState("");
  const message = problem || error;
  return (
    <div className="rounded-2xl bg-muted p-5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <p id={`${id}-hint`} className="mt-1 text-sm text-muted-foreground">
        {MEDIA[kind].hint}
      </p>
      <input
        id={id}
        type="file"
        accept={MEDIA[kind].types.join(",")}
        disabled={percent !== null}
        aria-describedby={`${id}-hint`}
        aria-invalid={Boolean(message)}
        className="mt-3 block w-full rounded-lg text-sm file:mr-3 file:h-11 file:cursor-pointer file:rounded-full file:border-0 file:bg-primary file:px-5 file:font-semibold file:text-primary-foreground"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setProblem("");
          setPercent(0);
          try {
            const url = await uploadMedia(folder, kind, file, setPercent);
            onChange(url);
            onFile?.(file);
          } catch (cause) {
            setProblem(
              (cause as { code?: string }).code
                ? "The upload didn't finish. Try again."
                : (cause as Error).message,
            );
          } finally {
            setPercent(null);
          }
        }}
      />
      {percent !== null && (
        <div className="mt-3 flex items-center gap-3 text-sm">
          <Upload aria-hidden className="size-4" />
          <ProgressBar value={percent} label={`Uploading ${label}`} className="flex-1" /> {percent}%
        </div>
      )}
      {value && percent === null && (
        <p role="status" className="mt-3 flex items-center gap-2 text-sm">
          <Check aria-hidden className="size-4 text-sage-strong" strokeWidth={3} /> File added{" "}
          <Button variant="link" size="inline" onClick={() => onChange("")}>
            Remove
          </Button>
        </p>
      )}
      {message && (
        <p role="alert" className="mt-2 text-sm font-medium text-destructive">
          {message}
        </p>
      )}
    </div>
  );
}
