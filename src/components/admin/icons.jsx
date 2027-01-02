/** Small line icons, drawn for this admin area. They are decoration: words always sit beside them. */
const PATHS = {
  home: "M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5h4v5",
  inbox: "M4 5h16v14H4zM4 14h5l1.5 2.5h3L15 14h5",
  visitors: "M4 20h16M6.5 20v-6M12 20V5M17.5 20v-9.500",
  pages: "M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5",
  entries: "M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12.5h7M7 16h4",
  sections: "M4 4h16v6H4zM4 14h7v6H4zM15 14h5v6h-5z",
  media: "M4 5h16v14H4zM4 16l5-5 4 4 2.5-2.5L20 17M15.5 9.5h.01",
  pictures: "M4 4h16v12H4zM4 13l4-4 4 4 2-2 6 5M8 20h8",
  map: "M12 21s7-6 7-11.500a7 7 0 0 0-14 0C5 15 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M8 14h3",
  album: "M7 4h13v13H7zM4 8v12h12M7 14l4-4 3 3 2-2 4 4",
  stories: "M4 5h16v11H11l-4 4v-4H4zM8 9h8M8 12h5",
  forms: "M5 4h14v16H5zM8 9h8M8 13h8M8 17h4",
  theme: "M12 3a9 9 0 1 0 0 18c1.7 0 2-1.200 1.300-2.300-.8-1.300 0-2.700 1.700-2.700h2a4 4 0 0 0 4-4c0-5-4-9-9-9zM7.500 12h.01M9.500 7.800h.01M14.500 7.800h.01",
  brand: "M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200-5.600-3.100L6.400 20l1.200-6.200L3 9.500l6.300-.8z",
  menus: "M4 7h16M4 12h16M4 17h10",
  announcement: "M4 10v4h3l8 4V6l-8 4zM18.500 9.500a4 4 0 0 1 0 5",
  donations: "M12 20s-7.500-4.500-7.500-10A4.200 4.200 0 0 1 12 7.500 4.200 4.200 0 0 1 19.500 10c0 5.500-7.500 10-7.500 10z",
  redirects: "M4 6h9a4 4 0 0 1 4 4v9M13 15l4 4 4-4",
  settings: "M4 8h9M17 8h3M4 16h3M11 16h9M15 5.800v4.400M9 13.800v4.400",
  staff: "M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-3.300 2.700-5.500 6-5.500s6 2.200 6 5.500M16 5a3.200 3.200 0 0 1 0 6.200M17.500 14.800c2.100.6 3.500 2.500 3.500 5.200",
  activity: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400",
  moon: "M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z",
  system: "M3 5h18v11H3zM9 20h6M12 16v4",
  side: "M4 5h16v14H4zM9 5v14",
  open: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  out: "M10 4H5v16h5M15 8l4 4-4 4M19 12H9",
  close: "M6 6l12 12M18 6L6 18",
  plus: "M12 5v14M5 12h14",
};

export function Icon({ name, className = "size-5" }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}><path d={PATHS[name]} /></svg>;
}
