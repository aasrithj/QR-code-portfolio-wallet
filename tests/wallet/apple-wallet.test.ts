import { createHash } from "node:crypto";
import JSZip from "jszip";
import forge from "node-forge";
import { beforeAll, describe, expect, it } from "vitest";
import type { AppleWalletEnv } from "@/server/env";
import { PASS_IMAGES, assertSigningChain, buildAppleBarcode, buildPassJson, createApplePass } from "@/server/wallet/apple-wallet";
import { passCertChain } from "../helpers/keys";

const { wwdrPem, certPem, keyPem } = passCertChain();
const env: AppleWalletEnv = {
  APPLE_PASS_TYPE_ID: "pass.xyz.aasrithjangala.card",
  APPLE_TEAM_ID: "ABCDE12345",
  APPLE_WWDR_CERT_PEM: wwdrPem,
  APPLE_PASS_CERT_PEM: certPem,
  APPLE_PASS_KEY_PEM: keyPem,
  APPLE_PASS_KEY_PASSPHRASE: undefined,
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

  it("has a detached PKCS #7 signature over manifest.json that includes the WWDR certificate", async () => {
    const { asn1, pki, pkcs7, md } = forge;
    const der = await zip.file("signature")!.async("nodebuffer");
    const p7 = pkcs7.messageFromAsn1(asn1.fromDer(der.toString("binary"))) as forge.pkcs7.PkcsSignedData & {
      rawCapture: { content?: unknown; signature: string; authenticatedAttributes: forge.asn1.Asn1[] };
    };
    expect(p7.rawCapture.content, "content must be detached").toBeUndefined();
    expect(p7.certificates.map((c) => pki.certificateToPem(c)).sort()).toEqual([wwdrPem, certPem].sort());

    const attrs = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SET, true, p7.rawCapture.authenticatedAttributes);
    const attrsDer = asn1.toDer(attrs).getBytes();
    const manifest = await zip.file("manifest.json")!.async("nodebuffer");
    const algorithms = [md.sha1, md.sha256];
    const publicKey = pki.certificateFromPem(certPem).publicKey as forge.pki.rsa.PublicKey;

    const digestMatches = algorithms.some((h) => attrsDer.includes(h.create().update(manifest.toString("binary")).digest().getBytes()));
    expect(digestMatches, "messageDigest attribute").toBe(true);
    const signatureMatches = algorithms.some((h) => {
      try {
        return publicKey.verify(h.create().update(attrsDer).digest().getBytes(), p7.rawCapture.signature);
      } catch {
        return false;
      }
    });
    expect(signatureMatches, "RSA signature").toBe(true);
  });

  it("uses barcodes, never the deprecated barcode key", async () => {
    expect(JSON.parse(await zip.file("pass.json")!.async("string"))).not.toHaveProperty("barcode");
  });

  it("keeps the QR barcode and identifiers in the signed pass.json", async () => {
    const pass = JSON.parse(await zip.file("pass.json")!.async("string"));
    expect(pass.barcodes).toEqual([buildAppleBarcode()]);
    expect(pass.passTypeIdentifier).toBe(env.APPLE_PASS_TYPE_ID);
    expect(pass.teamIdentifier).toBe(env.APPLE_TEAM_ID);
    expect(pass.generic).toBeDefined();
  });
});

describe("assertSigningChain", () => {
  const other = passCertChain();

  it("accepts a matching chain", () => expect(() => assertSigningChain(env)).not.toThrow());

  it.each([
    ["a WWDR certificate that did not issue the pass certificate", { APPLE_WWDR_CERT_PEM: other.wwdrPem }, /use WWDR G4/],
    ["a key for another certificate", { APPLE_PASS_KEY_PEM: other.keyPem }, /does not match/],
    ["an expired certificate", { APPLE_PASS_CERT_PEM: passCertChain({ days: -1 }).certPem }, /expired/],
    ["an unreadable certificate", { APPLE_PASS_CERT_PEM: "-----BEGIN nope" }, /not a readable/],
  ])("rejects %s", (_name, override, message) => {
    expect(() => assertSigningChain({ ...env, ...override })).toThrow(message);
  });
});
