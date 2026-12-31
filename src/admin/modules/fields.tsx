import { useState } from "react";
import { X } from "lucide-react";
import { Input, Textarea } from "../ui/Input";
import { Select, type SelectOption } from "../ui/Select";
import { Switch } from "../ui/Toggles";
import { Button } from "../ui/Button";
import { FormField, type FieldRenderProps } from "../cms/forms/Form";
import { FileUploader, ImageUploader } from "../cms/Uploaders";
import type { MediaAsset } from "../../cms/media/upload";

export type { Field, FieldKind, Row, Values } from "./schema";
import type { Field } from "./schema";

/* ------------------------------------------------------------- controls */
function Tags({ f, field }: { f: Field; field: FieldRenderProps }) {
  const [draft, setDraft] = useState("");
  const list = (field.value as string[]) ?? [];
  const add = () => {
    const parts = draft.split(",").map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return;
    const next = [...list];
    for (const p of parts) if (!next.some((x) => x.toLowerCase() === p.toLowerCase())) next.push(p);
    field.onChange(next);
    setDraft("");
  };
  return (
    <div>
      {list.length > 0 && (
        <ul className="mb-2 flex list-none flex-wrap gap-1.5 p-0">
          {list.map((t) => (
            <li key={t} className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 py-0.5 pl-2 pr-0.5 text-xs">
              {t}
              <button
                type="button"
                aria-label={`Remove ${t}`}
                className="rounded-sm p-1 text-zinc-600 hover:bg-zinc-200"
                onClick={() => field.onChange(list.filter((x) => x !== t))}
              >
                <X aria-hidden className="h-3 w-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex min-w-0 gap-2">
        <Input
          id={field.id}
          className="min-w-0 flex-1"
          value={draft}
          placeholder={f.placeholder ?? "Type a name, press Enter"}
          aria-describedby={field.inputProps["aria-describedby"]}
          disabled={field.disabled}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          onBlur={add}
        />
        <Button onClick={add} disabled={field.disabled || !draft.trim()}>
          Add
        </Button>
      </div>
    </div>
  );
}

export function FieldControl({ f, options }: { f: Field; options?: SelectOption[] }) {
  return (
    <FormField name={f.name} label={f.label} description={f.help} required={f.required} className={f.wide || f.kind === "textarea" || f.kind === "image" || f.kind === "file" || f.kind === "tags" ? "sm:col-span-2" : undefined}>
      {(field) => {
        switch (f.kind) {
          case "textarea":
            return <Textarea rows={f.rows ?? 4} placeholder={f.placeholder} {...field.inputProps} />;
          case "switch":
            return (
              <div className="flex items-center gap-2">
                <Switch id={field.id} checked={Boolean(field.value)} onCheckedChange={(v) => field.onChange(v)} disabled={field.disabled} aria-describedby={field.inputProps["aria-describedby"]} />
                <span className="text-[13px] text-zinc-700">{field.value ? "Yes" : "No"}</span>
              </div>
            );
          case "select":
            return (
              <Select
                id={field.id}
                value={String(field.value ?? "")}
                onValueChange={(v) => field.onChange(v)}
                options={options ?? f.options ?? []}
                placeholder={f.placeholder ?? "Select…"}
                disabled={field.disabled}
                invalid={field.invalid}
                aria-describedby={field.inputProps["aria-describedby"]}
              />
            );
          case "image":
            return <ImageUploader label={f.label} value={(field.value as MediaAsset | null) ?? null} onChange={(a) => field.onChange(a)} disabled={field.disabled} />;
          case "file":
            return <FileUploader label={f.label} kinds={["pdf"]} value={(field.value as MediaAsset | null) ?? null} onChange={(a) => field.onChange(a)} disabled={field.disabled} />;
          case "tags":
            return <Tags f={f} field={field} />;
          case "date":
            return <Input type="date" {...field.inputProps} />;
          case "url":
            return <Input type="url" inputMode="url" placeholder={f.placeholder ?? "https://"} {...field.inputProps} />;
          default:
            return <Input placeholder={f.placeholder} inputMode={f.inputMode} {...field.inputProps} />;
        }
      }}
    </FormField>
  );
}
