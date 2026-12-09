// Sample data for the Pull request screen: one PR followed from the first written file
// to the merge. The app, the people and the e-mail address are made up.

/** The points in the PR's history the screen can show, in order. */
export const prStages = [
  { value: "written", label: "Written" },
  { value: "evidence", label: "QA" },
  { value: "ci", label: "CI" },
  { value: "failed", label: "Failed" },
  { value: "green", label: "Fixed" },
  { value: "review", label: "Reviewed" },
  { value: "approved", label: "Approved" },
  { value: "merged", label: "Merged" },
] as const;

export type PrStage = (typeof prStages)[number]["value"];

/** Whether `stage` is `from` or later. */
export const reached = (stage: PrStage, from: PrStage) =>
  prStages.findIndex((s) => s.value === stage) >= prStages.findIndex((s) => s.value === from);

export const pr = {
  number: 496,
  title: "feat: passkey sign-in for web, iOS and Android",
  base: "main",
  task: "Let customers sign in with a passkey",
  files: 23,
  added: 1204,
  removed: 87,
  captures: 48,
  fix: "5c2e91a",
  followUp: "7d1f0b3",
  approver: "Lena Vogt",
  asker: "Mira Holm",
  email: "ana@example.com",
  app: "Basket",
} as const;

export type CheckState = "queued" | "running" | "passed" | "failed";

export type Check = { name: string; time: string };

/** The required checks; the last one fails once and is fixed. */
export const checks: Check[] = [
  { name: "Lint & typecheck", time: "1m 12s" },
  { name: "Unit tests · web", time: "2m 03s" },
  { name: "Unit tests · iOS", time: "3m 41s" },
  { name: "Unit tests · Android", time: "4m 05s" },
  { name: "E2E passkey flows · Safari 18", time: "2m 47s" },
  { name: "E2E passkey flows · Chrome 129", time: "2m 31s" },
  { name: "Device flows · iOS 18 simulator", time: "5m 10s" },
  { name: "Build & preview deploy", time: "1m 58s" },
  { name: "Device flows · Android 15 emulator", time: "5m 32s" },
];

export type PrFile = {
  path: string;
  /** The path as the list shows it, shortened in the middle. */
  short: string;
  added: number;
  removed: number;
  /** First line number of the hunk and the added lines. */
  start: number;
  lines: string[];
};

export const prFiles: PrFile[] = [
  {
    path: "packages/auth/webauthn.ts",
    short: "packages/auth/webauthn.ts",
    added: 214,
    removed: 12,
    start: 41,
    lines: [
      "export async function verifySignIn(res: AuthResponse) {",
      "  const challenge = await challenges.take(res.id);",
      "  if (!challenge || challenge.expiresAt < now()) {",
      '    throw new SignInError("challenge_expired");',
      "  }",
      "  const key = await passkeys.find(res.credentialId);",
      "  if (!key || key.revokedAt) {",
      '    throw new SignInError("unknown_passkey");',
      "  }",
      "  await verifyAssertion(res, challenge, key);",
      "  await passkeys.touch(key.id, { lastUsedAt: now() });",
      '  return sessions.open(key.userId, { method: "passkey" });',
      "}",
      "",
      "export async function startSignIn(email?: string) {",
      "  const challenge = await challenges.create({ ttl: 120 });",
      "  return { challenge: challenge.value, allowCredentials: [] };",
      "}",
    ],
  },
  {
    path: "packages/auth/session.ts",
    short: "packages/auth/session.ts",
    added: 38,
    removed: 4,
    start: 12,
    lines: [
      'export type SignInMethod = "password" | "email_code" | "passkey";',
      "",
      "export async function open(userId: string, opts: { method: SignInMethod }) {",
      "  const session = await sessions.insert({ userId, method: opts.method });",
      "  await audit.log(userId, `signed_in:${opts.method}`);",
      "  return session;",
      "}",
    ],
  },
  {
    path: "apps/web/src/sign-in/passkey.tsx",
    short: "apps/web/…/sign-in/passkey.tsx",
    added: 168,
    removed: 0,
    start: 1,
    lines: [
      "export function PasskeyButton({ email }: { email?: string }) {",
      "  const signIn = usePasskeySignIn(email);",
      "  return (",
      "    <Stack gap={8}>",
      "      <Button onClick={signIn.start}>Sign in with a passkey</Button>",
      '      <Link to="/sign-in/code">Use email instead</Link>',
      "    </Stack>",
      "  );",
      "}",
    ],
  },
  {
    path: "ios/Basket/Auth/PasskeyView.swift",
    short: "ios/Basket/Auth/PasskeyView.swift",
    added: 196,
    removed: 0,
    start: 1,
    lines: [
      "struct PasskeyView: View {",
      "  @StateObject var model = PasskeyModel()",
      "  var body: some View {",
      '    Button("Sign in with Face ID") { model.signIn() }',
      '    Button("Use email instead") { model.useEmail() }',
      "  }",
      "}",
    ],
  },
  {
    path: "android/app/src/main/kotlin/auth/PasskeySignIn.kt",
    short: "android/…/PasskeySignIn.kt",
    added: 206,
    removed: 21,
    start: 30,
    lines: [
      "suspend fun signIn(activity: Activity): Session {",
      "    credentialManager.awaitProvider(timeout = 3.seconds)",
      "    val request = GetCredentialRequest(listOf(passkeyOption()))",
      "    val result = credentialManager.getCredential(activity, request)",
      "    return api.verifySignIn(result.toAuthResponse())",
      "}",
    ],
  },
  {
    path: "apps/web/src/settings/passkeys.tsx",
    short: "apps/web/…/settings/passkeys.tsx",
    added: 112,
    removed: 0,
    start: 1,
    lines: [
      "export function PasskeyList({ keys }: { keys: Passkey[] }) {",
      "  return keys.map((key) => (",
      "    <Row key={key.id} title={key.device} detail={key.provider}>",
      "      {formatAdded(key.createdAt)}",
      "    </Row>",
      "  ));",
      "}",
    ],
  },
];

export type FixStep = {
  kind: "failed" | "agent" | "push" | "rerun" | "passed";
  text: string;
};

/** What the agents did about the failed check, one line each. */
export const fixThread: FixStep[] = [
  { kind: "failed", text: "failed" },
  {
    kind: "agent",
    text: "reproduced it on the emulator. The app asked for a passkey before Play services finished binding.",
  },
  { kind: "push", text: "wait for the credential provider, then prompt." },
  { kind: "rerun", text: "Re-running Device flows · Android 15" },
  { kind: "passed", text: "Passed in 5m 32s. All 9 checks green." },
];

export type Risk = "High" | "Medium" | "Low";

export type GuideEntry = {
  risk: Risk;
  path: string;
  why: string;
  stat: string;
  /** The reviewer's note on this file. */
  note: string;
};

/** The reviewer's reading order, the riskiest file first. */
export const readingGuide: GuideEntry[] = [
  {
    risk: "High",
    path: "packages/auth/webauthn.ts",
    why: "the only code that verifies anything",
    stat: "+214 −12",
    note: "Challenges are single-use and expire in 2 minutes, so a replayed assertion fails here. Verified against the replay cases in the E2E suite.",
  },
  {
    risk: "Medium",
    path: "android/…/PasskeySignIn.kt",
    why: "cold-start fix from the auto-fix thread",
    stat: "+206 −21",
    note: "The cold-start wait has a 3s timeout; QA covered the slow path on the emulator.",
  },
  {
    risk: "Low",
    path: "apps/web/…/sign-in/passkey.tsx",
    why: "button and fallback link",
    stat: "+168",
    note: "The fallback link reads 'Use email instead' on web and iOS, matching the spec.",
  },
];

/** The lines of webauthn.ts the reviewer's note sits under. */
export const guideSnippet = { start: 42, lines: prFiles[0]!.lines.slice(1, 4) };

export const testResults = `{
  "suite": "auth/passkeys",
  "browsers": ["Safari 18", "Chrome 129"],
  "devices": ["iOS 18", "Android 15"],
  "scenarios": 18,
  "passed": 18,
  "failed": 0,
  "p95_sign_in_ms": 840
}`;
