import { longText, text } from "@/lib/blocks/fields";
import { Title } from "./parts";
import { ShareButtons } from "./share-buttons";

export const Share = {
  label: "Buttons to share this page",
  category: "main",
  fields: {
    heading: text("Heading", { initial: "Tell others" }),
    body: longText("Text", { max: 300 }),
    message: text("Words sent with the link", { max: 200 }),
  },
  render: ({ heading, body, message }) => (
    <div className="b-share">
      <div>{heading && <Title>{heading}</Title>}{body && <p>{body}</p>}</div>
      <ShareButtons message={message} />
    </div>
  ),
};
