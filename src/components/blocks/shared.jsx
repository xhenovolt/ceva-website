import { group, shared, toggle } from "@/lib/blocks/fields";
import { Hint } from "./parts";

/** Shows a section kept under Shared sections. It brings its own background and spacing. */
export const Shared = {
  label: "Shared section",
  category: "layout",
  topLevel: true,
  look: group("Appearance", { hidden: toggle("Hide this section") }),
  fields: { section: shared("Which section", { required: true }) },
  render: ({ section, puck }) => section ?? <Hint puck={puck}>Choose a shared section</Hint>,
};
