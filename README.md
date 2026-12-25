# aasrithjangala.xyz digital card

A phone-first business card for Aasrith Jangala. The whole portfolio is one screen: a 3D character of Aasrith on a dark stage, with a menu for about, journey, awards, work and contact. It also has Apple Wallet and Google Wallet passes whose QR code opens https://aasrithjangala.xyz. The same page is served at `/` and `/card`.

The spec is in [docs/spec.md](docs/spec.md). Claude Code guidance is in [CLAUDE.md](CLAUDE.md), with path-scoped rules and hooks in [`.claude/`](.claude/).

## Quick start

```bash
npm install
node scripts/generate-assets.mjs   # placeholder pass images + Draco decoder (keeps existing files)
cp .env.example .env.local         # fill in wallet credentials
npm run dev
```

The site works without credentials. The wallet buttons show "not configured". Edit the bio, journey, awards, projects and skills in `src/config/portfolio.ts`. The character is generated: change `scripts/build-character.mjs`, then run `node scripts/build-character.mjs`. No Blender is needed. To swap in a rigged model instead, follow [docs/avatar-pipeline.md](docs/avatar-pipeline.md).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm test` | Vitest: pass schemas, JWT claims, `.pkpass` manifest, link security, share/copy fallback, platform detection |
| `npm run typecheck` / `lint` | `tsc --noEmit` / ESLint |
| `npm run check:wallet` | No PEM material in source, `QR_CODE` / `PKBarcodeFormatQR` constants, server-only imports |
| `npm run check:ui` | Link schemes, 44px tap targets, reduced-motion handling |

## API

| Route | Response |
|---|---|
| `POST /api/wallet/google` | `{ url: "https://pay.google.com/gp/v/save/<jwt>" }`. 400 if the body has any fields, 503 if not configured, 500 if the JWT is over 1,800 characters |
| `GET /api/wallet/apple` | `aasrith-card.pkpass` (`application/vnd.apple.pkpass`). 400 on unexpected query parameters, 503 if not configured or the certificates don't match |
| `GET /api/wallet/status` | `{ google: boolean, apple: boolean }` |
| `GET /api/qr?format=png\|svg[&download=1]` | QR for https://aasrithjangala.xyz, or 400 for other formats |

## Wallet setup

### Google Wallet
1. In the [Google Pay & Wallet Console](https://pay.google.com/business/console), create an issuer account and copy the **Issuer ID**.
2. In Google Cloud, enable the **Google Wallet API**, create a service account, and download a JSON key.
3. In the Wallet console, go to **Users** and invite the service account email as Developer.
4. Set `GOOGLE_WALLET_ISSUER_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, and `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`. `GOOGLE_WALLET_CLASS_ID` is optional (default `aasrith_business_card`). The key is `private_key` from the JSON, kept on one line with `\n`.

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
5. Put each file in `APPLE_WWDR_CERT_PEM`, `APPLE_PASS_CERT_PEM` and `APPLE_PASS_KEY_PEM`, either as the PEM on one line with `\n` or base64-encoded. Set `APPLE_PASS_KEY_PASSPHRASE` if the key is encrypted. Also set `APPLE_PASS_TYPE_ID` and `APPLE_TEAM_ID`.

The older names (`GOOGLE_WALLET_PRIVATE_KEY`, `APPLE_*_BASE64`, `APPLE_SIGNER_KEY_PASSPHRASE`) still work.

The pass images in `public/wallet-assets/` come from `public/logo.png` and the portrait. To change them, keep the sizes: icon 29/58/87 px, logo 160×50 / 320×100, thumbnail 90/180 px.

## Before going live
- Add the wallet credentials.
- Check the page on a real iPhone.

## GitHub Pages preview

A free, server-free copy of the site. Wallet passes need a server, so their buttons show "not configured" there.

1. On GitHub, open Settings > Pages and set Source to **GitHub Actions** (once, before the first push).
2. Push to `main`. Every push updates the copy after a few minutes; progress is under the Actions tab.
