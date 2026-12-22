export type Step = 0 | 1 | 2 | 3;

const STEPS = ["Upload", "Align", "Read MRZ", "Verify"];

export default function StepIndicator({ step }: { step: Step }) {
  return (
    <ol className="grid grid-cols-4 gap-2 sm:gap-3" aria-label="Progress">
      {STEPS.map((label, i) => {
        const done = i < step;
        const active = i === step;
        return (
          <li
            key={label}
            className="flex flex-col gap-2"
            aria-current={active ? "step" : undefined}
          >
            <div
              className={`h-0.5 rounded-full transition-colors ${
                done ? "bg-gold-500" : active ? "bg-gold-300" : "bg-white/15"
              }`}
            />
            <span
              className={`truncate text-xs font-medium sm:text-sm ${
                active ? "text-white" : done ? "text-white/70" : "text-white/40"
              }`}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
