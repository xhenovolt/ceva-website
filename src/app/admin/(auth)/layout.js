export default function AuthLayout({ children }) {
  return (
    <div className="grid min-h-full lg:grid-cols-2">
      <header className="adm-banner flex flex-col justify-between gap-10 rounded-none! p-8 lg:p-14">
        {/* eslint-disable-next-line @next/next/no-img-element -- a 6 KB file that needs no resizing */}
        <img src="/emblem.webp" alt="" width="72" height="72" className="rounded-full bg-white" />
        <div className="max-lg:hidden">
          <p className="max-w-md text-4xl font-bold leading-tight">CEVA Community Development Organization</p>
          <p className="mt-4 max-w-md text-lg">Where staff write, publish and look after the website.</p>
        </div>
        <p className="text-xl font-bold lg:hidden">CEVA staff area</p>
      </header>
      <main className="grid place-items-center p-4 py-10 md:p-10"><div className="adm-card w-full max-w-md md:p-8">{children}</div></main>
    </div>
  );
}
