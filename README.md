# 5G Decoded

<!-- portfolio-status: done -->
<!-- portfolio-problem: Most 5G explanations are walls of acronyms. -->
<!-- portfolio-why: Newcomers can't picture how the parts fit together. -->
<!-- portfolio-solution: A 3D ride follows one message from phone to internet, with every part you can turn, pick and take apart. -->
<!-- portfolio-thumbnail: docs/screenshots/start.webp -->

Follow one little message from your phone to the internet, through a 3D world you can turn, pick and take apart. No jargon needed.

<a href="https://5g-decoded.netlify.app"><img src="docs/open-demo.svg" alt="Open live demo" height="52"></a>

**Live site: [5g-decoded.netlify.app](https://5g-decoded.netlify.app)**

[![The town: a phone, a radio tower and a small message with a face](docs/screenshots/start.webp)](https://5g-decoded.netlify.app)

## The eight stops

| Stop | What it shows | What you can do |
|---|---|---|
| Start | A town around a radio tower | Drag to turn it |
| What's new | 4G and 5G targets, as real counts of blocks | Compare speed, delay and devices |
| Journey | Phone, tower, core, internet | Send the message to each one |
| Tower | Open RAN: RU, DU, CU and RIC | Take the tower apart |
| Core | AMF as a gate, SMF as a signpost, UPF as a tunnel | See each one do its job |
| Waves | Low band, mid band and mmWave meeting a wall | Change the band |
| Slices | eMBB, URLLC and mMTC as three lanes | Lift out a lane |
| Try it | [NetPulse 5G](https://github.com/SaiGaneshhtml/netpulse-5g), my monitoring dashboard | Open the live demo |

![The tower taken apart](docs/screenshots/tower.webp)
![The core as a gate, a signpost and a tunnel](docs/screenshots/core.webp)
![On a phone](docs/screenshots/mobile.webp)

## How it is made

- **Three.js**, with every model built in code from simple rounded shapes. There are no model files to download.
- One continuous scene: scrolling moves the camera along a cable from stop to stop.
- Parts that never move are merged by colour, so a stop needs fewer than 100 draw calls.
- **Tailwind CSS v4** for the page around it, and plain JavaScript modules.
- A Play and Pause motion button. If a device asks for less motion, the ride starts paused and jumps between stops.
- All the text is real HTML, so the page still works without 3D.

The code is in `js/models.js` (the toy box), `js/stops.js` (the eight scenes), `js/world.js` (camera, light and travel) and `js/main.js` (page and controls).

## Run it locally

```bash
npm install
npm run build        # builds css/style.css from src/styles.css
npx serve .          # then open the address it prints
```

## Facts and credits

The 4G and 5G numbers are design targets from the ITU (IMT-Advanced and IMT-2020), not speeds you will always see. Fonts: Gabarito and Figtree. 3D library: [Three.js](https://threejs.org).

Built by [Sai Ganesh Dinavahi](https://saiganesh-dinavahi.netlify.app)
