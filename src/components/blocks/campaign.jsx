import { choice, link, text, toggle } from "@/lib/blocks/fields";
import { money, reached } from "@/lib/campaign";
import { Button, FramedPicture, Hint, Title } from "./parts";

/** `campaign` is the one that is running now, from the Campaign screen. */
export const Campaign = {
  label: "Campaign that is running now",
  category: "main",
  fields: {
    side: choice("Picture position", { right: "Right", left: "Left" }),
    showPicture: toggle("Show its picture", { initial: true }),
    buttonLabel: text("Button", { max: 40, initial: "Give now" }),
    buttonLink: link("Button link", { initial: "/donate#ways-to-give" }),
  },
  render: ({ side, showPicture, buttonLabel, buttonLink, campaign, puck }) => {
    if (!campaign) return <Hint puck={puck}>No campaign is running. Start one under Campaign, and it appears here by itself.</Hint>;
    const { text: words, details, picture, target, raised, currency } = campaign;
    const part = reached(campaign);
    const shown = showPicture && picture;
    return (
      <div className={shown ? `b-split b-split-${side}` : "b-words"}>
        {shown && <FramedPicture media={picture} ratio="4x3" sizes="(min-width: 48rem) 50vw, 100vw" />}
        <div className="b-campaign">
          <Title>{words}</Title>
          {details && <p className="b-campaign-details">{details}</p>}
          {part !== null && (
            <div className="b-goal">
              <p><strong>{part}%</strong> of the target reached</p>
              <progress max={100} value={part} aria-label="Raised so far" />
            </div>
          )}
          {target && (
            <dl className="b-goal-sums">
              {raised !== null && raised !== undefined && <div><dt>Raised so far</dt><dd>{money(raised, currency)}</dd></div>}
              <div><dt>Target</dt><dd>{money(target, currency)}</dd></div>
            </dl>
          )}
          <p><Button href={buttonLink} label={buttonLabel} tone="donate" /></p>
        </div>
      </div>
    );
  },
};
