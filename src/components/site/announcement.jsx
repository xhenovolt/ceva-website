import Link from "next/link";
import { Picture } from "@/components/blocks/parts";
import { safeHref } from "@/lib/blocks/fields";
import { markOf, money, reached } from "@/lib/campaign";
import { CampaignWindow } from "./campaign";

const amounts = ({ target, raised, currency }) => [raised !== null && raised !== undefined && `Raised: ${money(raised, currency)}`, target && `Target: ${money(target, currency)}`].filter(Boolean);

/** The bar at the top of every page. */
export function Announcement({ text, linkLabel, link, tone, ...rest }) {
  const href = safeHref(link);
  const sums = amounts(rest).join(" · ");
  return (
    <aside aria-label="Announcement" className={`s-note s-note-${tone}`}>
      <p>{text}{sums && <span className="s-note-sums"> {sums}</span>}{href && linkLabel && <> <a href={href}>{linkLabel}</a></>}</p>
    </aside>
  );
}

/** The same campaign, in a window that opens by itself. */
export function Campaign({ donate, ...campaign }) {
  const { text, details, linkLabel, link, picture, target, raised, currency, again } = campaign;
  const href = safeHref(link);
  const part = reached(campaign);
  return (
    <CampaignWindow mark={markOf(campaign)} again={again} link={href}>
      {picture && <Picture media={picture} sizes="(min-width: 36rem) 34rem, 100vw" className="s-campaign-picture" />}
      <div className="s-campaign-words">
        <h2 id="campaign-words">{text}</h2>
        {details && <p className="s-campaign-details">{details}</p>}
        {target && (
          <div className="s-campaign-sums">
            <p><strong>{money(target, currency)}</strong> is the target</p>
            {part !== null && (
              <>
                <progress max={100} value={part} aria-label="Raised so far" />
                <p>{money(raised, currency)} raised so far ({part}%)</p>
              </>
            )}
          </div>
        )}
        <p className="s-campaign-links">
          {donate && link !== "/donate" && <Link href="/donate" className="b-button b-button-donate">Donate</Link>}
          {href && linkLabel && <a href={href} className={`b-button ${donate && link !== "/donate" ? "b-button-quiet" : "b-button-donate"}`}>{linkLabel}</a>}
        </p>
      </div>
    </CampaignWindow>
  );
}
