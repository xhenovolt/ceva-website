/** Shows at once after a click, so that a slow connection never looks like a dead button. */
export default function Loading() {
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">Loading…</span>
      <div className="adm-bone h-10 w-64 max-w-full" />
      <div className="adm-shots">{Array.from({ length: 6 }, (_, i) => <div key={i} className="adm-bone h-52" />)}</div>
    </div>
  );
}
