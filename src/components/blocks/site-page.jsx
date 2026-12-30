import "./blocks.css";
import { Blocks } from "./render";

/** A whole page in the active theme. `data` must come from `parsePage`. */
export function SitePage({ title, data, media, themeCss }) {
  const opens = data.content.some((b) => !b.props.look.hidden && (b.type === "Hero" || (b.type === "Slides" && b.props.items.length)));
  return (
    <main className="site">
      <style dangerouslySetInnerHTML={{ __html: themeCss }} />
      {!opens && <h1 className="sr-only">{title}</h1>}
      <Blocks content={data.content} media={media} />
    </main>
  );
}
