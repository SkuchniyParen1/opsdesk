export default function Loading() {
  return (
    <div role="status" className="animate-pulse motion-reduce:animate-none">
      <span className="sr-only">Loading</span>
      <div className="mb-6 h-9 w-44 rounded-md bg-line" />
      <div className="h-96 rounded-lg bg-line/60" />
    </div>
  );
}
