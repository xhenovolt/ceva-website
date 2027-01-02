import Link from "next/link";

export const metadata = { title: "Page not found | CEVA" };

export default function NotFound() {
  return (
    <main className="site">
      <section className="b-section b-bg-glow b-space-large b-width-normal">
        <div className="b-inner b-hero-words">
          <h1>The page you are looking for does not exist</h1>
          <p className="b-lead">It may have moved, or the address may be mistyped.</p>
          <p className="b-actions"><Link href="/" className="b-button b-button-main">Go to the home page</Link></p>
        </div>
      </section>
    </main>
  );
}
