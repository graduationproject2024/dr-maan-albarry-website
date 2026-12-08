# 22 — Surgical instrument registry (procedure simulators)

Source: `src/surgical-sim/anatomy/instruments.js` (`CATALOGUE`). Every instrument follows the cataract convention:
working tip at the local origin, body along +Z, +Y up. Units are millimetres, on the same scale as the eye model
(globe about 24 mm across), so each instrument is drawn at a believable size next to the anatomy.

## Selection rules

- Only instruments that are standard for the educational stage **and** already implied by that stage's text.
- Generic shapes: no brand, no model, no physician-specific inventory.
- No operative settings: no power, energy, duration, gauge or size is shown on screen or in the names and purposes. A
  pure test rejects any digit-plus-unit in the catalogue text.
- Where a size has to be chosen to draw the object, it is illustrative and stated as such (the trephine reuses the
  simulator's existing illustrative graft radius of 3.75 mm, and the purpose line says the size is illustrative).

## Registry

| id | English name | Arabic name | Used in (technique: stage) | Built from | Length × width (mm) | Parts / triangles |
|---|---|---|---|---|---|---|
| iolInjector | Lens injector and cartridge | حاقن العدسة مع الخرطوشة | IOL: insert | clear cartridge and nozzle, white barrel, accent plunger, dark grip | 70 × 9 | 7 / 3.7k |
| iclInjector | ICL injector and cartridge | حاقن العدسة الداخلية مع الخرطوشة | ICL: insert | same build as the lens injector, carrying the ICL | 70 × 9 | 7 / 3.7k |
| manipulator | Lens positioning instrument | أداة دقيقة لضبط وضع العدسة | ICL: position | steel shaft with a smooth, bent, blunt tip; satin ridged handle | 62 × 4 | 5 / 4.0k |
| femtoInterface | Femtosecond laser interface | واجهة ليزر الفيمتو ثانية | LASIK: flap; SMILE: lenticule | clear contact glass and cone, dark rim, device collar (cut away by the section plane) | 18 × 20 | 5 / 5.4k |
| excimerHead | Excimer laser head | رأس ليزر الإكسايمر | LASIK: reshape; PRK: reshape | device housing, dark aperture, a thin beam and a moving spot (symbolic, not the real scan) | 13 × 15 | 4 / 2.2k |
| flapSpatula | Flap spatula | ملعقة رفع الشريحة | LASIK: lift, replace | smooth blunt steel blade on a ridged handle | 60 × 3 | 4 / 3.6k |
| microForceps | Micro-forceps | ملقط دقيق | SMILE: remove | two steel jaws that open and close, satin handle | 60 × 3 | 5 / 4.8k |
| dropBottle | Eye-drop bottle | قطّارة قطرات العين | CXL: numbing; intravitreal: numbing | white bottle, tapered nozzle, accent cap ring | 31 × 11 | 3 / 1.5k |
| riboDropper | Riboflavin dropper | قطّارة الريبوفلافين | CXL: riboflavin | clear dropper with yellow riboflavin inside | 31 × 6 | 3 / 1.2k |
| uvSource | Ultraviolet light source | مصدر الأشعة فوق البنفسجية | CXL: uv | device housing with a violet aperture, and a clipped light column to the cornea | 11 × 13 | 4 / 2.2k |
| trephine | Trephine (round blade) | المِثقب الدائري (التريفين) | PK and DALK: remove | round steel cutting edge, clear sight window, dark handle | 34 × 8 | 3 / 4.5k |
| needleHolder | Needle holder and curved needle | ماسك الإبرة مع إبرة الخياطة | PK and DALK: stitches | fine steel jaws holding a half-circle needle with its suture | 63 × 5 | 5 / 4.8k |
| graftInjector | Donor-layer injector | حاقن طبقة المتبرع | EK: donor | clear glass tube with the rolled donor layer, rubber bulb | 43 × 5 | 5 / 1.2k |
| syringe | Syringe with a very fine needle | حقنة بإبرة دقيقة جداً | intravitreal: injection, spread | fine steel needle, hub, clear barrel with marks and liquid, plunger with rubber stopper | 64 × 13 | 20 / 6.5k |

The English and Arabic one-line purposes are in the catalogue and are shown in the instrument inspector (see 23).

Stages that the text describes but that show **no** instrument, on purpose:
- PRK epithelium: the removal method varies, so no tool is drawn, and a simplification line says so.
- IOL and ICL earlier stages, and the transplant and intravitreal examination stages: no instrument is implied by the text.
- Eyelid speculum: not drawn, because the eyelids are not modelled. A simplification line says so.

## Materials

Two material sets are shared by all instruments: `mats.inst` (not clipped) and `mats.instCut` (clipped by the section
plane, double-sided so the cut shows a solid wall). The set covers steel, satin steel, titanium, a dark handle, an
accent colour, white plastic, rubber, device housing (light and dark), clear plastic, glass, the needle hub, scale
marks, UV glow, laser glow, liquid, riboflavin and suture. The sets are disposed with the viewer.

## Scale checks

A pure test (`tests/surgical-instruments.spec.js`) builds every instrument and checks that:
- it has at least 3 parts and more than 900 triangles;
- it is 10 to 90 mm long and less than 25 mm wide;
- its working tip is at the origin, with the body along +Z.
