// Four corner brackets, like a camera or document scanner frame.
export default function Viewfinder({ className = "" }: { className?: string }) {
  const corner = "absolute size-6 border-current";
  return (
    <div className={`pointer-events-none ${className}`} aria-hidden>
      <span className={`${corner} top-0 left-0 rounded-tl-md border-t-2 border-l-2`} />
      <span className={`${corner} top-0 right-0 rounded-tr-md border-t-2 border-r-2`} />
      <span className={`${corner} bottom-0 left-0 rounded-bl-md border-b-2 border-l-2`} />
      <span className={`${corner} right-0 bottom-0 rounded-br-md border-r-2 border-b-2`} />
    </div>
  );
}
