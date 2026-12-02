"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api/client";

const schema = z
  .object({
    current_password: z.string().min(1, "Required"),
    new_password: z.string().min(10, "At least 10 characters").max(72, "At most 72 characters"),
    confirm: z.string(),
  })
  .refine((v) => v.new_password === v.confirm, { path: ["confirm"], message: "Passwords do not match" });
type Values = z.infer<typeof schema>;

export function AccountForm() {
  const router = useRouter();
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { current_password: "", new_password: "", confirm: "" } });
  const e = form.formState.errors;

  async function onSubmit({ current_password, new_password }: Values) {
    try {
      await api("/auth/change-password", { method: "POST", json: { current_password, new_password } });
      toast.success("Password changed. Please sign in again.");
      router.replace("/admin/login");
    } catch (err) {
      form.setError("current_password", { message: err instanceof ApiError ? err.message : "Failed" });
    }
  }

  const row = (name: keyof Values, label: string, auto: string) => (
    <Field data-invalid={!!e[name]}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <Input id={name} type="password" autoComplete={auto} aria-invalid={!!e[name]} {...form.register(name)} />
      <FieldError errors={[e[name]]} />
    </Field>
  );

  return (
    <Card className="max-w-md">
      <CardHeader>
        <CardTitle>Change password</CardTitle>
        <CardDescription>All existing sessions are signed out afterwards.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            {row("current_password", "Current password", "current-password")}
            {row("new_password", "New password", "new-password")}
            {row("confirm", "Repeat new password", "new-password")}
            <Button type="submit" disabled={form.formState.isSubmitting}>Change password</Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
