import type { ReactNode } from "react";
import { pr } from "@/catalog/pull-request";
import { cn } from "@/ui/cn";

// The QA captures of the Pull request screen, drawn: five screens of Basket, the made-up
// shop the PR belongs to. They stand for screenshots, so they keep the app's own colours
// in both themes and scale like a picture.

const ink = "#1c1d21";
const quiet = "#6d717c";
const line = "#e1e3e8";
const wash = "#f3f4f6";
const brand = "#0f7a5a";
const brandWash = "#dff2ea";

type Anchor = "start" | "middle" | "end";

function T({
  x,
  y,
  size = 10,
  weight = 400,
  fill = ink,
  anchor = "start",
  children,
}: {
  x: number;
  y: number;
  size?: number;
  weight?: number;
  fill?: string;
  anchor?: Anchor;
  children: ReactNode;
}) {
  return (
    <text x={x} y={y} fontSize={size} fontWeight={weight} fill={fill} textAnchor={anchor}>
      {children}
    </text>
  );
}

/** A wide button of the app. */
function Action({ y, label, filled = true }: { y: number; label: string; filled?: boolean }) {
  return (
    <>
      <rect
        x={20}
        y={y}
        width={200}
        height={36}
        rx={10}
        fill={filled ? brand : "#fff"}
        stroke={filled ? brand : line}
      />
      <T x={120} y={y + 22} size={11} weight={600} fill={filled ? "#fff" : ink} anchor="middle">
        {label}
      </T>
    </>
  );
}

/** Basket's mark: a small basket with its handle. */
function Mark({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect width={24} height={24} rx={7} fill={brand} />
      <path
        d="M8.5 11 12 6l3.5 5M6 11h12l-1.5 7h-9z"
        fill="none"
        stroke="#fff"
        strokeWidth={1.6}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </g>
  );
}

/** A phone's screen with its status bar, as tall as its tile allows. */
function Phone({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="0 0 240 520"
      className="absolute top-3 left-1/2 h-[calc(100%-1.5rem)] -translate-x-1/2 rounded-[10px] border border-popup-border"
    >
      <rect width={240} height={520} fill="#fff" />
      {children}
      <T x={24} y={21} weight={600}>
        9:41
      </T>
      <g fill={ink}>
        <rect x={186} y={17} width={2.5} height={4} rx={1} />
        <rect x={190} y={15} width={2.5} height={6} rx={1} />
        <rect x={194} y={13} width={2.5} height={8} rx={1} />
        <rect x={202} y={13} width={16} height={8} rx={2.5} />
      </g>
      <rect x={80} y={508} width={80} height={4} rx={2} fill={ink} />
    </svg>
  );
}

/** The sign-in screen: the page under the Face ID sheet. */
function SignIn() {
  return (
    <>
      <Mark x={100} y={74} scale={1.7} />
      <T x={120} y={144} size={17} weight={600} anchor="middle">
        Sign in to {pr.app}
      </T>
      <T x={120} y={162} fill={quiet} anchor="middle">
        {pr.email}
      </T>
      <Action y={186} label="Sign in with a passkey" />
      <T x={120} y={244} size={11} weight={500} fill={brand} anchor="middle">
        Use email instead
      </T>
    </>
  );
}

export function FaceIdCapture() {
  return (
    <Phone label="System sheet asking to use Face ID to sign in with a passkey">
      <SignIn />
      <rect width={240} height={520} fill="#000" opacity={0.4} />
      <path d="M0 304a16 16 0 0 1 16-16h208a16 16 0 0 1 16 16v216H0z" fill="#fff" />
      <T x={20} y={314} size={11} weight={600}>
        Sign in
      </T>
      <g fill="none" stroke={brand} strokeWidth={2.5} strokeLinecap="round">
        <path d="M100 346v-6a6 6 0 0 1 6-6h6M128 334h6a6 6 0 0 1 6 6v6M140 362v6a6 6 0 0 1-6 6h-6M112 374h-6a6 6 0 0 1-6-6v-6" />
        <path d="M112 348v3M128 348v3M120 347v8h-2M112 361q8 6 16 0" />
      </g>
      <T x={120} y={402} size={13} weight={600} anchor="middle">
        Use Face ID to sign in?
      </T>
      <T x={120} y={420} fill={quiet} anchor="middle">
        You will be signed in to {pr.app}
      </T>
      <T x={120} y={434} fill={quiet} anchor="middle">
        with the passkey for {pr.email}
      </T>
      <Action y={452} label="Continue" />
    </Phone>
  );
}

export function PasskeySavedCapture() {
  return (
    <Phone label="Screen confirming that the new passkey is saved">
      <circle cx={120} cy={136} r={30} fill={brandWash} />
      <path
        d="m107 137 9 9 17-19"
        fill="none"
        stroke={brand}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <T x={120} y={198} size={17} weight={600} anchor="middle">
        Passkey saved
      </T>
      <T x={120} y={218} fill={quiet} anchor="middle">
        Next time, sign in to {pr.app} with
      </T>
      <T x={120} y={232} fill={quiet} anchor="middle">
        your face. No password needed.
      </T>
      <rect x={20} y={256} width={200} height={52} rx={10} fill={wash} />
      <rect x={34} y={268} width={16} height={28} rx={3.5} fill="none" stroke={ink} />
      <T x={62} y={279} size={11} weight={600}>
        This phone
      </T>
      <T x={62} y={294} fill={quiet}>
        {pr.email} · Just now
      </T>
      <Action y={420} label="Done" />
      <T x={120} y={478} size={11} weight={500} fill={brand} anchor="middle">
        Manage passkeys
      </T>
    </Phone>
  );
}

export function EmailCodeCapture() {
  const code = ["4", "1", "7", "", "", ""];
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"];
  return (
    <Phone label="Screen asking for the code sent by email">
      <path d="m26 52-6 6 6 6" fill="none" stroke={ink} strokeWidth={1.6} strokeLinecap="round" />
      <T x={20} y={98} size={17} weight={600}>
        Check your email
      </T>
      <T x={20} y={118} fill={quiet}>
        Enter the code we sent to {pr.email}
      </T>
      {code.map((digit, i) => (
        <g key={i}>
          <rect
            x={20 + i * 34}
            y={136}
            width={29}
            height={38}
            rx={7}
            fill="#fff"
            stroke={i === 3 ? brand : line}
            strokeWidth={i === 3 ? 2 : 1}
          />
          <T x={34.5 + i * 34} y={161} size={16} weight={600} anchor="middle">
            {digit}
          </T>
        </g>
      ))}
      <T x={20} y={200} fill={quiet}>
        New code in 0:24
      </T>
      <rect y={308} width={240} height={212} fill={line} />
      {keys.map((key, i) => {
        const x = 8 + (i % 3) * 76;
        const y = 318 + Math.floor(i / 3) * 44;
        return key ? (
          <g key={i}>
            <rect x={x} y={y} width={72} height={38} rx={6} fill={key === "⌫" ? line : "#fff"} />
            <T x={x + 36} y={y + 25} size={16} anchor="middle">
              {key}
            </T>
          </g>
        ) : null;
      })}
    </Phone>
  );
}

/** The shop after a sign-in: the tile that stands for the rest of the captures. */
export function ShopCapture() {
  const goods = [
    { name: "Olive oil", price: "€9.40", fill: "#e9edc9" },
    { name: "Sourdough", price: "€4.20", fill: "#f3e0c7" },
    { name: "Tomatoes", price: "€3.10", fill: "#f8d5cf" },
    { name: "Blueberries", price: "€5.60", fill: "#d9def5" },
  ];
  return (
    <Phone label="Shop home after signing in">
      <Mark x={20} y={44} />
      <T x={52} y={61} size={13} weight={600}>
        {pr.app}
      </T>
      <T x={20} y={104} size={17} weight={600}>
        Welcome back, Ana
      </T>
      <rect x={20} y={118} width={200} height={32} rx={10} fill={wash} />
      <T x={32} y={138} fill={quiet}>
        Search the shop
      </T>
      {goods.map((item, i) => {
        const x = 20 + (i % 2) * 104;
        const y = 186 + Math.floor(i / 2) * 146;
        return (
          <g key={item.name}>
            <rect x={x} y={y} width={96} height={96} rx={10} fill={item.fill} />
            <T x={x} y={y + 112} size={11} weight={500}>
              {item.name}
            </T>
            <T x={x} y={y + 126} fill={quiet}>
              {item.price}
            </T>
          </g>
        );
      })}
    </Phone>
  );
}

/** The web account settings, wide like a browser window. */
export function PasskeySettingsCapture({ className }: { className?: string }) {
  const nav = ["Profile", "Orders", "Addresses", "Sign-in"];
  const keys = [
    { name: "Ana's phone", detail: "iOS 18 · Added today" },
    { name: "Work laptop", detail: "Safari 18 · Added 12 Dec" },
    { name: "Kitchen tablet", detail: "Android 15 · Added 3 Dec" },
  ];
  return (
    <svg
      role="img"
      aria-label="Account settings page listing a passkey for each device"
      viewBox="0 0 480 350"
      className={cn("rounded-sm border border-popup-border", className)}
    >
      <rect width={480} height={350} fill="#fff" />
      <Mark x={20} y={12} />
      <T x={52} y={29} size={13} weight={600}>
        {pr.app}
      </T>
      <T x={460} y={28} fill={quiet} anchor="end">
        {pr.email}
      </T>
      <path d="M0 48h480" stroke={line} />
      {nav.map((item, i) => (
        <g key={item}>
          {item === "Sign-in" ? (
            <rect x={12} y={64 + i * 28} width={104} height={24} rx={6} fill={brandWash} />
          ) : null}
          <T
            x={22}
            y={80 + i * 28}
            size={11}
            weight={item === "Sign-in" ? 600 : 400}
            fill={item === "Sign-in" ? brand : ink}
          >
            {item}
          </T>
        </g>
      ))}
      <T x={144} y={84} size={17} weight={600}>
        Passkeys
      </T>
      <T x={144} y={102} fill={quiet}>
        Sign in with your face, your fingerprint or a screen lock.
      </T>
      <rect x={144} y={118} width={316} height={156} rx={10} fill="none" stroke={line} />
      {keys.map((key, i) => (
        <g key={key.name}>
          {i > 0 ? <path d={`M144 ${118 + i * 52}h316`} stroke={line} /> : null}
          <circle cx={170} cy={144 + i * 52} r={12} fill={brandWash} />
          <path
            d={`M166 ${144 + i * 52}a3 3 0 1 0 0-.01M169 ${144 + i * 52}h8v3M174 ${144 + i * 52}v2.5`}
            transform="translate(-2 0)"
            fill="none"
            stroke={brand}
            strokeWidth={1.5}
            strokeLinecap="round"
          />
          <T x={194} y={141 + i * 52} size={11} weight={600}>
            {key.name}
          </T>
          <T x={194} y={155 + i * 52} fill={quiet}>
            {key.detail}
          </T>
          <T x={446} y={148 + i * 52} fill={brand} weight={500} anchor="end">
            Remove
          </T>
        </g>
      ))}
      <rect x={144} y={290} width={108} height={30} rx={8} fill={brand} />
      <T x={198} y={309} size={11} weight={600} fill="#fff" anchor="middle">
        Add a passkey
      </T>
    </svg>
  );
}
