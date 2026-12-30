export default function AuthLayout({ children }) {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-12">
      <p className="mb-6 font-semibold text-blue-800">CEVA Community Development Organization</p>
      {children}
    </main>
  );
}
