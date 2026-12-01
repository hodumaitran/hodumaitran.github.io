import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card } from "../ui/Card";
import { notify } from "../ui/toast";
import { ErrorState, LoadingSkeleton } from "../cms/States";
import { Form, FormActions, FormSection } from "../cms/forms/Form";
import { useZodForm } from "../cms/forms/useZodForm";
import { FieldControl } from "./fields";
import { buildSchema, toDbRow, toFormValues, type Field, type Row, type Values } from "./schema";
import { check, db, loadMedia } from "../../cms/content/db";

interface Props {
  /** one-row table (profiles, about_sections) */
  table: "profiles" | "about_sections";
  title: string;
  description?: string;
  fields: Field[];
  mediaColumns?: Record<string, string>;
}

/** Edits the single row of a one-row table. */
export function SingletonForm({ table, title, description, fields, mediaColumns = {} }: Props) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["content", table],
    queryFn: async () => {
      const row = check(await db().from(table).select("*").eq("id", true).maybeSingle()) as unknown as Row | null;
      const media = await loadMedia(Object.values(mediaColumns).map((c) => row?.[c] as string | null));
      return { row, media };
    },
  });

  if (q.isLoading) return <LoadingSkeleton variant="form" rows={5} label={`Loading ${title}`} />;
  if (q.isError) return <ErrorState title={`Could not load ${title}`} message={(q.error as Error).message} onRetry={() => void q.refetch()} />;

  return (
    <Inner
      key={String(q.dataUpdatedAt)}
      {...{ table, title, description, fields, mediaColumns }}
      row={q.data!.row}
      media={q.data!.media}
      onSaved={async () => {
        await Promise.all([qc.invalidateQueries({ queryKey: ["content", table] }), qc.invalidateQueries({ queryKey: ["dashboard"] })]);
        notify.success(`${title} saved`);
      }}
    />
  );
}

function Inner({ table, title, description, fields, mediaColumns = {}, row, media, onSaved }: Props & { row: Row | null; media: Awaited<ReturnType<typeof loadMedia>>; onSaved: () => Promise<void> }) {
  const schema = useMemo(() => buildSchema(fields), [fields]);
  const form = useZodForm(schema, toFormValues(fields, row, media, mediaColumns, {}));
  const save = async (values: Values) => {
    check(await db().from(table).upsert({ id: true, ...toDbRow(fields, values, mediaColumns) } as never));
    await onSaved();
  };
  return (
    <Card className="mb-5 p-4">
      <Form form={form} onSubmit={save} guardNavigation={false}>
        <FormSection title={title} description={description} columns={2}>
          {fields.map((f) => (
            <FieldControl key={f.name} f={f} />
          ))}
        </FormSection>
        <FormActions sticky={false} />
      </Form>
    </Card>
  );
}
