import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";
import { KeyValueEditor } from "@/ui/key-value";

export const Route = createFileRoute("/env")({ component: EnvPage });

function EnvPage() {
  return (
    <Page title="Variables editor">
      <Section title="Environment variables and secrets: the lock hides a value, a repeated name is an error">
        <KeyValueEditor
          aria-label="Environment variables"
          className="w-full max-w-2xl"
          defaultValue={[
            { key: "NODE_ENV", value: "test" },
            { key: "DATABASE_URL", value: "postgres://shop:shop@db:5432/shop", secret: true },
            { key: "SENTRY_DSN", value: "https://4f1c@o771.ingest.sentry.io/42", secret: true },
            { key: "NODE_ENV", value: "production" },
          ]}
        />
      </Section>
    </Page>
  );
}
