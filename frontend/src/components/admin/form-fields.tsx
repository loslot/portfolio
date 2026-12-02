"use client";

import { ImageUp, Loader2, Plus, Trash2, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, uploadFile } from "@/lib/api/client";

/** Chip input: Enter or comma adds a tag. */
export function TagsInput({ value, onChange, placeholder, id }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string; id?: string }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const t = draft.trim().replace(/,$/, "");
    if (t && !value.includes(t)) onChange([...value, t]);
    setDraft("");
  };
  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-input bg-input/30 p-1.5">
      {value.map((t) => (
        <Badge key={t} variant="secondary" className="gap-1">
          {t}
          <button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(value.filter((x) => x !== t))} className="hover:text-destructive">
            <X className="size-3" />
          </button>
        </Badge>
      ))}
      <input
        id={id}
        value={draft}
        placeholder={value.length ? "" : placeholder ?? "Type and press Enter"}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); }
          else if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={add}
        className="min-w-24 flex-1 bg-transparent px-1 py-0.5 text-sm outline-none"
      />
    </div>
  );
}

/** One entry per line (stored as an array). */
export function LinesInput({ value, onChange, id, rows = 4 }: { value: string[]; onChange: (v: string[]) => void; id?: string; rows?: number }) {
  const [text, setText] = useState(value.join("\n"));
  return (
    <Textarea
      id={id}
      rows={rows}
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        onChange(e.target.value.split("\n").map((l) => l.trim()).filter(Boolean));
      }}
    />
  );
}

/** Upload an image (or PDF) to the backend, or type a path / URL. */
export function UploadInput({ value, onChange, id, accept = "image/png,image/jpeg,image/webp,image/gif", kind = "image" }: {
  value: string | null; onChange: (v: string | null) => void; id?: string; accept?: string; kind?: "image" | "file";
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [broken, setBroken] = useState(false);

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) { toast.error("File is larger than 8 MB"); return; }
    setBusy(true);
    try {
      const { url } = await uploadFile(file);
      setBroken(false);
      onChange(url);
      toast.success("File uploaded");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Upload failed");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input id={id} value={value ?? ""} placeholder="/path/in/public or https://…" onChange={(e) => { setBroken(false); onChange(e.target.value || null); }} />
        <Button type="button" variant="outline" onClick={() => fileRef.current?.click()} disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : <ImageUp />} Upload
        </Button>
        {value && (
          <Button type="button" variant="ghost" size="icon" aria-label="Clear" onClick={() => onChange(null)}>
            <X />
          </Button>
        )}
        <input ref={fileRef} type="file" accept={accept} hidden onChange={(e) => onFile(e.target.files?.[0])} />
      </div>
      {value && kind === "image" && (
        <div className="grid h-32 place-items-center overflow-hidden rounded-lg border border-line bg-bg">
          {broken ? (
            <span className="text-xs text-muted-foreground">Preview unavailable</span>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="Preview" className="h-full w-full object-contain" onError={() => setBroken(true)} />
          )}
        </div>
      )}
    </div>
  );
}

export type LinkValue = { label: string; url: string };

export function LinksInput({ value, onChange }: { value: LinkValue[]; onChange: (v: LinkValue[]) => void }) {
  const set = (i: number, patch: Partial<LinkValue>) => onChange(value.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  return (
    <div className="space-y-2">
      {value.map((l, i) => (
        <div key={i} className="flex gap-2">
          <Input aria-label="Link label" placeholder="Label (e.g. Site)" value={l.label} onChange={(e) => set(i, { label: e.target.value })} className="w-32" />
          <Input aria-label="Link URL" placeholder="https://…" value={l.url} onChange={(e) => set(i, { url: e.target.value })} />
          <Button type="button" variant="ghost" size="icon" aria-label="Remove link" onClick={() => onChange(value.filter((_, j) => j !== i))}>
            <Trash2 />
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...value, { label: "", url: "" }])}>
        <Plus /> Add link
      </Button>
    </div>
  );
}
