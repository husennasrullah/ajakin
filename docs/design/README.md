# Design references

Rules for tokens, components, motion and copy are in the [style guide](./style-guide.md).

Design references for Bareng / Barengin. The original approved files were copied from the private Claude design canvas
(https://claude.ai/artifact/Wz4aCxDHxrjsFLEC1MTahC; only the owner's Claude account can open it) on 2026-12-11. Acakin was approved from a local HTML proposal on 2026-12-14.

**Approved files are the visual source of truth.** Patungan and Ikutan are local references following the same design language; their screens can still be refined after review. If the canvas changes, re-copy the changed files here so every agent sees the same thing.

Rejected alternatives (B "Kalem & bersih", C "Malam neon") are intentionally not kept.

## Files

| File | What | Canvas name |
|---|---|---|
| `kapan/1-buat-acara.dc.html` | Kapan Nih?: create event (title + calendar) | `Main.dc.html` |
| `kapan/2-isi-tanggal.dc.html` | Kapan Nih?: friend answers per date | `Room.dc.html` |
| `kapan/3-hasil.dc.html` | Kapan Nih?: results, best date, finalize | `Hasil.dc.html` |
| `landing/barengin.png` | Umbrella landing page (desktop mockup, softer style than the apps) | (image from the user) |
| `landing/hero-people-source.png` | Hero illustration source (transparent PNG) for the landing page | (image from the user) |
| `sepakat/voting.dc.html` | Sepakat theme sample: voting screen | `SepakatVote.dc.html` |
| `titip/daftar.dc.html` | Titip theme sample: shared list screen | `TitipList.dc.html` |
| `acakin/screens.html` | Acakin create, join, and result screens | User-approved local proposal |
| `patungan/screens.html` | Patungan create, input, and locked-result screens | Local reference following Acakin's layout |
| `ikutan/screens.html` | Ikutan create, signup, and list screens | Local reference following the app family |

The built app (`apps/kapan`) has moved past the mockups in a few places (time slots, share sheet, tabs, admin controls); for those, the code is the reference and must follow the same style.

## Reading the files

The `.dc.html` files are HTML in the canvas's "Design Component" format: markup inside `<x-dc>`, all styling **inline** (`style="…"`), a `<helmet>` with fonts, and a small `class Component extends DCLogic` script for demo state. They don't render on their own in a browser (they need the canvas runtime, `support.js`), but they are easy to read: take colors, sizes, radii, spacing and copy straight from the inline styles. `{{…}}` are template holes filled by the script at the bottom. Links like `Hasil.dc.html` point to the canvas names in the table above.

## Per-app themes

Each product has its own palette; see the [style guide](./style-guide.md#per-app-themes).
