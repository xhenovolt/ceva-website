export default function AuthLayout({ children }) {
  return (
    <div className="adm-auth grid min-h-full lg:grid-cols-2">
      <header className="adm-banner flex flex-col gap-10 rounded-none! p-8 lg:p-14">
        {/* eslint-disable-next-line @next/next/no-img-element -- a 6 KB file that needs no resizing */}
        <img src="/emblem.webp" alt="" width="72" height="72" className="rounded-full bg-white" />
        <div className="max-lg:hidden">
          <p className="max-w-md text-5xl font-extrabold leading-[1.05]">CEVA Community Development Organization</p>
          <p className="mt-4 max-w-md text-lg">Where staff write, publish and look after the website.</p>
        </div>
        <p className="text-xl font-bold lg:hidden">CEVA staff area</p>
      </header>
      <main className="grid place-items-center p-4 py-10 md:p-10"><div className="adm-card w-full max-w-md md:p-8">{children}</div></main>
    </div>
  );
}
