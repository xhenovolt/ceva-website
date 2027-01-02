import { pickEntries } from "@/lib/collections";
import { BLOCKS } from ".";
import { Section } from "./parts";
import { isPlaced } from "./placed";

const PUCK = { isEditing: false };

/** Replaces file references with live details from the database, or removes them. */
function resolve(values, fields, parts) {
  const { media, sections, forms } = parts;
  const out = { ...values };
  for (const [name, f] of Object.entries(fields)) {
    const value = values[name];
    if (f.kind === "image" || f.kind === "file" || f.kind === "video") out[name] = (value && media.get(value.id)) ?? null;
    if (f.kind === "group") out[name] = resolve(value, f.fields, parts);
    if (f.kind === "list") out[name] = value.map((item) => resolve(item, f.fields, parts));
    if (f.kind === "form") out[name] = (value && forms?.get(value.id)) ?? null;
    if (f.kind === "shared") {
      const content = value && sections?.get(value.id);
      out[name] = content ? <Blocks {...parts} content={content} nested /> : null;
    }
    if (f.kind === "richText") out[name] = value ? <div dangerouslySetInnerHTML={{ __html: value }} /> : null;
    if (f.kind === "slot") {
      out[name] = function Slot({ className }) {
        return <div className={className}><Blocks {...parts} content={value} nested /></div>;
      };
    }
  }
  return out;
}

/**
 * Draws checked page data. Rich text was cleaned by `parsePage`, which every caller must use.
 * @param {{ content: object[], media: Map<string, object>, sections?: Map<string, object[]>, forms?: Map<string, object>, entries?: object, donations?: object[], campaign?: object }} props
 * `media` holds only files this reader may see, and `sections` the shared sections by id.
 * `forms` holds the open forms by id, and `entries` the live entries that lists choose from.
 * `donations` holds the checked ways to give, and `campaign` the campaign that is running now.
 */
export function Blocks({ content, media, sections, forms, entries, donations, campaign, nested = false }) {
  const visible = content.filter((b) => !b.props.look.hidden);
  const opening = nested ? undefined : visible.find((b) => b.type === "Hero" || b.type === "Slides");
  return visible.map((block) => {
    const { render: Render, fields, topLevel } = BLOCKS[block.type];
    const props = resolve(block.props, fields, { media, sections, forms, entries, donations, campaign });
    if (block.type === "Entries") props.items = pickEntries(block.props, entries, media);
    // A list with nothing to say leaves no empty band behind.
    if (block.type === "Entries" && !props.items.length && !props.empty.trim()) return null;
    if (block.type === "Free" && !props.look.placed.some(isPlaced)) return null;
    if (block.type === "Donate") props.methods = donations;
    // Nothing is shown while no campaign is running.
    if (block.type === "Campaign" && !campaign) return null;
    if (block.type === "Campaign") props.campaign = campaign;
    // A shared section draws its own bands.
    if (topLevel) return <Render key={props.id} {...props} puck={PUCK} />;
    return <Section key={props.id} look={props.look} puck={PUCK}><Render {...props} secondary={block !== opening} puck={PUCK} /></Section>;
  });
}
