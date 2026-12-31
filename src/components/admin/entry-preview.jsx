import { Entries } from "@/components/blocks/entries";
import { EntryView } from "@/components/blocks/entry-view";
import { COLLECTIONS, toCard } from "@/lib/collections";

/** How an entry will look: its own page, or its card for kinds that only show in lists. */
export function EntryPreview({ type, title, data, picture }) {
  if (COLLECTIONS[type].base) return <EntryView type={type} title={title} data={data} picture={picture} />;
  const Cards = Entries.render;
  const card = { ...toCard(type, { slug: "", title, data }), picture };
  return <main className="site"><div className="b-section max-w-sm"><Cards type={type} layout="rows" items={[card]} /></div></main>;
}
