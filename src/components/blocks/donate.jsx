import Link from "next/link";
import { longText, richText, text } from "@/lib/blocks/fields";
import { KINDS, paypalUrl } from "@/lib/donation-rules";
import { CopyButton } from "./copy-button";
import { Button, Hint, Title } from "./parts";

function Method({ method: { kind, label, details } }) {
  return (
    <section className="b-give">
      <h3>{label}</h3>
      {kind === "paypal" ? (
        <>
          <p>You finish your gift on PayPal’s own website, in {details.currency}.</p>
          <p><Button href={paypalUrl(details.account, details.currency)} label="Give with PayPal" tone="donate" /></p>
        </>
      ) : (
        <dl>
          {Object.entries(KINDS[kind].fields).filter(([name]) => details[name]).map(([name, f]) => (
            <div key={name}>
              <dt>{f.label}</dt>
              <dd><span>{details[name]}</span>{f.copy && <CopyButton value={details[name]} label={f.label.toLowerCase()} />}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

/** `methods` holds only details that a Super Admin has checked. */
export const Donate = {
  label: "Ways to give",
  category: "main",
  fields: {
    heading: text("Heading", { initial: "Ways to give" }),
    intro: longText("Introduction", { max: 400 }),
    supports: richText("What a gift supports"),
  },
  render: ({ heading, intro, supports, methods = [], puck }) => (
    <div className="b-donate">
      {heading && <Title>{heading}</Title>}
      {intro && <p className="b-lead">{intro}</p>}
      {supports && <div className="b-prose">{supports}</div>}
      {methods.length > 0 ? <div className="b-gives">{methods.map((method) => <Method key={method.id} method={method} />)}</div>
        : puck?.isEditing ? <Hint puck={puck}>A Super Admin adds bank and PayPal details under Donations. They appear here once checked.</Hint>
          : <p>Our payment details are not on this page yet. Please <Link href="/contact">contact us</Link> if you would like to give.</p>}
    </div>
  ),
};
