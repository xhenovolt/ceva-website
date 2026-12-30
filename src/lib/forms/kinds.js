/** The kinds of question a form can ask. Kept apart from the rules, so visitors do not download the checker. */
export const KINDS = {
  shortText: "Short answer", longText: "Long answer", email: "Email address", phone: "Phone number",
  choice: "Choose one", several: "Choose several", tick: "Tick box", date: "Date",
};
export const hasOptions = (kind) => kind === "choice" || kind === "several";

const LIMITS = { shortText: 200, longText: 5000, email: 200, phone: 30, date: 10 };
export const maxLength = (kind) => LIMITS[kind];

/** The hidden box that people never see, and simple programs fill in. */
export const TRAP = "website-address";
