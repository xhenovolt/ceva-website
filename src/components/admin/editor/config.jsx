import { BLOCKS, CATEGORIES } from "@/components/blocks";
import { Hint, Section } from "@/components/blocks/parts";
import { Blocks } from "@/components/blocks/render";
import { pickEntries } from "@/lib/collections";
import { useContext } from "react";
import { SharedContext } from "./context";
import { toFields } from "./fields";

function FormPreview({ form, ...props }) {
  const found = useContext(SharedContext).forms.find((f) => f.id === form?.id);
  const Block = BLOCKS.Form.render;
  return <Block {...props} form={found?.form ?? null} />;
}

function EntriesPreview(props) {
  const { entries, media } = useContext(SharedContext);
  const Block = BLOCKS.Entries.render;
  return <Block {...props} items={pickEntries(props, entries, media)} />;
}

function DonatePreview(props) {
  const Block = BLOCKS.Donate.render;
  return <Block {...props} methods={useContext(SharedContext).donations} />;
}

function CampaignPreview(props) {
  const Block = BLOCKS.Campaign.render;
  return <Block {...props} campaign={useContext(SharedContext).campaign} />;
}

function SharedPreview({ section, look, puck }) {
  const { sections, forms, entries, donations, campaign, media } = useContext(SharedContext);
  const found = sections.find((s) => s.id === section?.id);
  return (
    <div className={look.hidden ? "b-is-hidden" : undefined}>
      {found?.content.length ? <Blocks content={found.content} media={media} forms={new Map(forms.map((f) => [f.id, f.form]))} entries={entries} donations={donations} campaign={campaign} nested />
        : <p className="b-section"><Hint puck={puck}>{!section ? "Choose a shared section" : found ? `“${found.name}” is still empty` : "This shared section was removed"}</Hint></p>}
    </div>
  );
}

/** Blocks that show something kept elsewhere. */
const LIVE = { Form: FormPreview, Entries: EntriesPreview, Donate: DonatePreview, Campaign: CampaignPreview };

const configFor = (allowed) => ({
  root: { fields: {}, render: ({ children }) => <div className="site">{children}</div> },
  categories: Object.fromEntries(Object.entries(CATEGORIES).map(([key, title]) => [
    key, { title, components: allowed.filter((type) => BLOCKS[type].category === key) },
  ])),
  components: Object.fromEntries(allowed.map((type) => {
    const block = BLOCKS[type];
    const Block = LIVE[type] ?? block.render;
    return [type, {
      label: block.label, fields: toFields(block.fields, type), defaultProps: block.initial,
      render: block.topLevel ? SharedPreview : (props) => <Section look={props.look} puck={props.puck}><Block {...props} /></Section>,
    }];
  })),
});

export const CONFIGS = {
  page: configFor(Object.keys(BLOCKS)),
  section: configFor(Object.keys(BLOCKS).filter((type) => !BLOCKS[type].topLevel)),
};
