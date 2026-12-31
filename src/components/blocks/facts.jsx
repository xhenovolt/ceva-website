/** Structured facts for search engines. Visitors do not see them. */
export function Facts({ items }) {
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": items.filter(Boolean) });
  // "<" is written as a code, so that no text can end the script early.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json.replace(/</g, "\\u003c") }} />;
}
