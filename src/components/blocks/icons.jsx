/** Small line drawings for cards and contact details. They only decorate: the words beside them say the same. */
const DRAWINGS = {
  voice: ["Speaking up", "M4 10v4h3l8 4V6l-8 4H4ZM18.5 9a4 4 0 0 1 0 6M8 14l1.5 5H12"],
  people: ["People", "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.500a3.5 3.5 0 0 1 0 6.500M18 14.500c2.2.8 3.5 2.8 3.5 5.5"],
  care: ["Care", "M12 20S3.5 15 3.5 9A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.5 2c0 6-8.5 11-8.5 11Z"],
  shield: ["Safety", "M12 3l7.5 3v5.500c0 4.5-3 8-7.5 9.5-4.5-1.5-7.5-5-7.5-9.500V6L12 3ZM8.5 12l2.5 2.5 4.5-5"],
  savings: ["Savings", "M12 9c4.4 0 8-1.3 8-3s-3.6-3-8-3-8 1.3-8 3 3.6 3 8 3ZM4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"],
  leaf: ["Nature", "M5 19C4 10 10 4 20 4c0 10-6 16-15 15ZM5 19l8-8"],
  water: ["Water", "M12 3s6.5 7 6.5 11.500a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3ZM9 15a3 3 0 0 0 3 3"],
  book: ["Learning", "M12 6.500C10 5 7 4.5 3.5 4.500v14c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-14c-3.5 0-6.5.5-8.5 2ZM12 6.500v14"],
  gift: ["Giving", "M4 12h16v8.500H4V12ZM3 8h18v4H3V8ZM12 8v12.500M12 8S7 8 7 5.5 11 3.5 12 8ZM12 8s5 0 5-2.500S13 3.5 12 8Z"],
  hand: ["Volunteering", "M7 12V6.500a1.5 1.5 0 0 1 3 0V11M10 11V4.500a1.5 1.5 0 0 1 3 0V11M13 11V5.500a1.5 1.5 0 0 1 3 0V13M16 9.500a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6c-3 0-4.5-1.5-6-4l-2.5-4a1.5 1.5 0 0 1 2.5-1.500L7 12"],
  partner: ["Partnership", "M10 14a4 4 0 0 0 6 .5l3-3a4 4 0 0 0-5.7-5.700L12 7M14 10a4 4 0 0 0-6-.5l-3 3a4 4 0 0 0 5.7 5.700L12 17"],
  home: ["Home", "M3.5 11.5 12 4l8.5 7.500M6 9.500V20h12V9.500M10 20v-5.500h4V20"],
  calendar: ["Dates", "M4 6h16v14.500H4V6ZM4 10.500h16M8 3.500V8M16 3.500V8"],
};
const CONTACT = {
  mail: "M3.5 5.500h17v13h-17v-13ZM3.5 7l8.5 6.500L20.5 7",
  phone: "M5 4h4l1.5 5-2.2 1.500a12 12 0 0 0 5.2 5.200L15 13.500l5 1.500v4a1.5 1.5 0 0 1-1.5 1.500C10.5 20.5 3.5 13.5 3.5 5.500A1.5 1.5 0 0 1 5 4Z",
  chat: "M4 20l1.3-4A8 8 0 1 1 8.5 19L4 20Z",
  place: "M12 21s7-6 7-11.500a7 7 0 0 0-14 0C5 15 12 21 12 21ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3.5 2",
};

/** What staff choose from. */
export const ICON_CHOICES = { none: "None", ...Object.fromEntries(Object.entries(DRAWINGS).map(([key, [label]]) => [key, label])) };

export function Icon({ name, size = 24 }) {
  const d = CONTACT[name] ?? DRAWINGS[name]?.[1];
  if (!d) return null;
  return <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
}
