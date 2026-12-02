"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Controller, useForm, type FieldValues, type Resolver } from "react-hook-form";
import { toast } from "sonner";

import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { api, ApiError } from "@/lib/api/client";

import { LinksInput, LinesInput, TagsInput, UploadInput } from "./form-fields";
import type { ResourceConfig } from "./resources";

type Row = { id: number; published?: boolean } & Record<string, unknown>;
type Option = { label: string; value: string };

export function ResourceManager({ config }: { config: ResourceConfig }) {
  const reduce = useReducedMotion();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [deleting, setDeleting] = useState<Row | null>(null);
  const [options, setOptions] = useState<Record<string, Option[]>>({});

  const load = useCallback(async () => {
    try {
      setRows(await api<Row[]>(`/admin/${config.resource}`));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not load data");
      setRows([]);
    }
  }, [config.resource]);

  useEffect(() => {
    // Initial load; setState happens after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    for (const f of config.fields) {
      if (f.type === "select" && f.optionsFrom) {
        const { resource, label } = f.optionsFrom;
        api<Row[]>(`/admin/${resource}`)
          .then((list) => setOptions((o) => ({ ...o, [f.name]: list.map((r) => ({ value: String(r.id), label: String(r[label]) })) })))
          .catch(() => toast.error(`Could not load ${resource}`));
      }
    }
  }, [load, config.fields]);

  const filtered = useMemo(() => {
    if (!rows) return null;
    const q = query.trim().toLowerCase();
    const list = q ? rows.filter((r) => config.searchText(r).toLowerCase().includes(q)) : [...rows];
    const g = config.groupField;
    if (g) {
      const order = (options[g] ?? []).map((o) => o.value);
      list.sort((a, b) => order.indexOf(String(a[g])) - order.indexOf(String(b[g])) || Number(a.sort_order) - Number(b.sort_order));
    }
    return list;
  }, [rows, query, config, options]);

  const groupLabel = (row: Row) => {
    const g = config.groupField!;
    return options[g]?.find((o) => o.value === String(row[g]))?.label ?? "…";
  };

  async function togglePublish(row: Row, published: boolean) {
    setRows((rs) => rs?.map((r) => (r.id === row.id ? { ...r, published } : r)) ?? null);
    try {
      await api(`/admin/${config.resource}/${row.id}/publish`, { method: "POST", json: { published } });
      toast.success(`${config.title(row)} ${published ? "published" : "unpublished"}`);
    } catch (err) {
      setRows((rs) => rs?.map((r) => (r.id === row.id ? { ...r, published: !published } : r)) ?? null);
      toast.error(err instanceof ApiError ? err.message : "Could not update");
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    const row = deleting;
    try {
      await api(`/admin/${config.resource}/${row.id}`, { method: "DELETE" });
      setRows((rs) => rs?.filter((r) => r.id !== row.id) ?? null);
      toast.success(`${config.singular} deleted`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Delete failed");
    } finally {
      setDeleting(null);
    }
  }

  const colCount = config.columns.length + (config.publishable ? 2 : 1) + (config.groupField ? 1 : 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h2 className="font-cyber text-xl font-bold uppercase">{config.plural}</h2>
          {config.description && <p className="text-sm text-muted-foreground">{config.description}</p>}
        </div>
        <div className="ml-auto flex gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label={`Search ${config.plural}`} placeholder="Search…" value={query} onChange={(e) => setQuery(e.target.value)} className="w-48 pl-8" />
          </div>
          <Button onClick={() => setEditing("new")}>
            <Plus /> Add {config.singular.toLowerCase()}
          </Button>
        </div>
      </div>

      <Card className="py-0">
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                {config.groupField && <TableHead>Category</TableHead>}
                {config.columns.map((c) => <TableHead key={c.header} className={c.className}>{c.header}</TableHead>)}
                {config.publishable && <TableHead className="w-28">Published</TableHead>}
                <TableHead className="w-24 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered === null &&
                Array.from({ length: 4 }, (_, i) => (
                  <TableRow key={i}><TableCell colSpan={colCount}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                ))}
              {filtered?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={colCount} className="py-10 text-center text-muted-foreground">
                    {query ? "No matches." : `No ${config.plural.toLowerCase()} yet. Click “Add ${config.singular.toLowerCase()}” to create one.`}
                  </TableCell>
                </TableRow>
              )}
              <AnimatePresence initial={false}>
                {filtered?.map((row, i) => (
                  <motion.tr
                    key={row.id}
                    layout={!reduce}
                    initial={reduce ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 10) * 0.02 } }}
                    exit={reduce ? undefined : { opacity: 0, x: -12 }}
                    className="border-b transition-colors hover:bg-muted/50"
                  >
                    {config.groupField && <TableCell className="font-mono text-xs text-neon">./{groupLabel(row)}</TableCell>}
                    {config.columns.map((c) => <TableCell key={c.header} className={c.className}>{c.cell(row)}</TableCell>)}
                    {config.publishable && (
                      <TableCell>
                        <Switch checked={!!row.published} onCheckedChange={(v) => togglePublish(row, v)} aria-label={`Publish ${config.title(row)}`} />
                      </TableCell>
                    )}
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon-sm" aria-label={`Edit ${config.title(row)}`} onClick={() => setEditing(row)}>
                        <Pencil />
                      </Button>
                      <Button variant="ghost" size="icon-sm" aria-label={`Delete ${config.title(row)}`} className="text-destructive hover:text-destructive" onClick={() => setDeleting(row)}>
                        <Trash2 />
                      </Button>
                    </TableCell>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          {editing !== null && (
            <ItemForm
              key={editing === "new" ? "new" : editing.id}
              config={config}
              item={editing === "new" ? null : editing}
              options={options}
              onSaved={(saved, isNew) => {
                setRows((rs) => (isNew ? [...(rs ?? []), saved] : rs?.map((r) => (r.id === saved.id ? saved : r)) ?? null));
                setEditing(null);
              }}
              onCancel={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleting !== null} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this {config.singular.toLowerCase()}?</AlertDialogTitle>
            <AlertDialogDescription>
              “{deleting ? config.title(deleting) : ""}” will be permanently removed from the database and the public portfolio. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ItemForm({ config, item, options, onSaved, onCancel }: {
  config: ResourceConfig;
  item: Row | null;
  options: Record<string, Option[]>;
  onSaved: (row: Row, isNew: boolean) => void;
  onCancel: () => void;
}) {
  const defaults = useMemo(() => {
    const base: Record<string, unknown> = { ...config.defaults };
    if (item) for (const f of config.fields) base[f.name] = item[f.name] ?? config.defaults[f.name];
    if (item && "links" in base && Array.isArray(base.links)) base.links = (base.links as { label: string; url: string }[]).map(({ label, url }) => ({ label, url }));
    return base;
  }, [config, item]);

  const form = useForm<FieldValues>({ resolver: zodResolver(config.schema) as unknown as Resolver<FieldValues>, defaultValues: defaults });
  const errors = form.formState.errors;

  async function onSubmit(values: FieldValues) {
    try {
      const saved = item
        ? await api<Row>(`/admin/${config.resource}/${item.id}`, { method: "PUT", json: values })
        : await api<Row>(`/admin/${config.resource}`, { method: "POST", json: values });
      toast.success(`${config.singular} ${item ? "updated" : "created"}`);
      onSaved(saved, !item);
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [key, msg] of Object.entries(err.fieldErrors)) form.setError(key, { message: msg });
        toast.error(err.message);
      } else toast.error("Save failed");
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit, () => toast.error("Please fix the highlighted fields"))} noValidate>
      <DialogHeader className="mb-4">
        <DialogTitle>{item ? `Edit ${config.singular.toLowerCase()}` : `New ${config.singular.toLowerCase()}`}</DialogTitle>
        <DialogDescription>{item ? config.title(item) : `Add a ${config.singular.toLowerCase()} to your portfolio.`}</DialogDescription>
      </DialogHeader>
      <FieldGroup className="grid gap-4 sm:grid-cols-2">
        {config.fields.map((f) => {
          const err = errors[f.name] as { message?: string } | undefined;
          const id = `field-${f.name}`;
          const wide = f.half ? "" : "sm:col-span-2";
          if (f.type === "switch") {
            return (
              <Field key={f.name} orientation="horizontal" className={wide}>
                <Controller control={form.control} name={f.name} render={({ field }) => (
                  <Switch id={id} checked={!!field.value} onCheckedChange={field.onChange} />
                )} />
                <FieldLabel htmlFor={id}>{f.label}</FieldLabel>
                {f.description && <FieldDescription>{f.description}</FieldDescription>}
              </Field>
            );
          }
          return (
            <Field key={f.name} data-invalid={!!err} className={wide}>
              <FieldLabel htmlFor={id}>{f.label}{f.required && <span className="text-destructive">*</span>}</FieldLabel>
              {f.type === "text" && <Input id={id} placeholder={f.placeholder} aria-invalid={!!err} {...form.register(f.name)} />}
              {f.type === "number" && <Input id={id} type="number" aria-invalid={!!err} {...form.register(f.name, { valueAsNumber: true })} />}
              {f.type === "textarea" && <Textarea id={id} rows={f.rows ?? 4} placeholder={f.placeholder} aria-invalid={!!err} {...form.register(f.name)} />}
              {f.type === "tags" && (
                <Controller control={form.control} name={f.name} render={({ field }) => <TagsInput id={id} value={field.value ?? []} onChange={field.onChange} placeholder={f.placeholder} />} />
              )}
              {f.type === "lines" && (
                <Controller control={form.control} name={f.name} render={({ field }) => <LinesInput id={id} value={field.value ?? []} onChange={field.onChange} rows={f.rows} />} />
              )}
              {(f.type === "image" || f.type === "file") && (
                <Controller control={form.control} name={f.name} render={({ field }) => (
                  <UploadInput id={id} value={field.value ?? null} onChange={field.onChange} kind={f.type === "file" ? "file" : "image"} accept={f.accept} />
                )} />
              )}
              {f.type === "links" && (
                <Controller control={form.control} name={f.name} render={({ field }) => <LinksInput value={field.value ?? []} onChange={field.onChange} />} />
              )}
              {f.type === "select" && (
                <Controller control={form.control} name={f.name} render={({ field }) => {
                  const opts = f.options ?? options[f.name] ?? [];
                  return (
                    <Select
                      items={opts}
                      value={field.value == null ? null : String(field.value)}
                      onValueChange={(v) => field.onChange(f.numeric ? Number(v) : v)}
                    >
                      <SelectTrigger id={id} className="w-full" aria-invalid={!!err}>
                        <SelectValue placeholder="Select…" />
                      </SelectTrigger>
                      <SelectContent>
                        {opts.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  );
                }} />
              )}
              {f.description && <FieldDescription>{f.description}</FieldDescription>}
              <FieldError errors={[err]} />
              {f.type === "links" && <LinkErrors errors={errors[f.name]} />}
            </Field>
          );
        })}
      </FieldGroup>
      <DialogFooter className="mt-6">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? "Saving…" : item ? "Save changes" : "Create"}</Button>
      </DialogFooter>
    </form>
  );
}

function LinkErrors({ errors }: { errors: unknown }) {
  if (!Array.isArray(errors)) return null;
  const msgs = errors.flatMap((e, i) => (e ? Object.values(e as Record<string, { message?: string }>).map((x) => `Link ${i + 1}: ${x?.message}`) : []));
  return msgs.length ? <p role="alert" className="text-sm text-destructive">{msgs.join(" · ")}</p> : null;
}
