import StepIndicator, { type Step } from "./StepIndicator";

export default function AppHeader({ step }: { step: Step }) {
  return (
    <header className="guilloche-dark text-white">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 pt-8 pb-6">
        <div className="flex items-center gap-4">
          <Emblem />
          <h1 className="font-serif text-3xl leading-tight tracking-tight sm:text-4xl">
            Passport MRZ Scanner
          </h1>
        </div>

        <StepIndicator step={step} />
      </div>
      <div className="h-1 bg-gradient-to-r from-gold-600 via-gold-400 to-gold-600" />
    </header>
  );
}

// Electronic passport style emblem: globe inside a gold ring.
function Emblem() {
  return (
    <svg
      width="52"
      height="52"
      viewBox="0 0 52 52"
      aria-hidden
      className="shrink-0"
    >
      <circle
        cx="26"
        cy="26"
        r="24"
        fill="none"
        stroke="var(--color-gold-500)"
        strokeWidth="1.5"
      />
      <circle
        cx="26"
        cy="26"
        r="20"
        fill="none"
        stroke="var(--color-gold-400)"
        strokeOpacity="0.5"
        strokeDasharray="1 2.5"
      />
      <circle
        cx="26"
        cy="26"
        r="12"
        fill="none"
        stroke="var(--color-gold-400)"
        strokeWidth="1.4"
      />
      <ellipse
        cx="26"
        cy="26"
        rx="5.5"
        ry="12"
        fill="none"
        stroke="var(--color-gold-400)"
        strokeWidth="1.2"
      />
      <path
        d="M14 26h24M16 20h20M16 32h20"
        stroke="var(--color-gold-400)"
        strokeWidth="1.2"
      />
    </svg>
  );
}
