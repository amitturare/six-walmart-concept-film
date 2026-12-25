# "Six": Walmart concept film, 54.4 s, 1920 × 1080, 30 fps (23 Dec 2026)

Unofficial concept. Not made for, approved by or connected to Walmart. The logo is Walmart's trademark (vector from Wikimedia Commons). Get permission before using it as an advert.

![Still from the film](poster.png)

**Watch:** [Six-Walmart-concept-film-v3.mp4](Six-Walmart-concept-film-v3.mp4)

**Idea.** Walmart's spark has six rays. A girl grows from one to six; each year adds a ray, and the rays become what she needs that year. Each year is also one step of the shop: need (3:07 am), aisle, cart, checkout, drone delivery, home. The music box gains one note a year and is whole at six.

- `main.js` timeline and movement; `props.js`, `store.js`, `people.js` models; `audio.py` music and sound. All drawn or synthesised by code.
- Quick look in three.js: `node render.mjs --at=11,24,39` (stills in `out/stills`).
- Final picture (Blender, Cycles): `node export.mjs`, then `./render_all.sh` (about 2 hours on an M4, safe to stop and restart), `blender -b -P audio.py`, then `sh finish.sh NAME.mp4`. Current film: `Six-Walmart-concept-film-v3.mp4` (24 Dec 2026).
- Fast metal parts and the fading receipt (frames 468-482, 548-566, 663-676, 753-764, 1421-1437) need `--samples 128`; frames 1256-1265 are cross-faded into 1266 with ffmpeg after rendering.
- After a change to a scene, delete that scene's frames in `out/r` and run the same steps; only the missing frames are rendered.

## Setup

Needs Node.js, Blender, ffmpeg and Playwright's Chromium. Written for and tested only on an Apple silicon Mac.

```sh
npm install
npx playwright-core install chromium
```

`out/` (rendered frames, exported scene, sound) is not in the repository; the steps above create it.

The Figtree font is under the SIL Open Font License (`assets/figtree-OFL.txt`).
