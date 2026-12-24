import { generateKeyPairSync } from "node:crypto";
import forge from "node-forge";

export function rsaKeyPair() {
  return generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });
}

function certificate(subjectKeyPem: string, subject: forge.pki.CertificateField[], issuer: forge.pki.CertificateField[], issuerKeyPem: string, days: number) {
  const key = forge.pki.privateKeyFromPem(subjectKeyPem);
  const cert = forge.pki.createCertificate();
  cert.publicKey = forge.pki.setRsaPublicKey(key.n, key.e);
  cert.serialNumber = "01";
  cert.validity.notBefore = new Date(Date.now() - 2 * 86_400_000);
  cert.validity.notAfter = new Date(Date.now() + days * 86_400_000);
  cert.setSubject(subject);
  cert.setIssuer(issuer);
  cert.sign(forge.pki.privateKeyFromPem(issuerKeyPem), forge.md.sha256.create());
  return forge.pki.certificateToPem(cert);
}

/** A stand-in WWDR G4 CA and a Pass Type ID certificate issued by it. */
export function passCertChain({ days = 1 } = {}) {
  const ca = rsaKeyPair().privateKey;
  const keyPem = rsaKeyPair().privateKey;
  const caName = [
    { name: "commonName", value: "Test Worldwide Developer Relations" },
    { shortName: "OU", value: "G4" },
  ];
  return {
    wwdrPem: certificate(ca, caName, caName, ca, 1),
    certPem: certificate(keyPem, [{ name: "commonName", value: "Pass Type ID: pass.xyz.aasrithjangala.test" }], caName, ca, days),
    keyPem,
  };
}

export const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");
