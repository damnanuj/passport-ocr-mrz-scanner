export type Step = 0 | 1 | 2 | 3;

const STEPS = ["Upload", "Align", "Read MRZ", "Verify"];

export default function StepIndicator({ step }: { step: Step }) {
  // The track runs from the centre of the first column to the centre of the last.
  const fill = (step / (STEPS.length - 1)) * 75;

  return (
    <div className="relative">
      <div className="absolute top-4 right-[12.5%] left-[12.5%] h-0.5 -translate-y-1/2 rounded-full bg-white/15" />
      <div
        className="absolute top-4 left-[12.5%] h-0.5 -translate-y-1/2 rounded-full bg-gold-400 transition-[width] duration-500 ease-out"
        style={{ width: `${fill}%` }}
      />

      <ol className="relative grid grid-cols-4" aria-label="Progress">
        {STEPS.map((label, i) => {
          const done = i < step;
          const active = i === step;
          return (
            <li
              key={label}
              className="flex flex-col items-center gap-2"
              aria-current={active ? "step" : undefined}
            >
              <span
                className={`grid size-8 place-items-center rounded-full border-2 text-sm font-semibold transition-colors duration-300 ${
                  done
                    ? "border-gold-400 bg-gold-400 text-ink-950"
                    : active
                      ? "border-gold-400 bg-ink-900 text-gold-300 ring-4 ring-gold-400/20"
                      : "border-white/20 bg-ink-900 text-white/40"
                }`}
              >
                {done ? <CheckIcon /> : i + 1}
              </span>
              <span
                className={`text-center text-xs font-medium sm:text-sm ${
                  active ? "text-white" : done ? "text-white/75" : "text-white/40"
                }`}
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
