# aasrithjangala.xyz digital card

A phone-first business card for Aasrith Jangala. It has a 3D avatar, a link hub, and Apple Wallet and Google Wallet passes whose QR code opens https://aasrithjangala.xyz. The same page is served at `/` and `/card`.

Specs, steering and hooks live in [`.kiro/`](.kiro/).

## Quick start

```bash
npm install
node scripts/generate-assets.mjs   # placeholder pass images + Draco decoder (keeps existing files)
cp .env.example .env.local         # fill in wallet credentials
npm run dev
```

The site works without credentials. The wallet buttons show "not configured", and the 3D stage shows `/images/aasrith.png` until `public/models/aasrith-avatar.glb` exists. To make the model, follow [docs/BLENDER_MIXAMO_PIPELINE.md](docs/BLENDER_MIXAMO_PIPELINE.md).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm test` | Vitest: pass schemas, JWT claims, `.pkpass` manifest, link security, platform detection |
| `npm run typecheck` / `lint` | `tsc --noEmit` / ESLint |
| `npm run check:wallet` | No PEM material in source, `QR_CODE` / `PKBarcodeFormatQR` constants, server-only imports |
| `npm run check:ui` | Link schemes, 44px tap targets, reduced-motion handling |

## API

| Route | Response |
|---|---|
| `POST /api/wallet/google` | `{ url: "https://pay.google.com/gp/v/save/<jwt>" }`, or 503 if not configured |
| `GET /api/wallet/apple` | `application/vnd.apple.pkpass` attachment, or 503 if not configured |
| `GET /api/wallet/status` | `{ google: boolean, apple: boolean }` |
| `GET /api/qr?format=png\|svg[&download=1]` | QR for https://aasrithjangala.xyz, or 400 for other formats |

## Wallet setup

### Google Wallet
1. In the [Google Pay & Wallet Console](https://pay.google.com/business/console), create an issuer account and copy the **Issuer ID**.
2. In Google Cloud, enable the **Google Wallet API**, create a service account, and download a JSON key.
3. In the Wallet console, go to **Users** and invite the service account email as Developer.
4. Set `GOOGLE_WALLET_ISSUER_ID`, `GOOGLE_WALLET_CLASS_ID` (any suffix, for example `aasrith_business_card`), `GOOGLE_SERVICE_ACCOUNT_EMAIL`, and `GOOGLE_WALLET_PRIVATE_KEY`. The key is `private_key` from the JSON, kept on one line with `\n`.

The class and object are embedded in the JWT, so Google creates them when the pass is saved. No REST calls are needed. Until your issuer account is approved for publishing, only test users added in the console can save the pass.

### Apple Wallet
1. Go to [developer.apple.com](https://developer.apple.com/account/resources/identifiers/list/passTypeId), open **Identifiers → Pass Type IDs**, and create `pass.xyz.aasrithjangala.card`.
2. Create a certificate for it (from a CSR made in Keychain Access), download the `.cer`, then export cert and key as `.p12`.
3. Convert them to PEM:
   ```bash
   openssl pkcs12 -in pass.p12 -clcerts -nokeys -out signerCert.pem -legacy
   openssl pkcs12 -in pass.p12 -nocerts -out signerKey.pem -legacy
   ```
4. Download the [Apple WWDR G4 certificate](https://www.apple.com/certificateauthority/) and convert it: `openssl x509 -inform der -in AppleWWDRCAG4.cer -out wwdr.pem`
5. Base64 each PEM into `APPLE_WWDR_CERT_BASE64`, `APPLE_SIGNER_CERT_BASE64` and `APPLE_SIGNER_KEY_BASE64`. Set `APPLE_SIGNER_KEY_PASSPHRASE` if the key is encrypted. Also set `APPLE_PASS_TYPE_ID` and `APPLE_TEAM_ID`.

Replace the placeholder images in `public/wallet-assets/` with real artwork at the same sizes: icon 29/58/87 px, logo 160×50 / 320×100, thumbnail 90/180 px.

## Before going live
- Confirm the URLs in `src/config/links.ts`. The project, social, coffee-chat and newsletter links follow an assumed handle pattern and are marked `TODO`.
- Replace `public/images/aasrith.png` with a real portrait.
- Add the avatar GLB.
