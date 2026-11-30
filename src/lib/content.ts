/*
  Public website copy for the National December Retreat 2026.
  Theme centre: God's Perfect Gift (Romans 6:23).
*/

export const SCRIPTURE_TEXT =
  "For the wages of sin is death; but the gift of God is eternal life through Jesus Christ our Lord.";

export const SCRIPTURE_VERSION = "KJV";

/* Taken from the church’s past flyers. Please confirm it is still correct. */
export const HQ_ADDRESS = "2/4 Christ Disciples Street, Aswani-Isolo, Lagos";

export const DIRECTIONS_URL =
  "https://www.google.com/maps/search/?api=1&query=Covenant+Camp+Ground+Olowotedo+Mowe+Ogun+State";

/* ---------- Homepage hero ---------- */

export const HERO = {
  eyebrow: "National December Retreat 2026",
  heading: "God’s Perfect Gift",
  support:
    "This Christmas, look beyond the season and encounter the Giver behind it. Before we ever thought of giving, God gave first. Join us for four days of worship, fellowship, devotion and an encounter with the perfect gift of God.",
  primaryCta: "Register Now",
  secondaryCta: "Explore the Retreat",
} as const;

/* ---------- About ---------- */

export const ABOUT = {
  eyebrow: "About the retreat",
  heading: "More Than a Christmas Gathering",
  paragraphs: [
    "Christmas is widely celebrated as a season of giving. We exchange gifts, extend kindness and remember the people who matter to us.",
    "But long before we ever wrapped a gift or reached out to someone, God had already demonstrated the greatest expression of giving. He gave His Son, Jesus Christ, so that through Him we might receive salvation and eternal life.",
    "The National December Retreat 2026, themed God’s Perfect Gift, is an invitation to step away from the rush of the season and turn our attention to the Giver behind it. It is an opportunity to gather in worship, deepen our devotion, renew our hearts and receive all that God has prepared for us.",
    "Come with expectation. Come with someone. Come ready to encounter the Giver of perfect gifts.",
  ],
} as const;

/* ---------- Theme ---------- */

export const THEME_COPY = {
  eyebrow: "Theme",
  heading: "God’s Perfect Gift",
  paragraphs: [
    "We have all received gifts. Some brought us joy. Some were forgotten. Some remained with us for a season before fading away.",
    "But there is a Giver whose gift is unlike anything else. God did not wait for us to become worthy before He gave. While we were still in sin, He gave His only Son.",
    "His gift was not something we could earn or purchase. It was freely given through His love. This is the heart of God’s Perfect Gift.",
    "Before you ask, He has already demonstrated His generosity. Before you give, He has already given first. This December, come and turn your attention to the Giver behind the season.",
  ],
} as const;

/* ---------- Programme overview ---------- */

export const PROGRAMME = {
  eyebrow: "Programme overview",
  heading: "Four Days. One Perfect Gift.",
  paragraphs: [
    "Set aside four days to step away from the distractions of everyday life and focus on God.",
    "The National December Retreat brings us together for worship, fellowship, devotion and a renewed encounter with the goodness of God. Whether you are coming with family, friends or on your own, make room for this special gathering.",
  ],
} as const;

/* ---------- Six giving themes (editorial cards) ---------- */

export const GIVING_THEMES: readonly {
  title: string;
  body: string;
}[] = [
  {
    title: "Giving Is Worship",
    body: "Giving is not limited to money or physical gifts. It includes time, attention, love, devotion, resources and encouragement — a response of worship to God’s goodness.",
  },
  {
    title: "Giving Opens Doors",
    body: "Generosity is a seed. When we bless others with love and encouragement, we participate in God’s pattern of being a blessing — not as a bargain, but as a way of life.",
  },
  {
    title: "God Gave First",
    body: "Before humanity gave anything to God, He demonstrated His love by giving Jesus Christ. Romans 6:23 sets the contrast: the wages of sin is death, but the gift of God is eternal life through Jesus Christ our Lord.",
  },
  {
    title: "The Giver of Perfect Gifts",
    body: "Ordinary gifts can fade, be forgotten or lose their value. God’s gift is perfect — eternal in significance, freely given, and unlike anything the season can offer on its own.",
  },
  {
    title: "His Mercies Are New Every Morning",
    body: "God’s mercy continues. Fresh grace and restoration remain available. This retreat is a space to turn toward renewal and recover hope in the Giver who does not change.",
  },
  {
    title: "God Did Not Wait for You to Ask",
    body: "God’s giving began with His own initiative. He gave His Son while humanity was still in sin. He is a Giver before we become askers.",
  },
] as const;

/* ---------- FAQ ---------- */

export const FAQ_ITEMS: readonly {
  question: string;
  answer: string;
}[] = [
  {
    question: "What is the National December Retreat 2026?",
    answer:
      "It is a four-day gathering of Living Christ Disciples Assembly International under the theme God’s Perfect Gift (Romans 6:23). The retreat is a time of worship, fellowship and devotion — an invitation to look beyond the Christmas season and encounter the Giver behind it.",
  },
  {
    question: "When is the retreat?",
    answer:
      "Thursday 24 December to Sunday 27 December 2026. Opening is on Thursday at 6 PM. Friday to Sunday sessions begin at 8 AM daily.",
  },
  {
    question: "Where is the venue, and how do I get there?",
    answer:
      "Covenant Camp Ground, Olowotedo, on the Lagos–Ibadan Express Way, Olowotedo Bus Stop, Mowe, Ogun State. You can open the location in Google Maps from the Details page, or call the numbers listed under Contact for directions.",
  },
  {
    question: "Who can attend?",
    answer:
      "Members of the church and invitees are welcome. When you register, you select whether you are registering as a Member or an Invitee. Members choose their region and assembly; invitees do not need those fields.",
  },
  {
    question: "How do I register?",
    answer:
      "Use the Register page on this website. Enter your details, choose Member or Invitee, add any children if needed, review everything carefully, and confirm. You will then receive your registration card through the gift experience on the site.",
  },
  {
    question: "Can I register my family and children?",
    answer:
      "Yes. During registration you can add children under the same registration. Children inherit the Member or Invitee status of the guardian. You can register up to ten children in one submission.",
  },
  {
    question: "Is feeding provided?",
    answer:
      "Yes. Free feeding is provided throughout the retreat.",
  },
  {
    question: "How do I get my registration card again?",
    answer:
      "After a successful registration, your card is shown in the gift experience for that registration. Keep the link or return to it from the same device if you still have access. If you cannot find your card, contact the retreat administration using the numbers on the Contact page.",
  },
  {
    question: "How can I contact the administration?",
    answer:
      "Use the Contact page for phone numbers and official social channels. You can also reach the administrators listed there for registration help, directions, or other questions about the retreat.",
  },
] as const;
