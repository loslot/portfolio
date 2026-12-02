"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { api, ApiError } from "@/lib/api/client";
import type { Profile } from "@/lib/api/types";

import { LinesInput, UploadInput } from "./form-fields";

const ASSET_RE = /^(https?:\/\/[^\s<>"']+|\/(?!\/)[^\s<>"']*)$/i;
const asset = z.string().trim().max(500).regex(ASSET_RE, "Use an uploaded file, a /path or an http(s) URL").or(z.literal("")).nullable().transform((v) => v || null);
const req = (max: number) => z.string().trim().min(1, "Required").max(max, `Max ${max} characters`);

const schema = z.object({
  name: req(120),
  site_title: req(160),
  meta_description: req(500),
  roles: z.array(z.string().max(2000)).max(50),
  intro: req(2000),
  about: req(5000),
  focus_items: z.array(z.string().max(2000)).max(50),
  photo_url: asset,
  cv_url: asset,
  cv_filename: z.string().trim().max(160).nullable().transform((v) => v || null),
  email: z.email("Enter a valid email").or(z.literal("")).nullable().transform((v) => v || null),
  timeline_title: req(160),
});
type Values = z.input<typeof schema>;

export function ProfileForm() {
  const [loaded, setLoaded] = useState(false);
  const form = useForm<Values>({ resolver: zodResolver(schema) });
  const e = form.formState.errors;

  useEffect(() => {
    api<Profile>("/admin/profile")
      .then((p) => {
        const { updated_at: _ignored, ...rest } = p;
        void _ignored;
        form.reset({ ...rest, cv_filename: rest.cv_filename ?? "", email: rest.email ?? "" });
        setLoaded(true);
      })
      .catch((err) => toast.error(err instanceof ApiError ? err.message : "Could not load profile"));
  }, [form]);

  async function onSubmit(values: Values) {
    try {
      await api("/admin/profile", { method: "PUT", json: schema.parse(values) });
      toast.success("Profile saved");
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [k, msg] of Object.entries(err.fieldErrors)) form.setError(k as keyof Values, { message: msg });
        toast.error(err.message);
      } else toast.error("Save failed");
    }
  }

  if (!loaded) return <Skeleton className="h-96 w-full max-w-3xl" />;

  const text = (name: keyof Values, label: string, opts: { area?: boolean; rows?: number; desc?: string; half?: boolean } = {}) => (
    <Field data-invalid={!!e[name]} className={opts.half ? "" : "sm:col-span-2"}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      {opts.area
        ? <Textarea id={name} rows={opts.rows ?? 3} aria-invalid={!!e[name]} {...form.register(name)} />
        : <Input id={name} aria-invalid={!!e[name]} {...form.register(name)} />}
      {opts.desc && <FieldDescription>{opts.desc}</FieldDescription>}
      <FieldError errors={[e[name] as { message?: string }]} />
    </Field>
  );

  return (
    <form onSubmit={form.handleSubmit(onSubmit, () => toast.error("Please fix the highlighted fields"))} noValidate className="max-w-3xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Hero & SEO</CardTitle>
          <CardDescription>Your name, rotating roles and introduction.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup className="grid gap-4 sm:grid-cols-2">
            {text("name", "Name", { half: true })}
            {text("site_title", "Browser tab title", { half: true })}
            {text("meta_description", "Search description", { area: true, rows: 2 })}
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="roles">Roles (typed animation)</FieldLabel>
              <Controller control={form.control} name="roles" render={({ field }) => <LinesInput id="roles" value={field.value ?? []} onChange={field.onChange} rows={3} />} />
              <FieldDescription>One per line.</FieldDescription>
            </Field>
            {text("intro", "Introduction", { area: true })}
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="photo_url">Profile photo</FieldLabel>
              <Controller control={form.control} name="photo_url" render={({ field }) => <UploadInput id="photo_url" value={field.value ?? null} onChange={field.onChange} />} />
              <FieldError errors={[e.photo_url]} />
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>About</CardTitle></CardHeader>
        <CardContent>
          <FieldGroup className="grid gap-4 sm:grid-cols-2">
            {text("about", "whoami", { area: true, rows: 4, desc: "Wrap a phrase in [[double brackets]] to highlight it in green." })}
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="focus_items">focus.txt</FieldLabel>
              <Controller control={form.control} name="focus_items" render={({ field }) => <LinesInput id="focus_items" value={field.value ?? []} onChange={field.onChange} rows={5} />} />
              <FieldDescription>One item per line.</FieldDescription>
            </Field>
            {text("timeline_title", "Timeline heading", { half: true })}
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Contact & CV</CardTitle></CardHeader>
        <CardContent>
          <FieldGroup className="grid gap-4 sm:grid-cols-2">
            {text("email", "Email", { half: true })}
            {text("cv_filename", "CV download file name", { half: true })}
            <Field className="sm:col-span-2" data-invalid={!!e.cv_url}>
              <FieldLabel htmlFor="cv_url">CV file</FieldLabel>
              <Controller control={form.control} name="cv_url" render={({ field }) => (
                <UploadInput id="cv_url" value={field.value ?? null} onChange={field.onChange} kind="file" accept="application/pdf" />
              )} />
              <FieldDescription>Upload a PDF, or keep /cv.pdf and place the file in frontend/public.</FieldDescription>
              <FieldError errors={[e.cv_url]} />
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? "Saving…" : "Save profile"}</Button>
      </div>
    </form>
  );
}
