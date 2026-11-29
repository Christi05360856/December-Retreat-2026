export interface GalleryItem {
  src: string;
  width: number;
  height: number;
  title: string;
  subtitle?: string;
  year?: string;
  alt: string;
}

const DIR = "/images/gallery";

/* Past programme flyers, newest first. */
export const FLYERS: readonly GalleryItem[] = [
  {
    src: `${DIR}/15.jpeg`,
    width: 720,
    height: 720,
    year: "2025",
    title: "Easter Retreat",
    subtitle: "The Armour of Light",
    alt: "Flyer for the 2025 Easter Retreat, theme: The Armour of Light",
  },
  {
    src: `${DIR}/16.jpeg`,
    width: 980,
    height: 1134,
    year: "2024",
    title: "National December Retreat",
    subtitle: "Jesus Our Saviour Christ",
    alt: "Flyer for the 2024 National December Retreat, theme: Jesus Our Saviour Christ",
  },
  {
    src: `${DIR}/17.jpeg`,
    width: 948,
    height: 1183,
    year: "2024",
    title: "Easter Convention",
    subtitle: "Awake to Righteousness",
    alt: "Flyer for the 2024 Easter Convention, theme: Awake to Righteousness",
  },
  {
    src: `${DIR}/11.jpeg`,
    width: 960,
    height: 1280,
    year: "2023",
    title: "National December Retreat",
    subtitle: "Christ the Saviour",
    alt: "Flyer for the 2023 National December Retreat, theme: Christ the Saviour",
  },
  {
    src: `${DIR}/18.jpeg`,
    width: 881,
    height: 1123,
    year: "2023",
    title: "National Easter Retreat",
    subtitle: "Abundant Life Through His Cross",
    alt: "Flyer for the 2023 National Easter Retreat, theme: Abundant Life Through His Cross",
  },
  {
    src: `${DIR}/14.jpeg`,
    width: 960,
    height: 1280,
    year: "2022",
    title: "December Retreat",
    subtitle: "Riches of His Glory",
    alt: "Flyer for the 2022 December Retreat, theme: Riches of His Glory",
  },
  {
    src: `${DIR}/19.jpeg`,
    width: 2048,
    height: 1448,
    year: "2021",
    title: "National December Retreat",
    subtitle: "This Same Jesus!",
    alt: "Flyer for the 2021 National December Retreat, theme: This Same Jesus",
  },
  {
    src: `${DIR}/13.jpeg`,
    width: 960,
    height: 1280,
    year: "2019",
    title: "National December Retreat",
    subtitle: "Hope for the Hopeless",
    alt: "Flyer for the 2019 National December Retreat, theme: Hope for the Hopeless",
  },
  {
    src: `${DIR}/12.jpeg`,
    width: 960,
    height: 1280,
    year: "2018",
    title: "National December Retreat",
    subtitle: "The Ready Harvest",
    alt: "Flyer for the 2018 National December Retreat, theme: The Ready Harvest (John 4:35)",
  },
];

/*
  Photographs from past programmes.
  The captions describe the programme shown by the logo on each photo.
  Edit any caption here. To hide a photo, delete its block.
  (Photo 4.jpeg shows children, so keep it only if the church has permission to publish it.)
*/
export const PHOTOS: readonly GalleryItem[] = [
  {
    src: `${DIR}/7.jpeg`,
    width: 1024,
    height: 768,
    title: "December Retreat 2024",
    subtitle: "The congregation in the hall",
    alt: "The congregation seated in the hall during the 2024 December Retreat",
  },
  {
    src: `${DIR}/2.jpeg`,
    width: 1080,
    height: 810,
    title: "Easter Retreat",
    subtitle: "Worship and prayer",
    alt: "Worshippers praying in a lit hall during an Easter Retreat",
  },
  {
    src: `${DIR}/8.jpeg`,
    width: 810,
    height: 1080,
    title: "Easter Retreat 2025",
    subtitle: "The Armour of Light",
    alt: "A member of the congregation during the 2025 Easter Retreat",
  },
  {
    src: `${DIR}/3.jpeg`,
    width: 956,
    height: 1024,
    title: "National Youth programme",
    subtitle: "Send the Light",
    alt: "Three young men, one holding a microphone, during a National Youth programme",
  },
  {
    src: `${DIR}/5.jpeg`,
    width: 756,
    height: 1008,
    title: "December Retreat 2024",
    subtitle: "Taking notes during the service",
    alt: "A man writing notes during the 2024 December Retreat, in black and white",
  },
  {
    src: `${DIR}/1.jpeg`,
    width: 810,
    height: 1080,
    title: "Easter Retreat",
    subtitle: "Worship in the hall",
    alt: "The congregation gathered for worship during an Easter Retreat",
  },
  {
    src: `${DIR}/9.jpeg`,
    width: 810,
    height: 1080,
    title: "Easter Retreat 2025",
    subtitle: "The Armour of Light",
    alt: "A minister speaking to the congregation under a canopy during the 2025 Easter Retreat",
  },
  {
    src: `${DIR}/4.jpeg`,
    width: 1024,
    height: 975,
    title: "National Youth programme",
    subtitle: "Send the Light",
    alt: "Young people and children talking during a National Youth programme",
  },
  {
    src: `${DIR}/6.jpeg`,
    width: 756,
    height: 873,
    title: "December Retreat 2024",
    subtitle: "A moment from the service",
    alt: "Men standing at the front during the 2024 December Retreat",
  },
];
