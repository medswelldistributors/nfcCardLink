// Every business fact used by the site (brief 3.6). Nothing here may be invented.

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://medswelldistributors.in").replace(/\/+$/, "");

export const BUSINESS = {
  /** Legal-ish name used in titles and structured data. */
  name: "MedsWell Distributors",
  /** Short name the pages show. */
  shortName: "MedsWell",
  /** The PDF header spells it this way. Keep it. */
  pdfName: "Medswell Distributors",
  owner: "Aniket Parmar (Owner)",
  addressLine: "766/9, J.S.D Complex, Near Bus Stand, SURKHAI. Ta: chikhli, Di:Navsari, Pin code: 396560",
  address: {
    streetAddress: "766/9, J.S.D Complex, Near Bus Stand",
    addressLocality: "Surkhai",
    addressRegion: "Gujarat",
    postalCode: "396560",
    addressCountry: "IN",
  },
  phoneDisplay: "+91 99046 85222",
  phoneSchema: "+91-99046-85222",
  phoneTel: "tel:+919904685222",
  whatsappNumber: "919904685222",
  email: "medswelldistributors@gmail.com",
  bannerImage: "https://res.cloudinary.com/dfvqt9wcy/image/upload/v1761466012/background_Logo_oc9z5i.png",
  profilePhoto: "https://res.cloudinary.com/dfvqt9wcy/image/upload/v1761197901/Profile_a_etfskk.jpg",
} as const;

/** Cards rendered per listing page and per infinite-scroll chunk. */
export const PAGE_SIZE = 24;

/** D11: include an Offer with the rate in Product JSON-LD. The owner can switch it off. */
export const SCHEMA_INCLUDE_PRICE = true;

/** D13: localStorage key of the saved order. */
export const CART_STORAGE_KEY = "medswell-cart-v1";

export const PRICE_NOTE = "Prices may vary by up to ±5% depending on the order quantity.";

export const absoluteUrl = (path: string) => `${SITE_URL}${path === "/" ? "" : path}` || SITE_URL;
