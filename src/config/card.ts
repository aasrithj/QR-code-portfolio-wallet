import { SITE_HOST, SITE_URL } from "@/config/links";

/** Content shared by the Google and Apple passes. */
export const CARD = {
  name: "Aasrith Jangala",
  role: "Full-Stack Developer",
  tagline: "Hackathon builder · MUN · Debate · FBLA · TSA",
  /** QR payload on both passes. Fixed; never taken from user input. */
  barcodeValue: SITE_URL,
  barcodeAltText: SITE_HOST,
  backgroundHex: "#0a0a0f",
  assetsBaseUrl: `${SITE_URL}/wallet-assets`,
} as const;
