# Spec: Wallet + 3D Digital Business Card

Requirements use EARS wording. Everything here is implemented. What still needs assets, credentials or a real device is under [Open tasks](#open-tasks).

## Requirements

Site: `https://aasrithjangala.xyz` (served at `/` and `/card`).

### Introduction
A phone-first digital business card. A QR code or wallet pass opens a one-screen portfolio built around a 3D character. Owner: Aasrith Jangala.

### Requirement 1: Google Wallet Generic Pass

**User story:** As a contact, I want to add Aasrith's card to Google Wallet so I can reopen his site later.

1. WHEN a client sends `POST /api/wallet/google`, THE SYSTEM SHALL create a `GenericClass` and `GenericObject` and return `{ "url": "https://pay.google.com/gp/v/save/<jwt>" }`.
2. WHEN the JWT is built, THE SYSTEM SHALL sign it with RS256 using `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`, with `iss` = `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `aud` = `google`, `typ` = `savetowallet`, and `origins` containing `https://aasrithjangala.xyz`.
3. THE SYSTEM SHALL set `barcode.type = "QR_CODE"`, `barcode.value = "https://aasrithjangala.xyz"`, and `barcode.alternateText = "aasrithjangala.xyz"`.
4. IF any required Google env variable is missing, THEN THE SYSTEM SHALL respond `503` with a generic error and SHALL NOT include secret values in the body or logs.
5. THE SYSTEM SHALL NOT accept a request body that changes the barcode value or any pass URL. IF the body is anything other than empty or `{}`, THEN THE SYSTEM SHALL respond `400`.
6. IF the signed JWT is longer than 1,800 characters, THEN THE SYSTEM SHALL respond `500` with a specific error and SHALL NOT return the link or log the token.
7. IF any URL in a Google or Apple pass is not allowed by the `src/config/links.ts` allowlist, THEN THE SYSTEM SHALL refuse to sign it.

### Requirement 2: Apple Wallet `.pkpass`

**User story:** As an iPhone user, I want to add the card to Apple Wallet.

1. WHEN a client sends `GET /api/wallet/apple`, THE SYSTEM SHALL return a signed `.pkpass` with `Content-Type: application/vnd.apple.pkpass` and `Content-Disposition: attachment; filename="aasrith-card.pkpass"`.
2. THE SYSTEM SHALL build the pass with `passkit-generator`, with `passTypeIdentifier` = `APPLE_PASS_TYPE_ID`, `teamIdentifier` = `APPLE_TEAM_ID`, and the `generic` style.
3. THE SYSTEM SHALL include `barcodes: [{ format: "PKBarcodeFormatQR", message: "https://aasrithjangala.xyz", messageEncoding: "iso-8859-1", altText: "aasrithjangala.xyz" }]`.
4. THE SYSTEM SHALL include `icon.png`, `icon@2x.png`, `logo.png`, and `thumbnail.png` from `public/wallet-assets/`.
5. WHEN the bundle is unzipped, THE SYSTEM SHALL contain `pass.json`, `manifest.json`, and `signature`, and every manifest SHA-1 SHALL match its file.
6. IF any Apple certificate variable is missing, THEN THE SYSTEM SHALL respond `503` without leaking values.
7. IF a certificate is expired, the key does not match, or the WWDR certificate (G4) did not issue the pass certificate, THEN THE SYSTEM SHALL respond `503` instead of returning a pass that iPhones reject.
8. IF the request has query parameters other than `utm_source=wallet_qr`, THEN THE SYSTEM SHALL respond `400`.

### Requirement 3: Platform Detection, Share and QR Export

1. WHEN the user agent is iOS (Safari or other WebKit), THE SYSTEM SHALL show "Add to Apple Wallet" first.
2. WHEN the user agent is Android, THE SYSTEM SHALL show "Add to Google Wallet" first.
3. WHEN the device is desktop or unknown, THE SYSTEM SHALL show both wallet buttons in default order.
4. THE SYSTEM SHALL always show both wallet buttons and a direct QR code, on every platform.
5. WHEN the user taps Share and `navigator.share` exists, THE SYSTEM SHALL call it with the site URL carrying `?utm_source=wallet_qr`. Otherwise, or IF sharing is refused, it SHALL copy the link. IF the user cancels, it SHALL do nothing.
6. WHEN the user taps Copy, THE SYSTEM SHALL copy the link and show a "Copied!" white toast over the lower half of the download buttons. Repeated taps SHALL stack toasts upwards (at most five; then the oldest leaves early), with each new one on top. Each SHALL fade in and out by opacity only. WHEN one leaves, those above it SHALL slide down a place. Each SHALL have a round "x" that dismisses it.
7. WHEN the user requests `GET /api/qr?format=png|svg`, THE SYSTEM SHALL return a high-contrast (black on white) QR code of `https://aasrithjangala.xyz` with the matching MIME type. IF `format` is invalid, THEN THE SYSTEM SHALL respond `400`.
8. The two QR tabs SHALL be separate buttons with a gap, and their colours SHALL ease when switching. WHEN the user toggles "Pass-save QR", THE SYSTEM SHALL show a QR for `https://aasrithjangala.xyz/card?save=1`. WHEN that URL is opened, THE SYSTEM SHALL open the wallet sheet with the scanner's platform wallet first.
9. THE SYSTEM SHALL style UI per iOS HIG: glass cards with `backdrop-filter: blur(20px) saturate(180%)`, SF font stack, `env(safe-area-inset-bottom)` padding, and touch targets of at least 44x44px.
10. WHEN a wallet is not configured, THE SYSTEM SHALL show its button as disabled with a "not configured" label (via `GET /api/wallet/status`, which returns booleans only).

### Requirement 4: 3D Character Stage

1. THE SYSTEM SHALL render a sculpted bust of Aasrith on a black stage with violet and pink rim light, in a React Three Fiber canvas with `dpr={[1, 2]}`. The model is `/models/character.glb`, generated by `scripts/build-character.mjs`. WHERE `USE_GLB_AVATAR` is true, THE SYSTEM SHALL render `/models/aasrith-avatar.glb` instead, with its `Idle` and `Wave` clips.
2. WHEN the scene loads, THE SYSTEM SHALL idle (breathing, blinking, half-lidded eyes).
3. WHEN the user taps the character on the home screen, THE SYSTEM SHALL raise his brows, nod and widen his smile with the nod, and SHALL NOT open a section. Taps during a nod SHALL be ignored until it has finished and he has settled for half a second. WHILE a section is open, tapping him SHALL NOT move him. WHEN a section is open, THE SYSTEM SHALL move the camera so he stays visible beside or above the panel. WHILE About me is open, THE SYSTEM SHALL orbit six skill balls around his head, each bobbing in its own time, and tapping one SHALL select that skill. A ball under the mouse SHALL swell and slow the orbit. The other sections SHALL each show their own symbol: a floating compass for Journey; a medal around his neck and a floating trophy for Awards; floating code blocks that he turns to look at for Work; and a message bubble coming from him for Contact.
4. WHEN the pointer moves, or `DeviceOrientation` events fire on mobile, THE SYSTEM SHALL turn the head and eyes by a small clamped angle.
5. WHEN `prefers-reduced-motion: reduce` is set, THE SYSTEM SHALL show a static pose with no loop, no tracking, no camera drift, and instant camera cuts.
6. IF WebGL is unavailable, its context is lost, or the scene fails to load or render, THEN THE SYSTEM SHALL show `/images/aasrith.png` and keep every section reachable.
7. THE SYSTEM SHALL lazy-load the canvas. ON page load it SHALL play an entrance: the glow blooms, his name flips up letter by letter, the links and text drift into focus, and light uncovers the character once the first frames are drawn. Opening a section SHALL finish the entrance at once. It SHALL NOT play with reduced motion, and IF its script never runs, the page SHALL still appear.
8. WHERE iOS requires it, THE SYSTEM SHALL request `DeviceOrientationEvent.requestPermission()` from a tap on the character only, and SHALL subscribe to motion events only once access is granted. It SHALL NOT ask when reduced motion is set.

### Requirement 5: Sections and Outbound Routing

1. THE SYSTEM SHALL fit the whole portfolio on one non-scrolling screen, from 375x553 (iPhone SE in Safari) up, with five sections: About (with skills), Journey, Awards, Work and Contact. Each section SHALL open from an HTML link: inline in the top bar above 850px wide, and at 850px and below in a hamburger menu to the left of "Save card". "Save card" SHALL always open the wallet sheet; at 300px and below it SHALL move to the bottom of the menu and keep its accent colour. No text or buttons SHALL overlap down to 270px wide. About SHALL start with HTML selected every time it is opened.
2. THE SYSTEM SHALL link to Portfolio, Featured Projects (HealthSync, Space LifeSpan, CalmWeb AI, Real-AI-ze, Left Aboard, NocturneNight), and Connect (both GitHub accounts, LinkedIn, YouTube, Dribbble, Email, Linktree, Coffee Chat).
3. THE SYSTEM SHALL read every URL from `src/config/links.ts` only.
4. WHEN a link is opened, THE SYSTEM SHALL validate its scheme and host against an allowlist derived from the registry. IF validation fails, THEN THE SYSTEM SHALL NOT navigate.
5. THE SYSTEM SHALL permit only `https:` and `mailto:` schemes. `javascript:`, `data:`, and `http:` SHALL be rejected.
6. WHEN an `https:` link is opened, THE SYSTEM SHALL add `utm_source=wallet_qr`. `mailto:` links SHALL NOT be modified, and `mailto:` links with a query (such as `?bcc=`) SHALL be rejected.
7. THE SYSTEM SHALL open external links with `rel="noopener noreferrer"`.
8. WHEN the hamburger is tapped, THE SYSTEM SHALL fold its bars into a cross and drop the menu down with its links following one by one. WHEN a link, the area outside, the cross or Escape is used, THE SYSTEM SHALL ease the menu closed. Escape SHALL return focus to the hamburger and SHALL NOT also close an open section.
9. WHEN a link or button is hovered, THE SYSTEM SHALL ease in a violet background over 0.3s, with `corner-shape: squircle` where the browser supports it and plain rounded corners elsewhere.
10. THE SYSTEM SHALL set all text in Outfit, except the name and the swapping DEVELOPER / DESIGNER, which use wide Archivo.
11. THE SYSTEM SHALL NOT let visitors select text or drag links and images.
12. WHEN a section opens, changes or closes, THE SYSTEM SHALL move the camera on a spring that eases in and out without overshooting, and slide the panel both in and out.
13. WHERE there is a mouse and reduced motion is off, THE SYSTEM SHALL hide the pointer and show only the glowing dot, above the wallet sheet too.
14. THE SYSTEM SHALL show `logo.png` at the top left and as the tab icon. WHEN the logo is clicked, THE SYSTEM SHALL reload the page. The site UI SHALL NOT show a domain name.
15. On the home screen, THE SYSTEM SHALL cut the character at the same height of his upper arms at every window size and shape (`frameBust`). On tall screens his pin SHALL sit beside his collar, clear of the text.

## Design

### Architecture

```mermaid
flowchart LR
  subgraph Client[Client: Next.js App Router]
    UI[Apple-style UI<br/>SectionPanel, WalletShareModal]
    R3F[SceneCanvas<br/>R3F + drei]
    Det[Platform detection]
  end
  subgraph API[Node API routes]
    G[POST /api/wallet/google]
    A[GET /api/wallet/apple]
    Q[GET /api/qr]
  end
  subgraph Server[src/server/wallet, server-only]
    GW[google-wallet.ts<br/>jose RS256]
    AW[apple-wallet.ts<br/>passkit-generator]
  end
  GAPI[(Google Wallet<br/>pay.google.com/gp/v/save)]
  APPLE[(Apple Wallet<br/>.pkpass)]

  UI --> Det
  UI -->|Add to Google Wallet| G --> GW -->|signed JWT URL| GAPI
  UI -->|Add to Apple Wallet| A --> AW -->|PKCS7-signed zip| APPLE
  UI -->|PNG/SVG download| Q
  UI -->|configured?| S[GET /api/wallet/status]
  R3F -->|GLB| Models[/public/models/character.glb/]
```

Google flow: build `GenericClass` and `GenericObject`, wrap in a JWT payload (`payload.genericClasses`, `payload.genericObjects`), sign RS256, return `https://pay.google.com/gp/v/save/<jwt>`. Classes and objects are embedded in the JWT, so no REST insert is required. Google creates them when the user saves.

Apple flow: `passkit-generator` `PKPass.from({ model, certificates }, props)` creates a zip with `pass.json`, images, `manifest.json` (SHA-1 per file), and a detached PKCS7 `signature` made with the signer cert, key, and WWDR cert.

### Google schemas

`GenericClass`:
```json
{ "id": "<ISSUER_ID>.<CLASS_ID>" }
```

The original design also had a custom card row and a `textModulesData` entry showing the site. They pushed the JWT to about 2,100 characters, so they were removed. The site still appears under the QR code and as a link.

`GenericObject`:
```json
{
  "id": "<ISSUER_ID>.card-<random per save>",
  "classId": "<ISSUER_ID>.<CLASS_ID>",
  "state": "ACTIVE",
  "cardTitle": { "defaultValue": { "language": "en-US", "value": "Aasrith Jangala" } },
  "header": { "defaultValue": { "language": "en-US", "value": "Front-End Developer" } },
  "subheader": { "defaultValue": { "language": "en-US", "value": "Digital Business Card" } },
  "hexBackgroundColor": "#0a0a0f",
  "logo": { "sourceUri": { "uri": "https://aasrithjangala.xyz/wallet-assets/logo.png" } },
  "linksModuleData": { "uris": [{ "id": "site", "description": "Portfolio", "uri": "https://aasrithjangala.xyz" }] },
  "barcode": { "type": "QR_CODE", "value": "https://aasrithjangala.xyz", "alternateText": "aasrithjangala.xyz" }
}
```

JWT payload:
```json
{ "iss": "<service-account-email>", "aud": "google", "typ": "savetowallet", "iat": 0,
  "origins": ["https://aasrithjangala.xyz"],
  "payload": { "genericClasses": [ {} ], "genericObjects": [ {} ] } }
```

### Apple `pass.json` (generic)

```json
{
  "formatVersion": 1,
  "passTypeIdentifier": "<APPLE_PASS_TYPE_ID>",
  "teamIdentifier": "<APPLE_TEAM_ID>",
  "serialNumber": "aasrith-jangala-card",
  "organizationName": "Aasrith Jangala",
  "description": "Aasrith Jangala digital business card",
  "logoText": "Aasrith Jangala",
  "foregroundColor": "rgb(255,255,255)",
  "backgroundColor": "rgb(10,10,15)",
  "labelColor": "rgb(160,160,180)",
  "generic": {
    "primaryFields": [{ "key": "name", "label": "NAME", "value": "Aasrith Jangala" }],
    "secondaryFields": [{ "key": "role", "label": "ROLE", "value": "Front-End Developer" }],
    "auxiliaryFields": [{ "key": "site", "label": "SITE", "value": "aasrithjangala.xyz" }]
  },
  "barcodes": [
    { "format": "PKBarcodeFormatQR", "message": "https://aasrithjangala.xyz", "messageEncoding": "iso-8859-1", "altText": "aasrithjangala.xyz" }
  ]
}
```

### One-screen layout
`CardExperience` measures the top bar, name and open panel, and passes the covered edges to the scene as insets. `frameShot` (`src/lib/framing.ts`) returns the camera position that fits the character in what is left, so the same code covers every phone, landscape and desktop. Portrait screens stack name, character and role. Screens at least 600px wide and wider than tall put the name on his left, and the role on his right. Home, menu and panels are plain HTML, so they work without WebGL.

### Character
`scripts/build-character.mjs` describes each part (face, ears, hair, brows, teeth, neck, sweater, medal ribbon) as a signed distance function, meshes it, bakes ambient occlusion into vertex colours and writes a quantised GLB of about 2 MB. `Pin.tsx` models the round pin on his left chest from `public/images/pin-logo.png`; on phones the home shot keeps it above the role text. Eyes and eyelids are made in `Character.tsx` so they can move; `EYE` must match in both files. `rim.ts` adds the coloured edge light. After editing the script, run `node scripts/build-character.mjs`; it also updates the `?v=` hash in `src/config/avatar.ts` so browsers don't keep showing the old model.

### Entrance
`useIntro.ts` runs one GSAP timeline, with `SplitText` for the name. `data-intro="wait"` on the page hides everything in `globals.css` until then, so nothing flashes; the attribute and all inline styles are removed at the end.

### GitHub Pages
`.github/workflows/pages.yml` publishes a static copy on every push to `main`, or when run by hand. `NEXT_PUBLIC_STATIC_SITE=1` switches `next.config.ts` to `output: "export"` and draws the QR codes in the browser; `NEXT_PUBLIC_BASE_PATH` is the subfolder, added by `asset()` in `src/lib/asset.ts`. Every path to a file in `public/` must go through `asset()`. Wallet passes need a server, so they are off there.

### Section symbols
`SectionProps.tsx` holds the compass, trophy, code blocks and message bubble, all built from three.js shapes and small canvas textures, on his right where no panel reaches. Each section has its own shot in `SceneCanvas.tsx` that makes room for them. The medal is `Medal.tsx`, attached to the body; its ribbon is the `ribbon` part of the character model, a thin shell over the sweater. With reduced motion the symbols appear at once and stay still.

### Asset pipeline
Only for the optional rigged character.
Full steps in `docs/avatar-pipeline.md`.
- Armature bones use the Mixamo prefix (`mixamorigHips`, `mixamorigSpine2`, `mixamorigHead`).
- NLA tracks are named exactly `Idle` and `Wave`. Export with "NLA Strips" or "Group by NLA Track" so clip names survive.
- Mesh under 25k triangles, textures 1024×1024 WebP/PNG.
- Export from Blender with Include: Selected Objects, Animation: NLA Tracks, and Draco compression on, directly to `public/models/aasrith-avatar.glb`. Final GLB under 5 MB (`gltf-transform optimize` is the fallback if it's over).
- In R3F, `SkeletonUtils.clone(scene)` (from `three-stdlib`) is called inside `useMemo` before `useAnimations(animations, group)`.
- Draco decoder is served from `/draco/` through drei `useGLTF.setDecoderPath`.

### Performance budget
- `<Canvas dpr={[1, 2]} frameloop="always">`, target 60 fps on a mid-range phone. One key light, two side lights, one hemisphere light and a 64px environment rendered once. No shadow maps.
- Canvas loaded with `next/dynamic({ ssr: false })`, then faded in. The save and chat buttons work before it arrives.
- GLB under 5 MB, textures 1024px max.
- With reduced motion: `frameloop="demand"`, single static pose.
- Initial JS for the route excludes `three` (loaded in the dynamic chunk).
- `/models/*` is cached for 1 hour with revalidation, because the filename is not hashed.

### Link security
`src/config/links.ts` is the only URL source. `src/lib/links.ts` exposes `isAllowedUrl`, `withUtm`, and `resolveOutbound`. Allowed schemes: `https:`, `mailto:`. Allowed hosts: derived from registry entries.

## Open tasks
- [ ] Add real Google and Apple credentials, then save each pass on a physical phone.
- [ ] Optional: replace the generated character with a rigged GLB made in Blender (`docs/avatar-pipeline.md`).
- [ ] Check on an iPhone: frame rate, motion prompt on first tap, PNG/SVG download, share sheet, and recovery after WebGL context loss.

## Completed
Config, wallet signers, QR, avatar code, UI and tests (waves 1 to 6), then request validation, the JWT length limit, signing-chain checks, share/copy fallback, motion-permission gating, and the one-screen character-stage redesign (which replaced a 3D desk).
