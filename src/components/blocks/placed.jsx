import { inkOn } from "@/lib/blocks/colour";
import { safeHref } from "@/lib/blocks/fields";
import { placingFree } from "@/lib/blocks/place";
import { RATIOS } from "@/lib/media/rules";
import { hasVisual, Visual } from "./visual";

export const isPlaced = (item) => hasVisual(item) || Boolean(item.words?.trim());

/** One photo, video or note that staff put anywhere on a section. */
function Placed({ item, title, n }) {
  const { words, wordSize, ground, shape, edge, layer, phones, href, plays } = item;
  const ratio = edge === "circle" ? "1x1" : shape === "own" ? undefined : shape;
  const { className, style } = placingFree(item.spot);
  const look = ground ? { backgroundColor: ground, color: inkOn(ground) } : undefined;
  const wide = Math.max(item.spot.width, 20);
  const shown = hasVisual(item)
    ? <div className={`b-edge-${edge}`} style={ratio && { "--film": RATIOS[ratio] }} data-shaped={ratio && "yes"}><Visual of={item} title={title} ratio={ratio} silent={plays === "self"} sizes={`(min-width: 48rem) ${wide}vw, 100vw`} /></div>
    : null;
  const target = safeHref(href);
  // A video keeps its own buttons, so only a picture can be a link.
  const linked = target && shown && !item.video && !item.videoUrl;
  return (
    <div className={`b-placed ${className} b-layer-${layer} b-phones-${phones}`} style={style}>
      <div data-placed={n}>
        {linked ? <a href={target}>{shown}</a> : shown}
        {words?.trim() && <p className={`b-placed-words b-words-${wordSize}`} style={look}>{target && !linked ? <a href={target}>{words}</a> : words}</p>}
      </div>
    </div>
  );
}

/** Everything staff placed by hand on a section, in the order in which it lies on top of each other. */
export const PlacedLayer = ({ items }) => items.map((item, n) => (isPlaced(item) ? <Placed key={n} n={n} item={item} title={item.words?.trim().slice(0, 80) || "Video"} /> : null));
