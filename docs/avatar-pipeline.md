# Avatar pipeline: Blender + Mixamo → `public/models/aasrith-avatar.glb`

The app expects one Draco-compressed GLB under 5 MB with a Mixamo skeleton and two clips named exactly `Idle` and `Wave`. This is optional: the scene has a built-in character. After adding the file, set `USE_GLB_AVATAR` to `true` in `src/config/avatar.ts`.

## 1. Base mesh

Make a humanoid in **T-pose or A-pose**, facing **-Y** in Blender (front view), feet on the ground, about 1.8 m tall. Any of these work:
- **Ready Player Me** or **Avaturn**: create the avatar from a selfie, then download it as GLB.
- **Blender** (or MakeHuman / Character Creator), modelled by hand.

Then prepare it for Mixamo:
1. Import into Blender: File → Import → glTF (or FBX).
2. Remove any existing armature (Mixamo rigs it again). Apply all transforms with `Ctrl+A → All Transforms`.
3. Reduce the mesh to **under 25k triangles** with a Decimate modifier (Collapse). Check the count with Viewport Overlays → **Statistics**.
4. Resize every texture to **1024×1024** (Image Editor → Image → Resize) and save it as **WebP or PNG**.
5. Export: File → Export → **FBX**. Use these settings:
   - Path Mode: **Copy**, then click the box icon next to it to **embed textures**
   - Object Types: Mesh only
   - Apply Scalings: **FBX All**
   - Forward: **-Z Forward**, Up: **Y Up**

## 2. Rigging and animations on Mixamo

1. Go to [mixamo.com](https://www.mixamo.com), click **Upload Character**, and choose your `.fbx`.
2. In the auto-rigger, place the markers on the **chin, wrists, elbows, knees and groin**. Use **Standard Skeleton (65)** for the skeleton LOD, or 41 if the hands have no finger geometry.
3. Download the **base** character:
   - Pick any idle pose, or use the T-pose.
   - Format **FBX Binary (.fbx)**, Skin **With Skin**, Frames per Second **30**, Keyframe Reduction **none**.
   - Save as `aasrith-base.fbx`.
4. Download the **animation clips** with **Without Skin**, **FBX Binary**, **30 fps**, and **In Place** checked:
   - **Idle** (subtle breathing / standing idle): search "Breathing Idle" or "Standing Idle". Save as `idle.fbx`.
   - **Wave** (friendly greeting wave): search "Waving", one hand, about 2–3 s. Save as `wave.fbx`.
   - If a loop pops at the end, turn on **Trim** in Mixamo to remove the last frame.

## 3. Combine in Blender

1. Start a new scene (`File → New → General`) and delete the default cube, light and camera.
2. Import `aasrith-base.fbx` (File → Import → FBX). Under Armature, enable **Automatic Bone Orientation**.
3. Import `idle.fbx` and `wave.fbx` the same way. Each brings in its own armature with an action.
4. Open the **Dope Sheet → Action Editor**, select the base armature, and assign the idle action.
   - Rename the action to exactly **`Idle`**. The app matches clips by name.
   - Click **Push Down** to create an NLA track. Rename the track to **`Idle`**.
5. Repeat for the wave action. Name the action and the track exactly **`Wave`**. You should now have **two separate NLA tracks on the single base armature**.
6. Delete the two extra armatures that came with the clips. Keep only their actions (enable the fake-user shield icon).
7. Check the bone names in the Outliner. They must start with `mixamorig:` (for example `mixamorig:Hips`, `mixamorig:Spine2`, `mixamorig:Neck`, `mixamorig:Head`). GLTFLoader strips the colon, and the app looks for `mixamorigHips`, `mixamorigSpine2`, `mixamorigNeck` and `mixamorigHead`. Don't rename them.
8. In the Action Editor, clear the armature's active action slot (click the ✕ next to the action name). This keeps the rest pose clean, and the clips still live in the NLA tracks.

## 4. Export GLB

First, in Object Mode, **select the mesh and the armature** (click one, then Shift-click the other). Then go to File → Export → **glTF 2.0 (.glb/.gltf)**:
- Format: **glTF Binary (.glb)**
- Include: **Selected Objects** on, **Custom Properties** off
- Transform: **+Y Up**
- Data → Mesh: Apply Modifiers on, UVs on, Normals on
- Data → Armature: **Export Deformation Bones Only** on
- Animation: **Animation** on, Mode **NLA Tracks**. Turn **Always Sample Animations** on and **Optimize Animation Size** on.
- Data → **Compression** on (Draco). Use the defaults (level 6). The app decodes it with the decoder in `public/draco/`.

Save directly to **`public/models/aasrith-avatar.glb`** in this repo.

## 5. Check the file (target < 5 MB)

```bash
npx @gltf-transform/cli inspect public/models/aasrith-avatar.glb
```

`inspect` must list exactly two animations, named `Idle` and `Wave`. If the file is over 5 MB, shrink it further without going back to Blender:

```bash
npx @gltf-transform/cli optimize public/models/aasrith-avatar.glb public/models/aasrith-avatar.glb \
  --compress draco --texture-compress webp --texture-size 1024
```

Check the size:

```bash
# macOS/Linux
ls -lh public/models/aasrith-avatar.glb
# PowerShell
(Get-Item public/models/aasrith-avatar.glb).Length / 1MB
```

The app serves the Draco decoder from `/draco/`. `node scripts/generate-assets.mjs` copies it from `three` into `public/draco/`.

## 6. Verify in the app

```bash
npm run dev
```
Open http://localhost:3000 and check the following:
- [ ] The model stands with its feet at the bottom and the upper body framed. The app rescales it to 1.8 m automatically.
- [ ] `Idle` loops (breathing).
- [ ] Tapping the avatar plays `Wave` once, then blends back to `Idle`.
- [ ] Moving the mouse, or tilting the phone, turns the head and upper body slightly. On iOS, allow motion access after the first tap.
- [ ] With "Reduce Motion" turned on in the OS, the avatar holds a still pose.
- [ ] If you rename the file temporarily, `/images/aasrith.png` appears instead.

## How the app consumes it

`src/components/avatar/AvatarModel.tsx` does the following:
1. Loads the file with `useGLTF("/models/aasrith-avatar.glb", "/draco/")`.
2. Calls `SkeletonUtils.clone(scene)` (from `three-stdlib`) inside `useMemo`, so skinned meshes bind to the copy's bones.
3. Attaches `useAnimations(animations, group)`, then finds clips by name. Prefixes like `Armature|Idle` also match.
4. Cross-fades `Idle` to `Wave` (0.35 s) and back again (0.45 s) when the `finished` event fires.
5. Adds small clamped rotations to `mixamorigHead`, `mixamorigNeck` and `mixamorigSpine2` after the mixer updates each frame.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Model lying down or facing away | Re-export with +Y Up. Apply rotation in Blender before export. |
| Mesh explodes or stretches when animating | The clip armature doesn't match the base. Download all clips from the same uploaded character. |
| No animations found | Check the clip names with `gltf-transform inspect`. Check that the NLA tracks were exported. |
| Character slides across the screen | Re-download the clip with **In Place** checked. |
| File is too big | Lower `--texture-size` to 512. Decimate the mesh. Drop finger bones (41-bone skeleton). |
