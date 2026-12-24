import { createHash } from "node:crypto";
import JSZip from "jszip";
import { beforeAll, describe, expect, it } from "vitest";
import type { AppleWalletEnv } from "@/server/env";
import { PASS_IMAGES, buildAppleBarcode, buildPassJson, createApplePass } from "@/server/wallet/apple-wallet";
import { selfSignedCert } from "../helpers/keys";

const { certPem, keyPem } = selfSignedCert();
const env: AppleWalletEnv = {
  APPLE_PASS_TYPE_ID: "pass.xyz.aasrithjangala.card",
  APPLE_TEAM_ID: "ABCDE12345",
  APPLE_WWDR_CERT_BASE64: certPem,
  APPLE_SIGNER_CERT_BASE64: certPem,
  APPLE_SIGNER_KEY_BASE64: keyPem,
  APPLE_SIGNER_KEY_PASSPHRASE: undefined,
};

describe("pass.json", () => {
  it("uses a PKBarcodeFormatQR barcode with iso-8859-1 encoding", () => {
    expect(buildAppleBarcode()).toEqual({
      format: "PKBarcodeFormatQR",
      message: "https://aasrithjangala.xyz",
      messageEncoding: "iso-8859-1",
      altText: "aasrithjangala.xyz",
    });
  });

  it("is a generic pass with identifiers from env", () => {
    const p = buildPassJson(env);
    expect(p.passTypeIdentifier).toBe(env.APPLE_PASS_TYPE_ID);
    expect(p.teamIdentifier).toBe(env.APPLE_TEAM_ID);
    expect(p.formatVersion).toBe(1);
    expect(p.generic.primaryFields[0]?.value).toBe("Aasrith Jangala");
  });
});

describe(".pkpass bundle", () => {
  let zip: JSZip;
  beforeAll(async () => {
    zip = await JSZip.loadAsync(await createApplePass(env));
  });

  it("contains pass.json, manifest.json, signature and required images", () => {
    const names = Object.keys(zip.files);
    for (const f of ["pass.json", "manifest.json", "signature", ...PASS_IMAGES]) expect(names).toContain(f);
  });

  it("has a manifest whose SHA-1 hashes match every file", async () => {
    const manifest: Record<string, string> = JSON.parse(await zip.file("manifest.json")!.async("string"));
    const files = Object.keys(zip.files).filter((n) => !["manifest.json", "signature"].includes(n) && !zip.files[n]!.dir);
    expect(Object.keys(manifest).sort()).toEqual(files.sort());
    for (const name of files) {
      const buf = await zip.file(name)!.async("nodebuffer");
      expect(manifest[name], name).toBe(createHash("sha1").update(buf).digest("hex"));
    }
  });

  it("has a non-empty PKCS#7 signature", async () => {
    const sig = await zip.file("signature")!.async("nodebuffer");
    expect(sig.length).toBeGreaterThan(100);
    expect(sig[0]).toBe(0x30); // DER SEQUENCE
  });

  it("keeps the QR barcode and identifiers in the signed pass.json", async () => {
    const pass = JSON.parse(await zip.file("pass.json")!.async("string"));
    expect(pass.barcodes).toEqual([buildAppleBarcode()]);
    expect(pass.passTypeIdentifier).toBe(env.APPLE_PASS_TYPE_ID);
    expect(pass.teamIdentifier).toBe(env.APPLE_TEAM_ID);
    expect(pass.generic).toBeDefined();
  });
});
