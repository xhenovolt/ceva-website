// CEVA's starting pages. Every fact comes from cevacdo.org or CEVA's organisational
// profile, read on 30 December 2026. Nothing here is borrowed from other charities.

/** Photos from the old site and CEVA's field day. They start private until CEVA confirms consent, unless nobody can be recognised. */
export const PHOTOS = [
  ["group", "events_event1.jpg", "CEVA staff and members in pink and orange shirts, gathered outside a building"],
  ["members", "events_cevaphoto3.jpg", "Members in pink shirts standing behind two seated guests at an indoor meeting"],
  ["table", "events_event2.jpg", "Six people talking around a wooden table under a tree"],
  ["office", "events_cevaphoto2.jpg", "People in discussion around a table in a meeting room"],
  ["outdoor", "events_event5.jpg", "A man speaking to community members seated on plastic chairs outdoors"],
  ["water", "events_cevaphoto4.jpg", "A woman filling yellow jerrycans at a hand pump"],
  ["women", "events_event3.jpg", ""], ["children-1", "events_event4.jpg", ""], ["children-2", "events_event6.jpg", ""],
  ["supplies-1", "misin.jpg", ""], ["supplies-2", "vision.jpg", ""],
  ["gathering", "20260208_133600.jpg", "A large community meeting on the grass under a tree, with the CEVA banner behind"],
  ["listening", "20260208_133747.jpg", "Community members seen from behind, listening to a CEVA speaker outdoors"],
  ["speaker-table", "20260208_133759.jpg", "A CEVA speaker talking beside a table while two colleagues sit next to him"],
  ["women-meeting", "20260208_134926.jpg", "Women sitting together on the grass at a community meeting"],
  ["speaker-group", "20260208_134934.jpg", "A CEVA team member talking to women sitting on the grass"],
  ["speaker", "20260208_135031.jpg", "A CEVA team member in a CEVA shirt speaking outdoors"],
  ["team-materials", "20260208_142347.jpg", "Two CEVA team members reading from lists beside a table of exercise books"],
  ["materials", "20260208_142415.jpg", "Exercise books, pens and pencils stacked on a wooden table and in a box", "NOT_NEEDED"],
  ["books-raised", "20260208_151437.jpg", "People holding up new exercise books in front of the CEVA banner"],
  ["books-group", "20260208_151445.jpg", "A large group with new exercise books under a tree"],
  ["mats", "20260208_155037.jpg", "Women sitting on blue mats in the shade at a village meeting"],
  ["mats-wide", "20260208_155153.jpg", "A village meeting on blue mats under a tree, with two CEVA team members standing"],
  ["village-talk", "20260208_163847.jpg", "A CEVA team member speaking to families in a village"],
  ["village-books", "20260208_164138.jpg", "A village group with new school materials and the CEVA banner"],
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

const DAY = "8 February 2026";
/** The photos of the Gallery page: what visitors read, and the group. Only what can be seen in the photo or is known from CEVA. */
export const GALLERY = [
  ["gathering", "A community meeting under the trees", "Community meetings", DAY],
  ["materials", "Exercise books, pens and pencils, ready to hand out", "Education", DAY],
  ["speaker-group", "Talking with women at a community meeting", "Community meetings", DAY],
  ["women-meeting", "Women listening together", "Community meetings", DAY],
  ["books-raised", "New exercise books, held up high", "Education", DAY],
  ["books-group", "A group with their new exercise books", "Education", DAY],
  ["team-materials", "Our team checks the lists before handing out books", "Education", DAY],
  ["speaker-table", "A CEVA speaker opens the conversation", "Community meetings", DAY],
  ["mats", "Women in the shade at a village meeting", "Community meetings", DAY],
  ["mats-wide", "A village meeting with the CEVA team", "Community meetings", DAY],
  ["village-talk", "Speaking with families in a village", "Community meetings", DAY],
  ["village-books", "A village group with new school materials", "Education", DAY],
  ["group", "CEVA staff and members together", "Our team and members"],
  ["members", "Members welcome guests to an indoor meeting", "Our team and members"],
  ["table", "Talking around a table under a tree", "Our team and members"],
  ["office", "A discussion around the meeting table", "Our team and members"],
  ["outdoor", "Speaking with community members outdoors", "Community meetings"],
  ["water", "Filling jerrycans at a hand pump", "Water"],
];
/** Videos from CEVA's own YouTube channel that CEVA already shows on other pages. */
export const FILMS = [
  { videoUrl: "https://www.youtube.com/watch?v=dBAKexwa94c", caption: "Joy over new exercise books", group: "Education" },
  { videoUrl: "https://www.youtube.com/watch?v=ZWZq2FQJCrk", caption: "Mothers speak about CEVA’s work", group: "Community meetings" },
  { videoUrl: "https://www.youtube.com/shorts/tB2XvMCJvqU", caption: "A message from our CEO", group: "Our team and members" },
];

const PROGRAMMES = [
  {
    slug: "advocacy", icon: "voice", title: "Advocacy", photo: "listening",
    short: "Community meetings where people learn their rights and responsibilities, and how to hold leaders to account.",
    intro: "We help people know their rights, speak with one voice, and be heard by the leaders who serve them.",
    body: "<h3>Learning together</h3><p>We hold community gatherings about public policies, rights and responsibilities, so that people are able to ask for accountability from those in charge of services.</p><h3>Speaking to those responsible</h3><p>We speak up for vulnerable people through lobbying and partnerships. We engage the officials responsible for local services, and look at the quality of the staff and services people receive.</p>",
    why: "<p>Clinics, schools, roads and water points belong to the people who use them. But it is hard to ask for better when you do not know what you are entitled to, whom to ask, or whether anyone will listen.</p><p>One person asking can be ignored. A community that knows its rights, agrees on what matters most and speaks together is much harder to ignore. That is what the words in our name mean: citizen education first, then voice, then action.</p>",
    steps: [["Learn","We bring people together to talk about public policies, and about their rights and responsibilities."],["Agree","Neighbours share the problems they face and decide which ones to raise first."],["Speak","We open a conversation between the community and the people responsible for the service."],["Follow up","We look at the quality of the staff and services people receive."]],
    questions: [["Is this about politics?","It is about services and rights: what people should receive, and who is responsible for it."],["Who is it for?","Anyone in the communities where we work. We take special care to speak up for people who are rarely heard."]],
  },
  {
    slug: "youth-and-women", icon: "people", title: "Youth and women’s empowerment", photo: "speaker-group",
    short: "Awareness, skills training and economic projects that help young people and women support themselves.",
    intro: "People go through many challenges. Together we can thrive and grow stronger.",
    body: "<h3>What we do</h3><ul><li>Regular awareness programmes that encourage a change of mindset</li><li>Economic empowerment projects</li><li>Skills training, so that people can support themselves</li></ul><p>CEVA was formed so that young people and women have the knowledge and skills to handle the challenges they meet every day.</p>",
    why: "<p>Young people and women carry much of the daily work of a home, and often have the least say and the least money of their own. When someone can earn, save and make decisions, the whole household is steadier.</p><p>While volunteering in Mayuge, our founder saw young people leaving school early, early marriage, teenage pregnancy, child labour and violence. CEVA was formed in answer to that.</p><h3>Keeping young people in school</h3><p>We speak out against child pregnancy, leaving school early and early marriage. We talk openly about the harm that can follow, including HIV and the neglect of children.</p>",
    steps: [["Talk","Regular awareness sessions encourage people to see what they could do, and not only what stands in the way."],["Train","People learn practical skills they can use to support themselves."],["Start","Economic projects help them put those skills to work."],["Keep going","Saving groups give members a place to save, learn and encourage each other."]],
    questions: [["Do men take part?","Our focus is on young people and women, but a change at home needs everyone. Men who want to support this work are welcome to write to us."],["Which skills are taught?","Write to us to ask what is running now and how to take part."]],
  },
  {
    slug: "vulnerable-children-and-women", icon: "care", title: "Support for vulnerable children and women", photo: "materials",
    short: "Home visits, school materials, clothes, medical help and more for the people who need it most.",
    intro: "We find the children, mothers and older people who most need support, and visit them at home.",
    body: "<h3>How we work</h3><p>We identify vulnerable children, orphans, widows, child mothers and older people. We visit their homes to confirm their situation and keep a record.</p><h3>The support we give</h3><ul><li>School materials and clothes</li><li>Medical help</li><li>Shelter</li><li>Seedlings and loans</li></ul>",
    why: "<p>A child without books or clothes finds it hard to stay in school. A mother who is unwell, widowed or very young may have nobody to turn to. Small, practical help at the right time can stop a hard month from becoming a hard life.</p><p>Our current project in Iganga supports the education of vulnerable children and empowers vulnerable mothers, because the two belong together. When a mother can earn, her children are more likely to stay in class.</p>",
    steps: [["Find","We identify children, orphans, widows, child mothers and older people who need support."],["Visit","We go to their homes to confirm the situation, and keep a record."],["Help","We give what is needed most, such as school materials, clothes, medical help or shelter."],["Strengthen","Seedlings, loans and saving groups help families to stand on their own."]],
    questions: [["How do you decide who gets help?","We visit people at home first. That way help goes to those who need it most, and we understand what kind of help will matter."],["Can I tell you about a family in need?","Yes. Write to us with the area and how to reach you. Please do not send a child’s full name or photo by email."],["How are children protected?","We never publish a child’s full name with a photo, school, home or health details, and we show a child’s picture only when a parent or guardian agrees."]],
  },
  {
    slug: "ending-violence-against-women", icon: "shield", title: "Ending violence against women", photo: "office",
    short: "Legal awareness, and honest conversations about the causes and dangers of violence at home.",
    intro: "Domestic and gender-based violence harm women in our community. We work to end them.",
    body: "<h3>What we do</h3><ul><li>Legal awareness campaigns</li><li>Awareness of the causes and dangers of domestic violence</li><li>Conversations about how oppressing women affects the whole home</li></ul><p>We work for equity and equality for all women.</p>",
    why: "<p>Violence at home hurts the person it is aimed at, and everyone who sees it. It keeps women from work, children from learning and families from peace. Too often it is treated as a private matter, so nobody speaks.</p><p>We believe that women and men are equal, and that the law protects everyone. Knowing that is the first step to getting help, and to stopping the harm.</p>",
    steps: [["Explain the law","Legal awareness campaigns help people know what the law says and where they stand."],["Talk about causes","We speak honestly about what leads to violence, and how dangerous it is."],["Look at the home","We talk about how holding women back affects children, income and the whole family."],["Work for equality","We keep working for fairness and equality for all women."]],
    questions: [["I am in danger. What should I do?","If you are in danger now, call the police on 999 or 112. If a child is in danger, call the Uganda Child Helpline free on 116. Please do not wait for an answer to an email."],["Can I ask for a session in my community?","Yes. Write to us and tell us where you are and who would come."]],
  },
  {
    slug: "savings-and-loans", icon: "savings", title: "Savings and loan associations", photo: "mats-wide",
    short: "Groups that save together, support each other and start small businesses.",
    intro: "Saving groups help people put money aside, learn together and start earning.",
    body: "<h3>Saving as a group</h3><p>In the sub-counties where we work, the members we identify form saving groups. They save, support each other to start a business or project, and share what they know about earning, saving and spending.</p><h3>Ways to earn</h3><p>Members take up work such as growing vegetables, keeping poultry and keeping rabbits.</p><h3>So far</h3><p>73 people have been trained in savings and loans, and 28 of them have started businesses.</p>",
    why: "<p>Without savings, one illness or one failed harvest can undo years of work. Many people have no bank nearby, or too little to open an account. A group of neighbours who save together can change that, using money they already have and trust they already share.</p><p>Saving groups also bring people together often. Members learn from one another how to earn, how to save and how to spend wisely.</p>",
    steps: [["Form a group","People we have identified in the places where we work come together as members."],["Save","Everyone learns the value of putting something aside, little by little."],["Learn","The group shares what it knows about earning, saving and spending."],["Start","Members support each other to begin a project or a small business."]],
    questions: [["What kinds of business do members start?","Members take up work such as growing vegetables, keeping poultry and keeping rabbits."],["How many people have taken part?","CEVA has trained 73 people in savings and loans, and 28 of them have started businesses."],["Can my group ask for training?","Yes. Write to us and tell us where your group meets and how many of you there are."]],
  },
  {
    slug: "environment-and-water", icon: "leaf", title: "Environment and water conservation", photo: "water",
    short: "Planting trees, protecting wetlands, handling waste well and cooking with cleaner fuel.",
    intro: "Caring for land and water is part of caring for people.",
    body: "<h3>What we encourage</h3><ul><li>Planting trees and protecting vegetation</li><li>Protecting wetlands and speaking up against deforestation</li><li>Disposing of rubbish properly</li><li>Using biogas systems, or fuel made from waste, in place of charcoal and firewood</li></ul><p>We also speak up for better health, safe water, sanitation and hygiene.</p>",
    why: "<p>Most families here depend on the land and on clean water. When trees are cut and wetlands are drained, the soil dries out, floods grow worse and water becomes harder to find. Smoke from charcoal and firewood fills kitchens, and rubbish left in the open spreads disease.</p><p>Each of these problems has an answer that a household or a village can begin with today.</p>",
    steps: [["Plant","We encourage people to plant trees and keep the vegetation they have."],["Protect","We speak up for wetlands and against deforestation."],["Clean up","We encourage people to throw rubbish away properly, and to make use of waste."],["Cook cleaner","We encourage biogas, and fuel made from waste, which can also be sold."]],
    questions: [["How is this linked to health?","Safe water, clean surroundings and good hygiene prevent illness. That is why we speak up for water, sanitation and hygiene alongside the environment."],["What can I do at home?","Plant a tree, keep rubbish out of wetlands and drains, and separate waste that can be used again."]],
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

/** How the pieces fit together, from the activities in the profile. */
const HOW = block("Cards", { heading: "How change happens here", layout: "grid", look: { spacing: "large" }, items: [
  { title: "We listen", icon: "voice", body: "Community meetings are where our work begins. People tell us what is hard, and what they already do well." },
  { title: "We visit", icon: "home", body: "We go to people’s homes to understand their situation before we offer support." },
  { title: "We support", icon: "care", body: "School materials, clothes, medical help and shelter meet the most urgent needs." },
  { title: "We build strength", icon: "savings", body: "Skills, seedlings and saving groups help families earn for themselves." },
] });
const WHO = block("Cards", { heading: "The people we stand with", layout: "carousel", look: { background: "glow" }, items: [
  { title: "Orphans", icon: "care", body: "Children who have lost a parent, and need care, safety and a place in school." },
  { title: "Street children", icon: "shield", body: "Children without a safe home, who need protection and someone to trust." },
  { title: "Child mothers", icon: "book", body: "Girls who became mothers too early, and still have a future to build." },
  { title: "Single mothers", icon: "people", body: "Women raising children alone, who want to earn and provide." },
  { title: "Widows", icon: "home", body: "Women rebuilding a home and an income after a loss." },
  { title: "Older people", icon: "hand", body: "People who have given a lifetime to their families and now need support themselves." },
] });

/** The form on the contact page. Answers arrive in the inbox of the admin area. */
export const CONTACT_FORM = {
  id: "contact-form", name: "Contact CEVA",
  fields: [
    { id: "name", kind: "shortText", label: "Your name", help: "", required: true, options: [] },
    { id: "email", kind: "email", label: "Email address", help: "Give an email address or a phone number, so that CEVA can reply.", required: false, options: [] },
    { id: "phone", kind: "phone", label: "Phone number", help: "", required: false, options: [] },
    { id: "about", kind: "choice", label: "What is it about?", help: "", required: true, options: ["Asking for support", "Giving", "Volunteering", "Working together", "Something else"] },
    { id: "message", kind: "longText", label: "Your message", help: "Please do not give a child’s full name or health details.", required: true, options: [] },
  ],
  settings: { why: "CEVA uses these details only to read and answer your message.", button: "Send message", thanks: "Thank you. CEVA has received your message." },
};

export const PAGES = [
  {
    key: "home", title: "Home", path: "/", publish: true,
    seo: { title: "CEVA Community Development Organization, Iganga, Uganda", description: "CEVA helps women, young people and vulnerable children in Iganga, Uganda through education, savings groups, advocacy and practical support." },
    blocks: [
      block("Slides", {
        label: "CEVA’s work", seconds: "7", look: { spacing: "small", width: "wide" },
        items: [
          { heading: "United to prosper", body: "CEVA is a community organisation in Iganga, Uganda. We help women, young people and vulnerable children build better lives.", picture: pic("gathering"), buttonLabel: "See what we do", buttonLink: "/what-we-do" },
          { heading: "One voice is louder than many whispers", body: "When people know their rights and responsibilities, they can speak together, and leaders can act.", picture: pic("speaker-group"), buttonLabel: "Read about advocacy", buttonLink: "/what-we-do/advocacy" },
          { heading: "73 people trained to save. 28 new businesses.", body: "Savings groups help members put money aside, support each other and start earning.", picture: pic("mats-wide"), buttonLabel: "How saving groups work", buttonLink: "/what-we-do/savings-and-loans" },
        ],
      }),
      block("Cards", { layout: "lifted", items: [
        { title: "Give", icon: "gift", body: "Support the education of vulnerable children and the work of vulnerable mothers.", linkLabel: "How to give", href: "/get-started" },
        { title: "Volunteer", icon: "hand", body: "Offer your time and skills to people in Iganga.", linkLabel: "Offer your time", href: "/get-started" },
        { title: "Partner with us", icon: "partner", body: "We work with organisations that share our aims, for the good of families and communities.", linkLabel: "Talk to us", href: "/contact" },
      ] }),
      text("<p>CEVA stands for <strong>Citizen Education, Voice and Action</strong>. We believe that when citizens are informed about policies, rights and responsibilities, they can raise their voices together, and the people responsible can act.</p><p>We are based in Iganga, and we work with our own neighbours. We listen first, and we visit people at home. Our motto is short: <strong>united to prosper</strong>.</p><p><a href=\"/about\">Read how CEVA began</a></p>", { heading: "What our name means", look: { width: "narrow" } }),
      block("Numbers", { heading: "What we have done together", items: NUMBERS, source: "Figures reported by CEVA.", look: { background: "dusk" } }),
      block("Cards", { heading: "Six ways we work", layout: "carousel", items: programmeCards(), look: { background: "glow", spacing: "large" } }),
      HOW,
      block("ImageText", { heading: "Books in hand, ready to learn", body: "<p>Education is at the centre of our current project in Iganga. A child with books, pens and someone who believes in them has a real reason to come back to class.</p><p>We support the education of vulnerable children, and we work with their mothers too, so that help today becomes strength for tomorrow.</p>", picture: pic("materials"), side: "right", buttonLabel: "How we support children", buttonLink: "/what-we-do/vulnerable-children-and-women", look: { background: "shaded" } }),
      WHO,
      block("Gallery", { heading: "In the community", layout: "carousel", items: ["gathering", "women-meeting", "speaker", "books-raised", "mats", "village-talk", "water"].map((k) => ({ picture: pic(k) })) }),
      block("Entries", { heading: "Coming up", type: "event", which: "coming", limit: "6", empty: "", moreLabel: "See all events", moreLink: "/events", look: { background: "shaded" } }),
      block("Entries", { heading: "Latest news", type: "news", limit: "6", empty: "", moreLabel: "See all news", moreLink: "/news" }),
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
      text("<p>CEVA Community Development Organization is based in the Northern Division of Iganga Municipality, in the Eastern Region of Uganda. We are part of the community we serve.</p><p>We began with a simple idea. When people understand public policies, and their own rights and responsibilities, they can raise their voices together. Then the people responsible for services can act. That is why our name brings together <strong>citizen education</strong>, <strong>voice</strong> and <strong>action</strong>.</p><p>Knowledge is only part of it. A family that is hungry, unwell or unable to pay for school needs practical help as well. So we do both: we speak up, and we lend a hand.</p>", { heading: "Who we are", look: { width: "narrow" } }),
      block("Timeline", { heading: "How CEVA began", look: { background: "shaded" }, items: [
        { when: "2019", title: "Work begins in Mayuge District", body: "The first work tackled stigma facing child mothers and people living with HIV/AIDS, and neglected tropical diseases such as bilharzia and intestinal worms." },
        { when: "2019 to 2020", title: "An idea takes shape", body: "While volunteering in Mayuge, Mr. Kyakuva Joshua Robert saw young people leaving school early, early marriage, teenage pregnancy, child labour and violence, many of them made worse by COVID-19. He set out to form an organisation where people could come together and speak with one voice." },
        { when: "During COVID-19", title: "Food for families", body: "CEVA gave food to more than 100 households when the pandemic made daily life harder." },
        { when: "Today", title: "Working in Iganga District", body: "CEVA works in Nakigo Sub-county, Bulamagi Sub-county and the Northern Division of Iganga Municipality. The current project supports the education of vulnerable children and empowers vulnerable mothers." },
      ] }),
      block("Cards", { heading: "What we value", layout: "carousel", items: [
        { title: "Integrity", icon: "shield", body: "We do what we say, and we are honest when something does not work." },
        { title: "Local ownership", icon: "home", body: "The people who live with a problem should lead the way in solving it." },
        { title: "Transparency and accountability", icon: "voice", body: "We ask leaders to answer for their work, so we must answer for ours." },
        { title: "Sustainability", icon: "leaf", body: "We look for change that lasts after a project ends." },
        { title: "Teamwork and hard work", icon: "people", body: "We go further together, and we put in the effort." },
        { title: "Generosity, love and empathy", icon: "care", body: "We treat every person with kindness and respect." },
        { title: "Faithfulness", icon: "hand", body: "We stay true to our purpose and to the people who trust us." },
      ] }),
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
      block("Hero", { heading: "Practical help, and the skills to go further", intro: "We work with widows, older people, child mothers, single mothers, orphans and street children.", picture: pic("village-talk"), look: { background: "glow" } }),
      block("Cards", { heading: "Our six areas of work", layout: "rows", items: programmeCards() }),
      HOW,
      WHO,
      block("Numbers", { heading: "Results so far", items: NUMBERS, source: "Figures reported by CEVA.", look: { background: "dusk" } }),
      join({ look: { background: "accent" } }),
    ],
  },
  ...PROGRAMMES.map((p) => ({
    key: `programme-${p.slug}`, title: p.title, path: `/what-we-do/${p.slug}`, publish: true,
    seo: { title: `${p.title} | CEVA`, description: p.short },
    blocks: [
      block("Hero", { heading: p.title, intro: p.intro, picture: pic(p.photo), look: { background: "glow" } }),
      text(p.why, { heading: "Why it matters", look: { width: "narrow" } }),
      text(p.body, { look: { background: "shaded", width: "narrow" } }),
      block("Timeline", { heading: "How it works", look: { width: "narrow" }, items: p.steps.map(([title, body], i) => ({ when: `Step ${i + 1}`, title, body })) }),
      block("Questions", { heading: "Questions people ask", look: { background: "glow", width: "narrow" }, items: p.questions.map(([question, answer]) => ({ question, answer })) }),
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
      text("<p><strong>Children.</strong> More than 200 children have been supported, including children in school. More than 100 have received mattresses, blankets and mosquito nets, for warmer, safer nights.</p><p><strong>Livelihoods.</strong> 73 people have been trained in savings and loans. 28 of them have already started businesses, such as growing vegetables or keeping poultry and rabbits.</p><p><strong>Hard times.</strong> When COVID-19 made daily life harder, more than 100 households received food.</p><p>These figures are reported by CEVA.</p>", { heading: "What the numbers mean", look: { width: "narrow" } }),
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
      block("Hero", { heading: "There is a place for you here", intro: "Tell us how you would like to help.", mainLabel: "Email CEVA", mainLink: "mailto:info@cevacdo.org", picture: pic("team-materials"), look: { background: "glow" } }),
      block("Cards", { heading: "Three ways to help", layout: "grid", items: [
        { title: "Give", icon: "gift", body: "Support the education of vulnerable children and the work of vulnerable mothers. Write to us to ask how to give.", linkLabel: "Ask how to give", href: "mailto:info@cevacdo.org?subject=Giving%20to%20CEVA" },
        { title: "Volunteer", icon: "hand", body: "Offer your time and skills to people in Iganga.", linkLabel: "Offer your time", href: "mailto:info@cevacdo.org?subject=Volunteering%20with%20CEVA" },
        { title: "Partner with us", icon: "partner", body: "We work with organisations that share our aims, for the good of families and communities.", linkLabel: "Talk to us", href: "/contact" },
      ] }),
      block("Cards", { heading: "Skills that help", layout: "grid", look: { background: "glow" }, items: [
        { title: "Teaching and tutoring", icon: "book", body: "Help children and young people with their learning." },
        { title: "Health and hygiene", icon: "water", body: "Share knowledge about health, safe water and hygiene." },
        { title: "Business and money", icon: "savings", body: "Help saving groups with bookkeeping, planning and selling." },
        { title: "Farming and nature", icon: "leaf", body: "Pass on skills in growing food, keeping animals and planting trees." },
      ] }),
      block("Questions", { heading: "Before you write", look: { width: "narrow" }, items: [
        { question: "I do not live in Iganga. Can I still help?", answer: "Yes. You can give, share our work, or offer skills from a distance. Tell us what you have in mind." },
        { question: "Can I give things in place of money?", answer: "Possibly. Please ask first, so that we can tell you what is needed now." },
        { question: "Can our organisation work with CEVA?", answer: "Yes. We cooperate with organisations that share our aims. Tell us who you are, where you work and what you would like to do together." },
        { question: "How do I know a request for money is really from CEVA?", answer: "If anything seems unusual, write to info@cevacdo.org before you send money." },
      ] }),
      block("Cards", { heading: "The work you would support", layout: "carousel", items: programmeCards(), look: { background: "shaded" } }),
    ],
  },
  {
    key: "contact", title: "Contact us", path: "/contact", publish: true,
    seo: { title: "Contact CEVA", description: "How to reach CEVA Community Development Organization in Iganga, Uganda." },
    note: "Needs content from CEVA: the correct phone number and street address. The old site shows three different ones.",
    blocks: [
      block("Hero", { heading: "Talk to us", intro: "Our work is in Iganga Municipality and Iganga District, in the Eastern Region of Uganda.", mainLabel: "Write to us", mainLink: "#write-to-us", otherLabel: "info@cevacdo.org", otherLink: "mailto:info@cevacdo.org", layout: "plain", look: { background: "glow" } }),
      block("Cards", { heading: "What would you like to do?", layout: "grid", items: [
        { title: "Ask for support", icon: "care", body: "Tell us which area you live in, what is happening and how to reach you.", linkLabel: "Ask for support", href: "#write-to-us" },
        { title: "Work with us", icon: "partner", body: "Organisations, schools, churches, mosques and groups are welcome to write.", linkLabel: "Suggest working together", href: "#write-to-us" },
        { title: "Help out", icon: "hand", body: "See the ways to give and to volunteer.", linkLabel: "Ways to help", href: "/get-started" },
      ] }),
      block("Form", { heading: "Write to us", intro: "Your message goes straight to CEVA.", form: { id: CONTACT_FORM.id, name: CONTACT_FORM.name }, look: { anchor: "write to us", background: "shaded", width: "narrow" } }),
      // The town only. CEVA still has to say where its office is, and staff then move the pin themselves.
      block("Map", { heading: "Where we work", spot: { lat: 0.6092, lng: 33.4686, zoom: 13, name: "Iganga, Uganda", pin: false }, words: "Our work is in Iganga Municipality and Iganga District, in the Eastern Region of Uganda. Please write to us before you travel, so that someone is there to meet you." }),
      block("Questions", { heading: "Good to know", look: { background: "glow", width: "narrow" }, items: [
        { question: "Where does CEVA work?", answer: "In Nakigo Sub-county, Bulamagi Sub-county and the Northern Division of Iganga Municipality. Our first work, in 2019, was in Mayuge District." },
        { question: "Someone is in danger now. Who should I call?", answer: "Call the police on 999 or 112. For a child, call the Uganda Child Helpline free on 116, day or night. Please do not wait for an answer to a message." },
        { question: "What should I leave out of a message?", answer: "Please do not send a child’s full name, photo or health details. Tell us the area and how to reach you." },
      ] }),
      join(),
    ],
  },
  {
    key: "events", title: "Events", path: "/events", publish: true,
    seo: { title: "Events | CEVA", description: "Community meetings, trainings and other events by CEVA in Iganga, Uganda." },
    blocks: [
      block("Hero", { heading: "Come and join us", intro: "Community meetings, trainings and other events by CEVA.", layout: "plain", look: { background: "glow", spacing: "small" } }),
      block("Entries", { heading: "Coming up", type: "event", which: "coming", layout: "grid", limit: "12", empty: "No events are planned just now. Please look again soon." }),
      block("Entries", { heading: "Past events", type: "event", which: "past", layout: "grid", limit: "12", empty: "", look: { background: "shaded" } }),
      join(),
    ],
  },
  {
    key: "news", title: "News", path: "/news", publish: true,
    seo: { title: "News | CEVA", description: "News and photos from CEVA’s work with families in Iganga, Uganda." },
    blocks: [
      block("Hero", { heading: "News from CEVA", intro: "What has been happening in the communities where we work.", layout: "plain", look: { background: "glow", spacing: "small" } }),
      block("Entries", { type: "news", layout: "grid", limit: "48", empty: "There is no news just now. Please look again soon." }),
      block("Entries", { heading: "Photo albums", type: "album", layout: "carousel", limit: "12", empty: "", look: { background: "shaded" } }),
      join(),
    ],
  },
  {
    key: "gallery", title: "Gallery", path: "/gallery", publish: false, seo: {},
    note: "Needs content from CEVA: consent for each photo, and captions.",
    blocks: [
      block("Hero", { heading: "Our work in pictures", intro: "Photos and videos of our work with families in Iganga, Uganda. Choose a group to see only what interests you, and press a photo to see it large.", layout: "plain", look: { background: "glow", spacing: "small" } }),
      block("Gallery", { layout: "grid", items: GALLERY.flatMap(([key, caption, group, about = ""], i) => [...(i % 4 === 1 && FILMS[(i - 1) / 4] ? [FILMS[(i - 1) / 4]] : []), { picture: pic(key), caption, group, about }]) }),
    ],
  },
  {
    key: "donate", title: "Donate", path: "/donate", publish: true,
    seo: { title: "Donate to CEVA", description: "Give to CEVA’s work with vulnerable children, women and families in Iganga, Uganda. See the ways to give and what your gift supports." },
    note: "Needs content from CEVA: what a certain amount pays for, and whether givers get a receipt.",
    blocks: [
      block("Hero", { heading: "Give to CEVA", intro: "Your gift supports vulnerable children, women and families in Iganga, Uganda.", mainLabel: "See the ways to give", mainLink: "#ways-to-give", mainTone: "donate", otherLabel: "Watch our work", otherLink: "#watch", layout: "over", videoUrl: FILMS[0].videoUrl, look: { width: "edge", anchor: "top" } }),
      block("Campaign", { buttonLink: "#ways-to-give", look: { background: "glow" } }),
      block("Donate", { heading: "Ways to give", intro: "Please copy the details exactly, and check them again before you send.", look: { anchor: "ways to give" } }),
      block("Gallery", { heading: "See the work for yourself", intro: "Short videos from CEVA’s own channel. Press “Play with sound” to hear people speak.", layout: "carousel", choose: false, items: [FILMS[1], FILMS[0], FILMS[2]], look: { background: "shaded", anchor: "watch" } }),
      block("Cards", { heading: "How help reaches a family", layout: "grid", style: "open", items: [["Find", "people"], ["Visit", "home"], ["Help", "gift"], ["Strengthen", "leaf"]].map(([title, icon], i) => ({ title, icon, body: PROGRAMMES.find((p) => p.slug === "vulnerable-children-and-women").steps[i][1] })) }),
      block("Cards", { heading: "The work your gift supports", layout: "carousel", seconds: "7", items: programmeCards(), look: { background: "shaded" } }),
      block("Cards", { heading: "Other ways to give", layout: "grid", items: [
        { title: "Give things", icon: "gift", body: "Please ask first, so that we can tell you what is needed now.", linkLabel: "Ask what is needed", href: "/contact" },
        { title: "Give your time", icon: "hand", body: "Offer your time and skills to people in Iganga.", linkLabel: "See how to help", href: "/get-started" },
        { title: "Give as an organisation", icon: "partner", body: "We work with organisations that share our aims, for the good of families and communities.", linkLabel: "Talk to us", href: "/contact" },
      ] }),
      block("Share", { heading: "Tell others", body: "If you cannot give now, you can still help by sharing this page.", message: "See how to support vulnerable children, women and families in Iganga, Uganda:", look: { background: "dusk" } }),
      block("Questions", { heading: "Before you give", look: { background: "glow", width: "narrow" }, items: [
        { question: "How do I know these details are really from CEVA?", answer: "Use only the details on this page. If anyone sends you other payment details in our name, do not pay. Ask us first, through our contact page." },
        { question: "Will you ask me for my card number, PIN or password?", answer: "No. This website never asks for them, and nobody from CEVA should. If someone does, do not answer, and tell us." },
        { question: "Can I say what my gift is for?", answer: "Write to us before you give, so that we can tell you what is possible." },
      ] }),
    ],
  },
  {
    key: "privacy", title: "Privacy", path: "/privacy", publish: false,
    seo: { title: "Privacy | CEVA", description: "What this website collects, why, who can see it, and how to ask CEVA to change or delete it." },
    note: "Needs content from CEVA: how long messages are kept, who answers privacy questions, how records of home visits are kept, and a legal review. It cannot be published while a gap is still marked in the text.",
    blocks: [
      block("Hero", { heading: "Your privacy", intro: "What this website collects, why, and what you can ask us to do with it.", layout: "plain", look: { background: "glow" } }),
      text("<p>[Needs content from CEVA: a legal review under Uganda’s Data Protection and Privacy Act, 2019, and the date of this version.]</p><p>This page is from CEVA Community Development Organization in Iganga, Uganda. Write to <a href=\"mailto:info@cevacdo.org\">info@cevacdo.org</a> with any question about your information. [Needs content from CEVA: the name or role of the person who answers.]</p>", { heading: "Who we are", look: { width: "narrow" } }),
      text("<h3>When you fill in a form</h3><p>We keep the answers you give and the time you sent them. Each form says why we ask. We use your answers only for that reason.</p><h3>When you email us</h3><p>We receive your address and whatever you write.</p><h3>When you only read the website</h3><p>We count how many people open each page, the kind of device, the country, and the website or app they came from. For this we make a scrambled code from the internet address and the kind of browser. The key to it changes every day and is then deleted, so the code cannot lead back to anyone. We do not keep the internet address, and we show no adverts. The numbers are deleted after about 13 months.</p><h3>Cookies</h3><p>One small cookie remembers your answer to our cookie question. If you accept, a second one lets us see that the same browser came back. It lasts 180 days. You can change your answer at any time with “Cookie choices” at the bottom of every page. Staff who sign in get cookies that keep them signed in.</p><h3>To stop floods of messages</h3><p>When you send a form, we keep a scrambled code made from your internet address, and count messages against it for ten minutes. We do not keep the address itself, and old codes are cleared when later messages arrive.</p>", { heading: "What we collect", look: { width: "narrow" } }),
      text("<ul><li>Only CEVA staff whose role allows it can read messages sent through this website.</li><li>We do not sell your information.</li><li>Neon stores the website’s information, and Vercel runs the website. They work for us. Vercel may keep short technical records, such as internet addresses, to keep the website running and safe.</li><li>Information sent through this website is stored in the United States, outside Uganda.</li><li>We may have to share information when the law requires it, or to protect a child or someone in danger.</li></ul>", { heading: "Who can see it, and where it is kept", look: { width: "narrow" } }),
      text("<p>[Needs content from CEVA: how many months messages are kept.] You can ask us to delete your message sooner.</p>", { heading: "How long we keep it", look: { width: "narrow" } }),
      text("<p>You can ask us to:</p><ul><li>tell you what we hold about you, and give you a copy</li><li>correct it</li><li>delete it</li><li>stop using it</li></ul><p>Write to <a href=\"mailto:info@cevacdo.org\">info@cevacdo.org</a>. We will first check that it is really you. We answer within 30 days.</p><p>If you are not happy with our answer, you can complain to Uganda’s Personal Data Protection Office.</p>", { heading: "What you can ask", look: { width: "narrow" } }),
      text("<h3>Children</h3><p>A parent or guardian must agree before we collect a child’s information. If you are under 18, please ask an adult to write to us. If you are in danger, see our <a href=\"/child-safeguarding\">child safeguarding page</a>.</p><h3>Photos and stories</h3><p>We publish a photo or story only when the person agrees. For a child, a parent or guardian must agree. If you see yourself or your child here and want the picture taken down, write to us.</p><h3>People we visit at home</h3><p>When we visit homes to confirm who needs support, we keep a record. [Needs content from CEVA: what is written down, where it is kept, who can see it and for how long.]</p>", { heading: "Children, photos and home visits", look: { width: "narrow" } }),
      text("<p>Some links lead to services with their own privacy rules, such as WhatsApp and PayPal. A video from YouTube starts by itself, without sound, when it comes into view. A video from TikTok, Facebook or Vimeo loads only when you press play. That service then learns that you watched it, and may keep its own information in your browser. If your device asks for less movement or less data, no video starts by itself. Some photos are kept on other websites, which can see that a browser asked for them.</p>", { heading: "Other websites", look: { width: "narrow" } }),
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

/** News that waits for CEVA to fill the gaps. */
export const NEWS = [{
  key: "school-materials-2026", title: "School materials for children in our communities", slug: "school-materials-for-children", photo: "materials",
  note: "Needs content from CEVA: the villages, how many children received materials, who paid for them, and whether 8 February 2026 is right. The date comes from the photos.",
  date: "2026-02-08", summary: "Families met under the trees as the CEVA team shared exercise books, pens and pencils.", topics: "Education, Children",
  body: "<p>On 8 February 2026, families gathered outdoors to meet the CEVA team. After time to talk and listen, exercise books, pens and pencils were handed out.</p><p>[Needs content from CEVA: the names of the villages, how many children received materials, and who made it possible.]</p><p>Supporting the education of vulnerable children is at the centre of our current project in Iganga. Books alone do not keep a child in school, but they are a good start.</p>",
}];

const isPhoto = (v) => Boolean(v && typeof v === "object" && v.photo);

/** Turns the shorthand above into page data. Pictures that are not in `photos` are left out, with the parts that need them. */
export function buildPage(page, photos) {
  const swap = (v) => {
    if (isPhoto(v)) return photos?.get(v.photo) ?? null;
    if (Array.isArray(v)) return v.map(swap);
    return v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, swap(x)])) : v;
  };
  const content = page.blocks.map((b, i) => ({ type: b.type, props: { id: `${b.type}-${page.key}-${i}`, ...swap(b.props) } }));
  for (const { type, props } of content) if (type === "Gallery") props.items = props.items.filter((item) => item.picture || item.videoUrl);
  const shown = content.filter(({ type, props }) => (type === "Gallery" ? props.items.length > 0 : type !== "ImageText" || props.picture));
  return { schemaVersion: 1, root: { props: {} }, content: shown };
}
