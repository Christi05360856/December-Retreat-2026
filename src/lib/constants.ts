export const REGIONS = ["Lagos", "Ogun", "Modakeke", "Benin"] as const;
export type Region = (typeof REGIONS)[number];

export const ATTENDEE_TYPES = ["member", "invitee"] as const;
export type AttendeeType = (typeof ATTENDEE_TYPES)[number];

export function attendeeTypeLabel(value: string | null | undefined): string {
  if (value === "invitee") return "Invitee";
  return "Member";
}

export type Assembly = { name: string; region: Region };

export const ASSEMBLIES: readonly Assembly[] = [
  { name: "Isolo (Headquarters)", region: "Lagos" },
  { name: "Arobieye", region: "Lagos" },
  { name: "Ire-Akari", region: "Lagos" },
  { name: "Ikotun", region: "Lagos" },
  { name: "Olowotedo", region: "Ogun" },
  { name: "Akera", region: "Ogun" },
  { name: "Ifo", region: "Ogun" },
  { name: "Abeokuta", region: "Ogun" },
  { name: "Owode", region: "Ogun" },
  { name: "Arepo", region: "Ogun" },
  { name: "Modakeke", region: "Modakeke" },
  { name: "Huegbo", region: "Benin" },
];

export function assembliesForRegion(region: Region): Assembly[] {
  return ASSEMBLIES.filter((a) => a.region === region);
}

export function isAssemblyInRegion(name: string, region: string): boolean {
  return ASSEMBLIES.some((a) => a.name === name && a.region === region);
}

export const MAX_CHILDREN = 10;

export const EVENT = {
  church: "Living Christ Disciples Assembly Int’l",
  title: "National December Retreat 2026",
  theme: "God’s Perfect Gift",
  scripture: "Romans 6:23",
  startDate: "2026-12-24",
  endDate: "2026-12-27",
  dateDisplay: "Thursday 24 – Sunday 27 December 2026",
  schedule: [
    { label: "Thursday", time: "6 PM" },
    { label: "Friday – Sunday", time: "8 AM daily" },
  ],
  freeFeeding: true,
  venueName: "Covenant Camp Ground, Olowotedo",
  venueAddress:
    "Lagos-Ibadan Express Way, Olowotedo Bus Stop, Mowe, Ogun State",
} as const;

export const SOCIAL_LINKS = [
  { name: "Facebook", url: "https://www.facebook.com/share/1CWD9RTS7s/" },
  { name: "YouTube", url: "https://youtube.com/@lcdaing" },
  { name: "Instagram", url: "https://www.instagram.com/lcdai_ng" },
  { name: "TikTok", url: "https://vm.tiktok.com/ZS9y4vVYrsBYR-g679t/" },
] as const;

export const CONTACTS = [
  { display: "+234 708 918 4589", tel: "+2347089184589" },
  { display: "+234 802 827 9122", tel: "+2348028279122" },
  { display: "0810 210 1250", tel: "+2348102101250" },
] as const;

export const GIFT_MESSAGE = {
  heading: "YOUR GIFT IS WAITING!",
  paragraphs: [
    "You cannot imagine what gift God has prepared for you!",
    "Don’t miss out on this special gathering. Be sure to attend the National December Retreat 2026 and come expectant for what God has in store.",
    "Share the retreat flyer on your status, invite your friends and family, and follow our official social media pages for updates, highlights and lots more.",
    "We can’t wait to welcome you!",
  ],
} as const;
