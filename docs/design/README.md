# Design references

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
| `barengin.png` | **Current** umbrella landing page (desktop mockup, softer style than the apps) | (image from the user) |
| `Friends Sharing a Smartphone Moment.png` | Hero illustration source (transparent PNG) for the landing page | (image from the user) |
| `landing/landing.dc.html` | Old landing page design, replaced by `barengin.png`; kept for reference | `Landing.dc.html` |
| `themes/sepakat-voting.dc.html` | Sepakat theme sample: voting screen | `SepakatVote.dc.html` |
| `themes/titip-daftar.dc.html` | Titip theme sample: shared list screen | `TitipList.dc.html` |
| `acakin.html` | Acakin create, join, and result screens | User-approved local proposal |
| `patungan.html` | Patungan create, input, and locked-result screens | Local reference following Acakin's layout |
| `ikutan.html` | Ikutan create, signup, and list screens | Local reference following the app family |

The built app (`apps/kapan`) has moved past the mockups in a few places (time slots, share sheet, tabs, admin controls); for those, the code is the reference and must follow the same style.

## Reading the files

They are HTML in the canvas's "Design Component" format: markup inside `<x-dc>`, all styling **inline** (`style="…"`), a `<helmet>` with fonts, and a small `class Component extends DCLogic` script for demo state. They don't render on their own in a browser (they need the canvas runtime, `support.js`), but they are easy to read: take colors, sizes, radii, spacing and copy straight from the inline styles. `{{…}}` are template holes filled by the script at the bottom. Links like `Hasil.dc.html` point to the canvas names in the table above.

## Per-app themes

Same design language everywhere (ink borders, hard offset shadows, Bricolage Grotesque + Inter, rounded cards, pressable buttons); each product has its own palette:

| Product | Mood | Ground | Primary (text on it) | Accent |
|---|---|---|---|---|
| Kapan Nih? | cheerful, organised | lilac `#F1EDFF` | violet `#5B3DF5` (white) | lemon `#FFD23F` |
| Sepakat | lively, energetic | peach `#FFF1EB` | coral `#FF6B4A` (**ink**, white fails contrast) | sky `#7CC6FF` |
| Titip | fresh, practical | mint tint `#EAFBF3` | green `#0E7C55` (white) | pink `#FF9EC7` |
| Acakin | fair, playful | pink tint `#FFEEF6` | magenta `#C2186B` (white) | lime `#B8F04A` |
| Patungan | practical, cheerful | cream `#FFF8DC` | honey `#FFB31A` (ink) | lavender `#B9A5FF` |
| Ikutan | active, organised | blue tint `#EAF4FF` | blue `#1D5FD1` (white) | orange `#FFA24C` |
| Landing (Barengin) | all three, softer | near-white with lilac/cream washes (`barengin.png`) | violet + a light tint of each product's color on its card | lemon |

Shared everywhere: ink `#1B1736`, white cards, `muted #4A4566`, `faint #6B6585`, and Kapan Nih?'s answer colors (Bisa mint `#7FE0C2`, Mungkin lemon, Nggak coral `#FF7A59`).
