// CEVA's starting pages. Every fact comes from cevacdo.org or CEVA's organisational
// profile, read on 30 December 2026. Nothing here is borrowed from other charities.

/** Photos from the old site. All start private until CEVA confirms consent. */
export const PHOTOS = [
  ["group", "events_event1.jpg", "CEVA staff and members in pink and orange shirts, gathered outside a building"],
  ["members", "events_cevaphoto3.jpg", "Members in pink shirts standing behind two seated guests at an indoor meeting"],
  ["table", "events_event2.jpg", "Six people talking around a wooden table under a tree"],
  ["office", "events_cevaphoto2.jpg", "People in discussion around a table in a meeting room"],
  ["outdoor", "events_event5.jpg", "A man speaking to community members seated on plastic chairs outdoors"],
  ["water", "events_cevaphoto4.jpg", "A woman filling yellow jerrycans at a hand pump"],
  ["women", "events_event3.jpg", ""], ["children-1", "events_event4.jpg", ""], ["children-2", "events_event6.jpg", ""],
  ["supplies-1", "misin.jpg", ""], ["supplies-2", "vision.jpg", ""],
  ["founder", "team_team-memb1.png", "Mr. Kyakuva Joshua Robert"],
  ...["2", "3", "4", "5", "6", "7"].map((n) => [`board-${n}`, `team_team-memb${n}.jpg`, ""]),
];

const pic = (key) => ({ photo: key });
const block = (type, props) => ({ type, props });
const text = (body, props = {}) => block("RichText", { body, ...props });
const join = (props = {}) => block("CallToAction", {
  heading: "Work with CEVA", body: "Give, volunteer, or bring your organisation alongside ours.",
  buttonLabel: "Get involved", buttonLink: "/get-started", look: { background: "dusk" }, ...props,
});

const PROGRAMMES = [
  {
    slug: "advocacy", icon: "voice", title: "Advocacy", photo: "outdoor",
    short: "Community meetings where people learn their rights and responsibilities, and how to hold leaders to account.",
    intro: "We help people know their rights, speak with one voice, and be heard by the leaders who serve them.",
    body: "<h3>Learning together</h3><p>We hold community gatherings about public policies, rights and responsibilities, so that people are able to ask for accountability from those in charge of services.</p><h3>Speaking to those responsible</h3><p>We speak up for vulnerable people through lobbying and partnerships. We engage the officials responsible for local services, and look at the quality of the staff and services people receive.</p>",
  },
  {
    slug: "youth-and-women", icon: "people", title: "Youth and women’s empowerment", photo: "members",
    short: "Awareness, skills training and economic projects that help young people and women support themselves.",
    intro: "People go through many challenges. Together we can thrive and grow stronger.",
    body: "<h3>What we do</h3><ul><li>Regular awareness programmes that encourage a change of mindset</li><li>Economic empowerment projects</li><li>Skills training, so that people can support themselves</li></ul><p>CEVA was formed so that young people and women have the knowledge and skills to handle the challenges they meet every day.</p>",
  },
  {
    slug: "vulnerable-children-and-women", icon: "care", title: "Support for vulnerable children and women", photo: "group",
    short: "Home visits, school materials, clothes, medical help and more for the people who need it most.",
    intro: "We find the children, mothers and older people who most need support, and visit them at home.",
    body: "<h3>How we work</h3><p>We identify vulnerable children, orphans, widows, child mothers and older people. We visit their homes to confirm their situation and keep a record.</p><h3>The support we give</h3><ul><li>School materials and clothes</li><li>Medical help</li><li>Shelter</li><li>Seedlings and loans</li></ul>",
  },
  {
    slug: "ending-violence-against-women", icon: "shield", title: "Ending violence against women", photo: "office",
    short: "Legal awareness, and honest conversations about the causes and dangers of violence at home.",
    intro: "Domestic and gender-based violence harm women in our community. We work to end them.",
    body: "<h3>What we do</h3><ul><li>Legal awareness campaigns</li><li>Awareness of the causes and dangers of domestic violence</li><li>Conversations about how oppressing women affects the whole home</li></ul><p>We work for equity and equality for all women.</p>",
  },
  {
    slug: "savings-and-loans", icon: "savings", title: "Savings and loan associations", photo: "table",
    short: "Groups that save together, support each other and start small businesses.",
    intro: "Saving groups help people put money aside, learn together and start earning.",
    body: "<h3>Saving as a group</h3><p>In the sub-counties where we work, the members we identify form saving groups. They save, support each other to start a business or project, and share what they know about earning, saving and spending.</p><h3>Ways to earn</h3><p>Members take up work such as growing vegetables, keeping poultry and keeping rabbits.</p><h3>So far</h3><p>73 people have been trained in savings and loans, and 28 of them have started businesses.</p>",
  },
  {
    slug: "environment-and-water", icon: "leaf", title: "Environment and water conservation", photo: "water",
    short: "Planting trees, protecting wetlands, handling waste well and cooking with cleaner fuel.",
    intro: "Caring for land and water is part of caring for people.",
    body: "<h3>What we encourage</h3><ul><li>Planting trees and protecting vegetation</li><li>Protecting wetlands and speaking up against deforestation</li><li>Disposing of rubbish properly</li><li>Using biogas systems, or fuel made from waste, in place of charcoal and firewood</li></ul><p>We also speak up for better health, safe water, sanitation and hygiene.</p>",
  },
];

const programmeCards = (skip) => PROGRAMMES.filter((p) => p.slug !== skip).map((p) => ({
  title: p.title, icon: p.icon, body: p.short, picture: pic(p.photo), linkLabel: "Read about this work", href: `/what-we-do/${p.slug}`,
}));

const NUMBERS = [
  { value: "200+", label: "children supported, including children in school" },
  { value: "100+", label: "children given mattresses, blankets and mosquito nets" },
  { value: "73", label: "people trained in savings and loans, 28 of whom started businesses" },
  { value: "100+", label: "households given food during the COVID-19 pandemic" },
];

export const PAGES = [
  {
    key: "home", title: "Home", path: "/", publish: true,
    seo: { title: "CEVA Community Development Organization, Iganga, Uganda", description: "CEVA helps women, young people and vulnerable children in Iganga, Uganda through education, savings groups, advocacy and practical support." },
    blocks: [
      block("Slides", {
        label: "CEVA’s work", seconds: "7", look: { spacing: "small", width: "wide" },
        items: [
          { heading: "United to prosper", body: "CEVA is a community organisation in Iganga, Uganda. We help women, young people and vulnerable children build better lives.", picture: pic("group"), buttonLabel: "See what we do", buttonLink: "/what-we-do" },
          { heading: "One voice is louder than many whispers", body: "When people know their rights and responsibilities, they can speak together, and leaders can act.", picture: pic("outdoor"), buttonLabel: "Read about advocacy", buttonLink: "/what-we-do/advocacy" },
          { heading: "73 people trained to save. 28 new businesses.", body: "Savings groups help members put money aside, support each other and start earning.", picture: pic("table"), buttonLabel: "How saving groups work", buttonLink: "/what-we-do/savings-and-loans" },
        ],
      }),
      block("Cards", { layout: "lifted", items: [
        { title: "Give", icon: "gift", body: "Support the education of vulnerable children and the work of vulnerable mothers.", linkLabel: "How to give", href: "/get-started" },
        { title: "Volunteer", icon: "hand", body: "Offer your time and skills to people in Iganga.", linkLabel: "Offer your time", href: "/get-started" },
        { title: "Partner with us", icon: "partner", body: "We work with organisations that share our aims, for the good of families and communities.", linkLabel: "Talk to us", href: "/contact" },
      ] }),
      text("<p>CEVA stands for <strong>Citizen Education, Voice and Action</strong>. We believe that when citizens are informed about policies, rights and responsibilities, they can raise their voices together, and the people responsible can act.</p><p><a href=\"/about\">Read how CEVA began</a></p>", { heading: "What our name means", look: { width: "narrow" } }),
      block("Numbers", { heading: "What we have done together", items: NUMBERS, source: "Figures reported by CEVA.", look: { background: "dusk" } }),
      block("Cards", { heading: "Six ways we work", layout: "carousel", items: programmeCards(), look: { background: "glow", spacing: "large" } }),
      block("Gallery", { heading: "In the community", layout: "carousel", items: ["members", "office", "water", "outdoor"].map((k) => ({ picture: pic(k) })) }),
      block("CallToAction", { heading: "Stand with families in Iganga", body: "Give, volunteer, or bring your organisation alongside ours.", buttonLabel: "Get involved", buttonLink: "/get-started", look: { background: "accent" } }),
    ],
  },
  {
    key: "about", title: "About us", path: "/about", publish: true,
    seo: { title: "About CEVA", description: "How CEVA began, what we believe, and the people who lead us." },
    note: "Needs content from CEVA: which mission and vision wording is current, and board biographies.",
    blocks: [
      block("Hero", { heading: "Citizen education, voice and action", intro: "CEVA Community Development Organization was formed to give young people and women the knowledge and skills to handle the challenges of daily life.", picture: pic("members"), layout: "beside", look: { background: "glow" } }),
      block("Cards", { layout: "grid", items: [
        { title: "Our mission", body: "Ensuring better standards of living among people." },
        { title: "Our vision", body: "Improved social services, social accountability, and economically empowered communities and citizens." },
      ] }),
      block("Timeline", { heading: "How CEVA began", look: { background: "shaded" }, items: [
        { when: "2019", title: "Work begins in Mayuge District", body: "The first work tackled stigma facing child mothers and people living with HIV/AIDS, and neglected tropical diseases such as bilharzia and intestinal worms." },
        { when: "2019 to 2020", title: "An idea takes shape", body: "While volunteering in Mayuge, Mr. Kyakuva Joshua Robert saw young people leaving school early, early marriage, teenage pregnancy, child labour and violence, many of them made worse by COVID-19. He set out to form an organisation where people could come together and speak with one voice." },
        { when: "Today", title: "Working in Iganga District", body: "CEVA works in Nakigo Sub-county, Bulamagi Sub-county and the Northern Division of Iganga Municipality. The current project supports the education of vulnerable children and empowers vulnerable mothers." },
      ] }),
      text("<ul><li>Integrity</li><li>Local ownership</li><li>Transparency and accountability</li><li>Sustainability</li><li>Teamwork and hard work</li><li>Generosity, love and empathy</li><li>Faithfulness</li></ul>", { heading: "What we value", look: { width: "narrow" } }),
      block("Questions", { heading: "Our aims", look: { background: "glow", width: "narrow" }, items: [
        { question: "Voice and rights", answer: "To empower communities to have a common voice in addressing their challenges, and to speak up for people who are not heard.\nTo protect and promote the rights of children and all people.\nTo coordinate dialogue between communities and those responsible for services." },
        { question: "Income and economy", answer: "To support government economic programmes.\nTo raise household income through projects such as farming, savings, loans and financial skills." },
        { question: "Health and environment", answer: "To protect and conserve the environment.\nTo speak up for better health, safe water, sanitation and hygiene." },
        { question: "Working with others", answer: "To cooperate with organisations that share our aims, for the good of individuals, families and communities." },
      ] }),
      block("Hero", { heading: "Mr. Kyakuva Joshua Robert, founder and CEO", intro: "Mr. Kyakuva is a professional social worker, public administrator, teacher and entrepreneur. He holds a master’s degree in Public Administration and Management and a degree in Social Work and Social Administration, with certificates in teaching, entrepreneurship, information technology, and guidance and counselling.", picture: pic("founder"), look: { background: "shaded" } }),
      block("Cards", { heading: "Board of governors", layout: "carousel", items: [
        ["Ms. Nicole L.", "Patron", "2"], ["Ms. Babirye Sumaya", "Chairperson", "3"], ["Mr. Basiba Yusuf", "Vice Chairperson", "5"],
        ["Ms. Kayanga Fatinah", "Secretary", "6"], ["Mr. Tirutya Joseph", "Treasurer", "7"], ["Ms. Namudhiba Catherine", "Information", "4"],
      ].map(([title, body, n]) => ({ title, body, picture: pic(`board-${n}`) })) }),
      join(),
    ],
  },
  {
    key: "what-we-do", title: "What we do", path: "/what-we-do", publish: true,
    seo: { title: "What CEVA does", description: "Six areas of work: advocacy, empowerment, support for vulnerable people, ending violence, savings groups and the environment." },
    blocks: [
      block("Hero", { heading: "Practical help, and the skills to go further", intro: "We work with widows, older people, child mothers, single mothers, orphans and street children.", picture: pic("table"), look: { background: "glow" } }),
      block("Cards", { heading: "Our six areas of work", layout: "rows", items: programmeCards() }),
      block("Numbers", { heading: "Results so far", items: NUMBERS, source: "Figures reported by CEVA.", look: { background: "dusk" } }),
      join({ look: { background: "accent" } }),
    ],
  },
  ...PROGRAMMES.map((p) => ({
    key: `programme-${p.slug}`, title: p.title, path: `/what-we-do/${p.slug}`, publish: true,
    seo: { title: `${p.title} | CEVA`, description: p.short },
    blocks: [
      block("Hero", { heading: p.title, intro: p.intro, picture: pic(p.photo), look: { background: "glow" } }),
      text(p.body, { look: { width: "narrow" } }),
      join(),
      block("Cards", { heading: "More of our work", layout: "carousel", items: programmeCards(p.slug) }),
    ],
  })),
  {
    key: "success", title: "Results and stories", path: "/success", publish: true,
    seo: { title: "Results and stories | CEVA", description: "What CEVA and the communities of Iganga have achieved together." },
    note: "Needs content from CEVA: success stories. The old page was missing, so there was nothing to import.",
    blocks: [
      block("Hero", { heading: "What we have achieved together", intro: "Behind each number is a person, a family or a new start.", layout: "plain", look: { background: "glow" } }),
      block("Numbers", { items: NUMBERS, source: "Figures reported by CEVA.", look: { background: "dusk" } }),
      block("Cards", { heading: "Where these results come from", layout: "carousel", items: programmeCards().filter((c) => /savings|vulnerable/.test(c.href)) }),
      block("CallToAction", { heading: "Do you have a story to tell?", body: "If CEVA has been part of your life or your community, we would like to hear from you. We never publish a story without agreement.", buttonLabel: "Write to us", buttonLink: "mailto:info@cevacdo.org", look: { background: "accent" } }),
    ],
  },
  {
    key: "testimonials", title: "Testimonials", path: "/testimonials", publish: true,
    seo: { title: "Testimonials | CEVA", description: "Share your experience of working with CEVA in Iganga, Uganda." },
    note: "Needs content from CEVA: real testimonials, with each person’s agreement. Add them with the Testimonials block, which shows them as a carousel.",
    blocks: [
      block("Hero", { heading: "In your own words", intro: "This page is for the people who know CEVA best: members, families, volunteers and partners. Have we worked with you? Tell us how it went.", mainLabel: "Share your experience", mainLink: "mailto:info@cevacdo.org", layout: "plain", look: { background: "glow" } }),
      text("<ul><li>Tell us what happened and what changed.</li><li>We ask for your agreement before publishing anything.</li><li>For children, a parent or guardian must agree, and we never publish a child’s full name.</li></ul>", { heading: "How it works", look: { width: "narrow" } }),
      join(),
    ],
  },
  {
    key: "get-started", title: "Get involved", path: "/get-started", publish: true,
    seo: { title: "Get involved with CEVA", description: "Give, volunteer or partner with CEVA in Iganga, Uganda." },
    note: "Needs content from CEVA: volunteer roles, and what a donation pays for.",
    blocks: [
      block("Hero", { heading: "There is a place for you here", intro: "Tell us how you would like to help.", mainLabel: "Email CEVA", mainLink: "mailto:info@cevacdo.org", picture: pic("office"), look: { background: "glow" } }),
      block("Cards", { heading: "Three ways to help", layout: "grid", items: [
        { title: "Give", body: "Support the education of vulnerable children and the work of vulnerable mothers. Write to us to ask how to give.", linkLabel: "Ask how to give", href: "mailto:info@cevacdo.org?subject=Giving%20to%20CEVA" },
        { title: "Volunteer", body: "Offer your time and skills to people in Iganga.", linkLabel: "Offer your time", href: "mailto:info@cevacdo.org?subject=Volunteering%20with%20CEVA" },
        { title: "Partner with us", body: "We work with organisations that share our aims, for the good of families and communities.", linkLabel: "Talk to us", href: "mailto:info@cevacdo.org?subject=Partnering%20with%20CEVA" },
      ] }),
      block("Cards", { heading: "The work you would support", layout: "carousel", items: programmeCards(), look: { background: "shaded" } }),
    ],
  },
  {
    key: "contact", title: "Contact us", path: "/contact", publish: true,
    seo: { title: "Contact CEVA", description: "How to reach CEVA Community Development Organization in Iganga, Uganda." },
    note: "Needs content from CEVA: the correct phone number and street address. The old site shows three different ones.",
    blocks: [
      block("Hero", { heading: "Talk to us", intro: "Our work is in Iganga Municipality and Iganga District, in the Eastern Region of Uganda.", mainLabel: "info@cevacdo.org", mainLink: "mailto:info@cevacdo.org", layout: "plain", look: { background: "glow" } }),
      join(),
    ],
  },
  {
    key: "gallery", title: "Gallery", path: "/gallery", publish: false, seo: {},
    note: "Needs content from CEVA: consent for each photo, and captions.",
    blocks: [
      block("Hero", { heading: "Our work in pictures", layout: "plain", look: { background: "glow", spacing: "small" } }),
      block("Gallery", { layout: "carousel", items: ["group", "members", "table", "office", "outdoor", "water"].map((k) => ({ picture: pic(k) })) }),
    ],
  },
  {
    key: "donate", title: "Donate", path: "/donate", publish: false, seo: {},
    note: "Needs content from CEVA: bank and PayPal details, checked by a Super Admin against bank records.",
    blocks: [block("Hero", { heading: "Give to CEVA", layout: "plain", mainTone: "donate", look: { background: "glow" } })],
  },
  {
    key: "privacy", title: "Privacy", path: "/privacy", publish: false,
    seo: { title: "Privacy | CEVA", description: "What this website collects, why, who can see it, and how to ask CEVA to change or delete it." },
    note: "Needs content from CEVA: how long messages are kept, who answers privacy questions, how records of home visits are kept, and a legal review. It cannot be published while a gap is still marked in the text.",
    blocks: [
      block("Hero", { heading: "Your privacy", intro: "What this website collects, why, and what you can ask us to do with it.", layout: "plain", look: { background: "glow" } }),
      text("<p>[Needs content from CEVA: a legal review under Uganda’s Data Protection and Privacy Act, 2019, and the date of this version.]</p><p>This page is from CEVA Community Development Organization in Iganga, Uganda. Write to <a href=\"mailto:info@cevacdo.org\">info@cevacdo.org</a> with any question about your information. [Needs content from CEVA: the name or role of the person who answers.]</p>", { heading: "Who we are", look: { width: "narrow" } }),
      text("<h3>When you fill in a form</h3><p>We keep the answers you give and the time you sent them. Each form says why we ask. We use your answers only for that reason.</p><h3>When you email us</h3><p>We receive your address and whatever you write.</p><h3>When you only read the website</h3><p>We do not count or follow visitors, show adverts, or set cookies. Only staff who sign in get cookies.</p><h3>To stop floods of messages</h3><p>When you send a form, we keep a scrambled code made from your internet address, and count messages against it for ten minutes. We do not keep the address itself, and old codes are cleared when later messages arrive.</p>", { heading: "What we collect", look: { width: "narrow" } }),
      text("<ul><li>Only CEVA staff whose role allows it can read messages sent through this website.</li><li>We do not sell your information.</li><li>Neon stores the website’s information, and Vercel runs the website. They work for us. Vercel may keep short technical records, such as internet addresses, to keep the website running and safe.</li><li>Information sent through this website is stored in the United States, outside Uganda.</li><li>We may have to share information when the law requires it, or to protect a child or someone in danger.</li></ul>", { heading: "Who can see it, and where it is kept", look: { width: "narrow" } }),
      text("<p>[Needs content from CEVA: how many months messages are kept.] You can ask us to delete your message sooner.</p>", { heading: "How long we keep it", look: { width: "narrow" } }),
      text("<p>You can ask us to:</p><ul><li>tell you what we hold about you, and give you a copy</li><li>correct it</li><li>delete it</li><li>stop using it</li></ul><p>Write to <a href=\"mailto:info@cevacdo.org\">info@cevacdo.org</a>. We will first check that it is really you. We answer within 30 days.</p><p>If you are not happy with our answer, you can complain to Uganda’s Personal Data Protection Office.</p>", { heading: "What you can ask", look: { width: "narrow" } }),
      text("<h3>Children</h3><p>A parent or guardian must agree before we collect a child’s information. If you are under 18, please ask an adult to write to us. If you are in danger, see our <a href=\"/child-safeguarding\">child safeguarding page</a>.</p><h3>Photos and stories</h3><p>We publish a photo or story only when the person agrees. For a child, a parent or guardian must agree. If you see yourself or your child here and want the picture taken down, write to us.</p><h3>People we visit at home</h3><p>When we visit homes to confirm who needs support, we keep a record. [Needs content from CEVA: what is written down, where it is kept, who can see it and for how long.]</p>", { heading: "Children, photos and home visits", look: { width: "narrow" } }),
      text("<p>Some links lead to services with their own privacy rules, such as WhatsApp and PayPal. A video from YouTube or Vimeo loads only when you press play, and that service then learns that you watched it.</p>", { heading: "Other websites", look: { width: "narrow" } }),
    ],
  },
  {
    key: "child-safeguarding", title: "Child safeguarding", path: "/child-safeguarding", publish: false,
    seo: { title: "Child safeguarding | CEVA", description: "How to get help for a child in danger, and how CEVA keeps children safe." },
    note: "Needs content from CEVA: the board’s agreement to these rules, a named safeguarding person with a phone number, and what really happens after a report. It cannot be published while a gap is still marked in the text.",
    blocks: [
      block("Hero", { heading: "Keeping children safe", intro: "Every child has the right to be safe. A child is anyone under 18.", layout: "plain", look: { background: "glow" } }),
      text("<ul><li>Call the police on <a href=\"tel:999\">999</a> or <a href=\"tel:112\">112</a>.</li><li>Call Sauti, the Uganda Child Helpline, on <a href=\"tel:116\">116</a>. It is free and open day and night. Children can call too.</li></ul><p>Please do not wait for an email or website message to be answered.</p>", { heading: "Is a child in danger now?", look: { background: "shaded", width: "narrow" } }),
      text("<p>Tell us if you are worried about a child we work with, or about how anyone at CEVA behaves.</p><p>[Needs content from CEVA: the name and phone number of the safeguarding person, and of someone else to call if the worry is about that person.]</p><p>You do not need proof. Tell us what you saw or heard, when and where. Please do not question the child or look into it yourself.</p>", { heading: "Tell us about a worry", look: { width: "narrow" } }),
      text("<p>[Needs content from CEVA: the board must check and agree each promise below, and correct any that is not what CEVA does.]</p><ul><li>We listen, and take every worry seriously.</li><li>If a child may be in danger, we tell the police or the probation and social welfare officer.</li><li>We share what we are told only with people who need it to protect the child.</li><li>Nobody is punished for raising an honest worry.</li><li>Anyone at CEVA who is accused stops working with children while it is looked into.</li></ul>", { heading: "What we do with a report", look: { width: "narrow" } }),
      text("<p>[Needs content from CEVA: the board must agree these rules, and say how staff and volunteers are checked and trained.]</p><p>Staff, board members, volunteers and visitors must:</p><ul><li>treat every child with respect, and never treat one worse than another</li><li>never hit, shame or threaten a child</li><li>never have any sexual contact with a child, or make sexual remarks</li><li>never be alone with a child where nobody can see them</li><li>never ask for anything in return for help</li><li>report any worry the same day</li></ul>", { heading: "Rules for everyone at CEVA", look: { width: "narrow" } }),
      text("<ul><li>We publish a child’s photo or story only when a parent or guardian agrees, and the child is happy with it.</li><li>We never publish a child’s full name with a photo, school, home or health details.</li><li>We show children with dignity.</li><li>If you want a picture taken down, write to <a href=\"mailto:info@cevacdo.org\">info@cevacdo.org</a>.</li></ul>", { heading: "Photos and stories of children", look: { width: "narrow" } }),
    ],
  },
];

const isPhoto = (v) => Boolean(v && typeof v === "object" && v.photo);

/** Turns the shorthand above into page data. Without `photos`, pictures are left out. */
export function buildPage(page, photos) {
  const swap = (v) => {
    if (isPhoto(v)) return photos?.get(v.photo) ?? null;
    if (Array.isArray(v)) return v.map(swap);
    return v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, swap(x)])) : v;
  };
  const content = page.blocks.map((b, i) => ({ type: b.type, props: { id: `${b.type}-${page.key}-${i}`, ...swap(b.props) } }))
    .filter((b) => photos || b.type !== "Gallery");
  return { schemaVersion: 1, root: { props: {} }, content };
}
