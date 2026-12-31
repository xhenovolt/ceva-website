import { formRef, longText, text } from "@/lib/blocks/fields";
import { FormView } from "./form-view";
import { Hint, Title } from "./parts";

export const Form = {
  label: "Form",
  category: "main",
  fields: { heading: text("Heading"), intro: longText("Introduction", { max: 400 }), form: formRef("Which form", { required: true }) },
  render: ({ heading, intro, form, puck }) => (
    <div className="b-form-wrap">
      {heading && <Title>{heading}</Title>}
      {intro && <p className="b-lead">{intro}</p>}
      {form ? <FormView form={form} preview={puck?.isEditing} />
        : puck?.isEditing ? <Hint puck={puck}>Choose a form in the panel on the right</Hint> : <p>This form is closed at the moment.</p>}
    </div>
  ),
};
