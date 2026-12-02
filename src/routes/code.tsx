import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";
import { CodeBlock } from "@/ui/code-block";

export const Route = createFileRoute("/code")({ component: CodePage });

const startup = `# Runs once when the environment starts
export JAVA_HOME=/opt/jdk-21
npm ci --no-audit && ./gradlew assemble
if [ -f .env.example ]; then cp .env.example .env; fi
echo "ready"`;

const webhook = `{
  "task": "Fix discount rounding",
  "status": "done",
  "credits": 1.4,
  "pullRequest": null
}`;

const kotlin = `fun apply(price: BigDecimal): BigDecimal {
    val cut = price.multiply(BigDecimal(percent))
        .divide(BigDecimal(100), 2, RoundingMode.HALF_UP)
    // Round to cents like the checkout service
    return (price - cut).setScale(2, RoundingMode.HALF_UP)
}`;

function CodePage() {
  return (
    <Page title="Code block">
      <Section title="Startup script, with a title and line numbers">
        <CodeBlock
          code={startup}
          language="bash"
          title="startup.sh"
          lineNumbers
          className="w-full"
        />
      </Section>
      <Section title="Webhook payload and a snippet from the agent's answer">
        <div className="grid w-full gap-3">
          <CodeBlock code={webhook} language="json" title="POST /air/notify" />
          <CodeBlock code={kotlin} language="kotlin" />
        </div>
      </Section>
    </Page>
  );
}
