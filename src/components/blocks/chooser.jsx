"use client";

import { Children, useState } from "react";
import { Carousel } from "./carousel";

const fits = (choice, tag) => choice === "all" || (choice === "photos" ? !tag.film : choice === "videos" ? tag.film : choice === `group:${tag.group}`);

/** The photos and videos of a gallery, with buttons that show only some of them. `tags` says what each child is. */
export function Chooser({ groups, kinds, tags, layout, carousel, children }) {
  const [choice, setChoice] = useState("all");
  const all = Children.toArray(children);
  const choices = [["all", "All"], ...(kinds ? [["photos", "Photos"], ["videos", "Videos"]] : []), ...(groups.length > 1 || (groups.length && tags.some((t) => !t.group)) ? groups.map(({ key, name }) => [`group:${key}`, name]) : [])]
    .map(([key, name]) => ({ key, name, count: tags.filter((tag) => fits(key, tag)).length }));
  // Staff may remove a group in the editor while it is chosen.
  const now = choices.some((c) => c.key === choice) ? choice : "all";
  const shown = all.filter((_, i) => fits(now, tags[i]));
  return (
    <>
      {choices.length > 1 && (
        <div className="b-choices" role="group" aria-label="Show">
          {choices.map(({ key, name, count }) => <button suppressHydrationWarning key={key} type="button" aria-pressed={key === now} onClick={() => setChoice(key)}>{name} <span>{count}</span></button>)}
        </div>
      )}
      <p role="status" className="sr-only">{now === "all" ? "" : `${shown.length} shown`}</p>
      {carousel ? <Carousel key={now} {...carousel}>{shown}</Carousel>
        : <ul key={now} className={`b-gallery${layout === "mosaic" ? " b-mosaic" : ""}`}>{shown.map((item) => <li key={item.key}>{item}</li>)}</ul>}
    </>
  );
}
