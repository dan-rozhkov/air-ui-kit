import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Page, Section } from "@/catalog/section";
import { Button } from "@/ui/button";
import { Terminal } from "@/ui/terminal";

export const Route = createFileRoute("/terminal")({ component: TerminalPage });

const E = "\x1b";
const output = [
  `${E}[2m$ ./gradlew test${E}[0m`,
  "> Task :compileKotlin",
  "> Task :compileTestKotlin",
  "> Task :test",
  "",
  `CartControllerTest > adds an item to the cart ${E}[32mPASSED${E}[0m`,
  `CartControllerTest > removes an item ${E}[32mPASSED${E}[0m`,
  `CartServiceTest > totals the cart ${E}[32mPASSED${E}[0m`,
  `DiscountTest > rounds half up to cents ${E}[31mFAILED${E}[0m`,
  `    ${E}[31morg.opentest4j.AssertionFailedError: expected: <89.99> but was: <89.98>${E}[0m`,
  `        at shop.cart.DiscountTest.rounds half up to cents(DiscountTest.kt:11)`,
  `OrderTest > paginates orders ${E}[32mPASSED${E}[0m`,
  `OrderTest > sorts by date ${E}[32mPASSED${E}[0m`,
  "",
  `${E}[1m14 tests completed, ${E}[31m1 failed${E}[0m`,
  `${E}[33mFAILURE: Build failed with an exception.${E}[0m`,
  `${E}[36m* Try:${E}[0m Run with --info for more output.`,
  "",
  `${E}[1;31mBUILD FAILED${E}[0m in 23s`,
];

function TerminalPage() {
  const [lines, setLines] = useState<string[]>(output);
  const [streaming, setStreaming] = useState(false);

  // Streams the same run again, a line every 150 ms, to show the view following it.
  useEffect(() => {
    if (!streaming) return;
    let i = 0;
    const t = setInterval(() => {
      const line = output[i++];
      if (line === undefined) {
        clearInterval(t);
        setStreaming(false);
        return;
      }
      setLines((all) => [...all, line]);
    }, 150);
    return () => clearInterval(t);
  }, [streaming]);

  return (
    <Page title="Terminal">
      <Section title="Tool output with ANSI colours: follows new lines until you scroll up">
        <div className="grid w-full gap-3">
          <div>
            <Button
              onClick={() => {
                setLines([]);
                setStreaming(true);
              }}
              disabled={streaming}
            >
              {streaming ? "Running…" : "Run tests again"}
            </Button>
          </div>
          <Terminal
            aria-label="Terminal output"
            lines={lines}
            prompt={streaming ? undefined : "~/shop-api (fix/discount) $"}
            className="h-72"
          />
        </div>
      </Section>
    </Page>
  );
}
