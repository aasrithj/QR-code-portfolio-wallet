/** Subset of the Google Wallet REST types used by this app. */

export interface LocalizedString {
  defaultValue: { language: string; value: string };
}

export interface GoogleBarcode {
  /** Must be "QR_CODE". */
  type: "QR_CODE";
  value: string;
  alternateText?: string;
}

export interface GenericClass {
  id: string;
  classTemplateInfo?: unknown;
}

export interface GenericObject {
  id: string;
  classId: string;
  state: "ACTIVE";
  cardTitle: LocalizedString;
  header: LocalizedString;
  subheader?: LocalizedString;
  hexBackgroundColor?: string;
  logo?: { sourceUri: { uri: string }; contentDescription?: LocalizedString };
  heroImage?: { sourceUri: { uri: string }; contentDescription?: LocalizedString };
  textModulesData?: { id: string; header: string; body: string }[];
  linksModuleData?: { uris: { id: string; description: string; uri: string }[] };
  barcode: GoogleBarcode;
}

export interface GoogleSaveJwtClaims {
  iss: string;
  aud: "google";
  typ: "savetowallet";
  origins: string[];
  payload: { genericClasses: GenericClass[]; genericObjects: GenericObject[] };
}

/** Apple pass.json barcode entry. */
export interface AppleBarcode {
  format: "PKBarcodeFormatQR";
  message: string;
  messageEncoding: "iso-8859-1";
  altText?: string;
}

export type Platform = "ios" | "android" | "desktop";
