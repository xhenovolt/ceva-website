import "./frame.css";
import { cloneElement, isValidElement } from "react";
import { inkOn } from "@/lib/blocks/colour";
import { safeHref } from "@/lib/blocks/fields";
import { framing } from "@/lib/media/frame";
import { mediaUrl, RATIOS, WIDTHS } from "@/lib/media/rules";
import { PlacedLayer } from "./placed";

/** Shown only in the editor, so an empty setting never reaches visitors. */
export function Hint({ puck, children }) {
  return puck?.isEditing ? <span className="b-hint">{children}</span> : null;
}

export function Heading({ as: Tag = "h2", puck, hint = "Write a heading", children, className }) {
  if (!children && !puck?.isEditing) return null;
  return <Tag className={className}>{children || <Hint puck={puck}>{hint}</Hint>}</Tag>;
}

/** A section heading. The theme decides whether its last word is coloured and whether a line sits under it. */
export function Title({ children }) {
  // In the editor these are words that can be typed on, which colour their own ending.
  if (isValidElement(children)) return <h2 className="b-title">{cloneElement(children, { ending: true })}</h2>;
  const words = typeof children === "string" ? children.trim() : "";
  const cut = words.lastIndexOf(" ");
  return <h2 className="b-title">{cut < 1 ? children : <>{words.slice(0, cut + 1)}<span>{words.slice(cut + 1)}</span></>}</h2>;
}

export function Button({ href, label, tone = "main" }) {
  const target = safeHref(href);
  if (!label || !target) return null;
  return <a className={`b-button b-button-${tone}`} href={target}>{label}</a>;
}

/** A box that a picture or video is fitted into. `back` is a small copy that fills what is left around it. */
export function Frame({ of, media, ratio, back, children }) {
  const shape = RATIOS[ratio] ?? (media?.width && media?.height ? media.width / media.height : 4 / 3);
  const { fit, style } = framing(of, media, shape);
  return (
    <span className="b-frame" data-fit={fit} style={{ "--shape": shape, ...style }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a small copy, only for its colours */}
      {fit === "whole" && back && <img src={back} alt="" aria-hidden="true" loading="lazy" className="b-frame-back" />}
      {children}
    </span>
  );
}

/** A picture fitted into a space of the shape `ratio`, the way staff chose. */
export function FramedPicture({ frame, ratio, sizes, ...rest }) {
  const { media, puck } = rest;
  if (!media) return <Picture {...rest} />;
  return (
    <Frame of={frame} media={media} ratio={ratio} back={mediaUrl(media.id, { w: 320, v: media.v })}>
      <Picture {...rest} puck={puck} sizes={frame?.zoom > 1.3 ? "(min-width: 48rem) 100vw, 200vw" : sizes} />
    </Frame>
  );
}

/** A responsive picture. `sizes` tells the browser how wide it will be drawn. */
export function Picture({ media, ratio, sizes = "100vw", priority = false, decorative = false, puck, className }) {
  if (!media) return puck?.isEditing ? <span className="b-hint b-hint-picture">Choose a picture</span> : null;
  const crop = RATIOS[ratio];
  const natural = media.width && media.height ? media.width / media.height : 4 / 3;
  const widths = WIDTHS.filter((w, i) => i === 0 || !media.width || w <= media.width);
  const url = (w) => mediaUrl(media.id, { w, ratio, v: media.v });
  return (
    // eslint-disable-next-line @next/next/no-img-element -- sizes and crops come from our own media route
    <img
      src={url(widths.at(-1) > 960 ? 960 : widths.at(-1))}
      srcSet={media.linked ? undefined : widths.map((w) => `${url(w)} ${w}w`).join(", ")}
      sizes={media.linked ? undefined : sizes}
      width={960}
      height={Math.round(960 / (crop ?? natural))}
      alt={decorative ? "" : media.alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      className={className}
      // A photo on another website cannot be cut to size, so the browser does it.
      style={media.linked && crop ? { aspectRatio: crop, objectFit: "cover" } : undefined}
    />
  );
}

/** The band around every block, with the common appearance settings. */
export function Section({ look, puck, children }) {
  const { background, colour, backPicture, backShade, spacing, width, align, show, hidden, textSize = "normal", box = "none", enter = "theme", height = "auto", placed = [], anchor } = look;
  const own = background === "own" && colour ? { backgroundColor: colour, color: inkOn(colour) }
    : background === "picture" && backPicture ? { "--back": `url("${mediaUrl(backPicture.id, { w: 1920, v: backPicture.v })}")`, "--back-shade": `${backShade}%`, "--back-spot": `${(backPicture.focalX ?? 0.5) * 100}% ${(backPicture.focalY ?? 0.5) * 100}%` } : undefined;
  // A choice without its colour or picture looks like a plain section.
  const ground = ["own", "picture"].includes(background) && !own ? "plain" : background;
  const extra = [textSize !== "normal" && `b-text-${textSize}`, box !== "none" && `b-box-${box}`, enter !== "theme" && `b-enter-${enter}`, height !== "auto" && `b-height-${height}`, placed.length > 0 && "b-has-placed", hidden && "b-is-hidden"].filter(Boolean).map((name) => ` ${name}`).join("");
  const id = String(anchor ?? "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || undefined;
  return (
    <section id={id} style={own} className={`b-section b-bg-${ground} b-space-${spacing} b-width-${width} b-align-${align} b-show-${show}${extra}`}>
      {hidden && <Hint puck={puck}>Hidden from visitors</Hint>}
      <div className="b-inner">{children}</div>
      {placed.length > 0 && <PlacedLayer items={placed} />}
    </section>
  );
}
