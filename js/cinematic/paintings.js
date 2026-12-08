// Living-painting shot definitions: replaces the weak 3D shots with Lucas's paintings (depth parallax, fx).
// uv glows: u left->right 0..1, v bottom->top 0..1 (v = 1 - fraction from the top of the image).
const cena = n => ({ img: `cenas/cena-${String(n).padStart(2, '0')}.webp`, depth: `depth/cena-${String(n).padStart(2, '0')}.png` });
const flash = (at, peak = 0.55, ms = 220) => ({ at, do: 'ui.flash', args: { color: '#e8eeff', ms, peak } });
const thunder = at => ({ at, do: 'sfx.thunder', args: { scale: 1 } });

const LIVE = {
  T0: { // Cena 01 behind the title
    beats: [{ from: 0, to: 1, light: 'auroraDia', paint: { ...cena(1), amp: 3.2, flick: 0.2, pulse: 0.2, vig: 0.5, cam: { zoom: [1.08, 1.28], pan: [[0.2, 0.0], [-0.3, 0.35]], orbit: [-4, 4], ease: 'easeInOutSine' },
      fx: [{ type: 'mist', n: 14, color: '#fff3dc', alpha: 0.06 }, { type: 'motes', n: 140, color: '#fff0c8', size: 0.05 }, { type: 'sparkle', n: 40, color: '#bfe2ff' }] } }],
    events: [],
  },
  P01: (o) => ({ // Lucas's united-realm painting opens the page, then the 3D aerial pull-back
    beats: [{ from: 0, to: 0.6, light: 'auroraDia', paint: { img: 'cenas/reino-unido.webp', depth: 'depth/reino-unido.png', amp: 3.4, flick: 0.2, cam: { zoom: [1.5, 1.5], pan: [[-4.2, -0.6], [4.2, 0.9]], orbit: [4, -4], ease: 'easeInOutSine' },
      fx: [{ type: 'mist', n: 14, color: '#ffffff', alpha: 0.07, center: [0, -1, -1.5] }, { type: 'motes', n: 130, color: '#fff2cc', size: 0.05 }, { type: 'sparkle', n: 40, color: '#ffffff' }], shimmer: [0.0, 0.22, 0.0007] } }, { ...o.beats[2], from: 0.6, to: 1 }],
    events: [{ at: 0.6, do: 'ui.flash', args: { color: '#fff1c8', ms: 600, peak: 0.45 } }, { at: 0, do: 'reino.boats', args: { dur: 16 } }, { at: 0.6, do: 'vfx.gulls', args: { pos: [-49.5, 22, 49.5], n: 6 } }, { at: 0.6, do: 'reino.clouds', args: { count: 20 } }],
  }),
  P04: {
    beats: [{ from: 0, to: 1, light: 'auroraDia', paint: { ...cena(4), amp: 3.2, flick: 0.4, cam: { zoom: [1.08, 1.32], pan: [[1.3, 0.1], [-1.2, 0.0]], orbit: [-5, 4] },
      fx: [{ type: 'motes', n: 150, color: '#fff2cc', size: 0.05 }, { type: 'sparkle', n: 30, color: '#ffffff' }, { type: 'mist', n: 6, color: '#ffffff', alpha: 0.04, center: [3, 1.5, -1.5], box: [8, 4, 2] }] } }],
    events: [{ at: 0.3, do: 'sfx.page' }, { at: 0.62, do: 'sfx.page' }],
  },
  P12: {
    beats: [{ from: 0, to: 1, light: 'auroraDia', paint: { img: 'cenas/lia-e-os-paes.webp', depth: 'depth/lia-e-os-paes.png', amp: 3.2, flick: 0.2, cam: { zoom: [1.35, 1.7], pan: [[-3.0, 0.5], [-2.2, 0.9]], orbit: [3, -4] },
      fx: [{ type: 'motes', n: 120, color: '#fff2cc', size: 0.05 }, { type: 'sparkle', n: 30, color: '#ffffff' }, { type: 'mist', n: 8, color: '#ffffff', alpha: 0.05, center: [0, 1.5, -1.5] }], shimmer: [0.7, 0.88, 0.0008] } }],
    events: [{ at: 0.33, do: 'sfx.bell' }],
  },
  P02: {
    beats: [{ from: 0, to: 1, light: 'auroraDia', paint: { ...cena(2), amp: 3.4, flick: 0.6, pulse: 0.6, cam: { zoom: [1.06, 1.34], pan: [[0.4, -0.2], [0, 0.45]], orbit: [-5, 4], ease: 'easeInOutSine' },
      glows: [{ u: 0.5, v: 0.63, size: 3.4, color: '#b66bff', i: 0.5, flick: 0.25, speed: 2.1 }, { u: 0.5, v: 0.63, size: 1.2, color: '#ffffff', i: 0.6 }, { u: 0.84, v: 0.88, size: 3.6, color: '#ffd89a', i: 0.45, flick: 0.05 }],
      fx: [{ type: 'motes', n: 150, color: '#ffe9b8', size: 0.05 }, { type: 'sparkle', n: 70, color: '#bfe8ff', size: 0.08 }, { type: 'magic', n: 36, color: '#b98cff', center: [0, 0.5, 1.2], box: [3, 5, 2] }] } }],
    events: [{ at: 0.02, do: 'sfx.bell' }],
  },
  P03: {
    beats: [{ from: 0, to: 1, light: 'auroraDia', paint: { ...cena(3), amp: 3.0, flick: 0.3, cam: { zoom: [1.1, 1.3], pan: [[-1.4, 0.1], [1.4, 0.3]], orbit: [5, -5] },
      fx: [{ type: 'motes', n: 130, color: '#fff2cc', size: 0.05 }, { type: 'mist', n: 10, color: '#e9f3ff', alpha: 0.05, center: [0, 1.5, -1] }, { type: 'sparkle', n: 40, color: '#ffffff' }] } }],
    events: [],
  },
  P05: {
    beats: [{ from: 0, to: 1, light: 'auroraDia', paint: { ...cena(5), amp: 3.2, flick: 1.0, pulse: 0.5, tint: [1.0, 0.97, 0.94], vig: 0.5, cam: { zoom: [1.08, 1.3], pan: [[-1.0, 0.0], [0.5, 0.25]], orbit: [4, -4] },
      glows: [{ u: 0.72, v: 0.66, size: 3.2, color: '#b88cff', i: 0.45, flick: 0.2, speed: 2 }, { u: 0.06, v: 0.68, size: 2.0, color: '#ffbb66', i: 0.5, flick: 0.5, speed: 11 }],
      fx: [{ type: 'embers', n: 70, color: '#ffc27a' }, { type: 'motes', n: 90, color: '#ffe0a0', size: 0.045 }] } }],
    events: [flash(0.88, 0.45), thunder(0.88)],
  },
  P06: {
    beats: [{ from: 0, to: 1, light: 'tempestade', paint: { ...cena(6), amp: 3.0, flick: 0.5, pulse: 0.9, tint: [0.97, 0.97, 1.0], vig: 0.55, cam: { zoom: [1.1, 1.36], pan: [[-0.6, 0.0], [0.4, 0.55]], orbit: [-4, 5] },
      glows: [{ u: 0.7, v: 0.66, size: 4.5, color: '#9c6bff', i: 0.6, flick: 0.35, speed: 3 }, { u: 0.68, v: 0.66, size: 1.5, color: '#ffffff', i: 0.5 }],
      fx: [{ type: 'rain', n: 520, alpha: 0.2 }, { type: 'magic', n: 90, color: '#c585ff', center: [1, -0.5, 1.2], box: [6, 6, 3] }, { type: 'embers', n: 40, color: '#ffc27a' }] } }],
    events: [flash(0.08, 0.6), thunder(0.08), flash(0.30, 0.5), thunder(0.30), flash(0.62, 0.7, 320), thunder(0.62), { at: 0.7, do: 'ui.flash', args: { color: '#c8a0ff', ms: 500, peak: 0.4 } }],
  },
  P08: {
    beats: [{ from: 0, to: 1, light: 'auroraDia', paint: { ...cena(8), amp: 3.2, flick: 0.4, cam: { zoom: [1.08, 1.26], pan: [[-1.6, 0.1], [1.2, 0.0]], orbit: [5, -4] },
      fx: [{ type: 'mist', n: 16, color: '#ffffff', alpha: 0.07, center: [0, 1.0, -1.5] }, { type: 'motes', n: 150, color: '#fff2cc', size: 0.05 }, { type: 'sparkle', n: 40, color: '#e8f4ff' }] } }],
    events: [],
  },
  P09: {
    beats: [{ from: 0, to: 1, light: 'eclipse', paint: { ...cena(9), amp: 3.2, flick: 1.1, pulse: 0.8, tint: [1.0, 0.96, 0.96], vig: 0.55, cam: { zoom: [1.06, 1.38], pan: [[0.2, 0.1], [-0.4, -1.1]], orbit: [-4, 4] },
      glows: [{ u: 0.44, v: 0.24, size: 2.6, color: '#c06bff', i: 0.7, flick: 0.3, speed: 2.4 }, { u: 0.09, v: 0.31, size: 2.4, color: '#ffb25a', i: 0.55, flick: 0.5, speed: 12 }, { u: 0.95, v: 0.88, size: 2.0, color: '#ffb25a', i: 0.3, flick: 0.5, speed: 10 }],
      fx: [{ type: 'embers', n: 60, color: '#ffbf70' }, { type: 'magic', n: 36, color: '#c585ff', center: [-0.5, -2.2, 1.0], box: [3, 3, 2] }, { type: 'motes', n: 70, color: '#ffe3a8', size: 0.04 }] } }],
    events: [],
  },
  P10: {
    beats: [{ from: 0, to: 1, light: 'auroraDia', paint: { ...cena(10), amp: 3.2, flick: 0.7, pulse: 0.5, cam: { zoom: [1.08, 1.42], pan: [[0.8, 0.3], [-0.9, -0.9]], orbit: [-4, 4] },
      glows: [{ u: 0.46, v: 0.30, size: 2.2, color: '#6fc4ff', i: 0.6, flick: 0.3, speed: 3 }, { u: 0.01, v: 0.93, size: 2.4, color: '#ffbb66', i: 0.5, flick: 0.5, speed: 11 }, { u: 0.84, v: 0.9, size: 3.4, color: '#ffd89a', i: 0.4, flick: 0.05 }],
      fx: [{ type: 'motes', n: 120, color: '#ffe9b8', size: 0.05 }, { type: 'sparkle', n: 24, color: '#9fdcff', center: [-0.5, -1.8, 1.0], box: [3, 2, 2] }, { type: 'mist', n: 8, color: '#fff3dc', alpha: 0.04, center: [4, 0, -1], box: [8, 5, 2] }] } }],
    events: [{ at: 0.82, do: 'sfx.glassTick' }, { at: 0.92, do: 'sfx.thud', args: { f: 70, vel: 0.5 } }],
  },
  P11: {
    beats: [{ from: 0, to: 1, light: 'auroraDia', paint: { ...cena(11), amp: 3.4, flick: 0.2, cam: { zoom: [1.08, 1.3], pan: [[-1.4, -0.2], [1.2, 0.4]], orbit: [5, -5] },
      fx: [{ type: 'motes', n: 160, color: '#fff2cc', size: 0.055 }, { type: 'mist', n: 12, color: '#ffffff', alpha: 0.07, center: [0, -1, -1.5] }, { type: 'sparkle', n: 40, color: '#ffffff' }] } }],
    events: [],
  },
  P12B: {
    beats: [{ from: 0, to: 1, light: 'auroraDia', paint: { ...cena(12), amp: 3.2, flick: 0.6, pulse: 0.9, cam: { zoom: [1.1, 1.3], pan: [[-1.6, 0.1], [0.8, 0.0]], orbit: [5, -4] },
      glows: [{ u: 0.09, v: 0.68, size: 2.0, color: '#c06bff', i: 0.6, flick: 0.3, speed: 2.4 }, { u: 0.84, v: 0.54, size: 4.2, color: '#b98cff', i: 0.35, flick: 0.3, speed: 2 }],
      fx: [{ type: 'magic', n: 60, color: '#c585ff', center: [4, 0, 0.5], box: [6, 6, 3] }, { type: 'embers', n: 40, color: '#ffc27a' }, { type: 'motes', n: 60, color: '#ffe3a8' }] } }],
    events: [{ at: 0.02, do: 'sfx.bell' }],
  },
  P13: {
    beats: [{ from: 0, to: 1, light: 'auroraDia', paint: { ...cena(13), amp: 3.4, flick: 0.5, cam: { zoom: [1.08, 1.42], pan: [[-1.8, 0.2], [0.6, -1.0]], orbit: [5, -4] },
      glows: [{ u: 0.03, v: 0.18, size: 2.0, color: '#ffbb66', i: 0.45, flick: 0.5, speed: 10 }],
      fx: [{ type: 'motes', n: 130, color: '#fff2cc', size: 0.05 }, { type: 'mist', n: 8, color: '#ffffff', alpha: 0.05, center: [4, 1, -1.5], box: [8, 5, 2] }] } }],
    events: [{ at: 0.8, do: 'sfx.bell' }],
  },
  P14: {
    beats: [{ from: 0, to: 1, light: 'auroraDia', paint: { img: 'cenas/cena-14.webp', depth: 'depth/cena-14.png', amp: 3.4, flick: 0.5, cam: { zoom: [1.1, 1.18], pan: [[-1.7, -0.1], [1.7, 0.15]], orbit: [4, -4] },
      fx: [{ type: 'motes', n: 140, color: '#fff2cc', size: 0.05 }, { type: 'sparkle', n: 40, color: '#ffffff' }, { type: 'mist', n: 8, color: '#ffffff', alpha: 0.05, center: [0, 1, -1.5] }] } }],
    // screen order Borin, Nara, Lia, Mira, Cael as the camera sweeps left to right
    events: [['Borin', 'o aprendiz da forja', 0.14], ['Nara', 'a guardiã das trilhas', 0.3], ['Lia', 'a cartógrafa', 0.46], ['Mira', 'a aprendiz dos cristais', 0.62], ['Cael', 'o arqueiro das colinas', 0.8]].map(([name, role, at]) => ({ at, do: 'ui.lowerThird', args: { name, role, seconds: 2.4 } })).concat([{ at: 0.9, do: 'ui.flash', args: { color: '#fff1c8', ms: 600, peak: 0.35 } }]),
  },
  // finale
  P15: {
    beats: [{ from: 0, to: 1, light: 'auroraDia', paint: { img: 'cenas/lia-e-os-paes.webp', depth: 'depth/lia-e-os-paes.png', amp: 3.2, flick: 0.2, cam: { zoom: [1.08, 1.32], pan: [[-1.2, 0.0], [1.0, 0.3]], orbit: [4, -5] },
      fx: [{ type: 'motes', n: 130, color: '#fff2cc', size: 0.05 }, { type: 'sparkle', n: 30, color: '#ffffff' }, { type: 'mist', n: 10, color: '#ffffff', alpha: 0.06, center: [0, 1.5, -1.5] }], shimmer: [0.7, 0.88, 0.0008] } }],
    events: [],
  },
  // chapter cards
  C1: { beats: [{ from: 0, to: 1, light: 'auroraDia', paint: { ...cena(3), amp: 3.4, flick: 0.2, vig: 0.6, cam: { zoom: [1.9, 1.5], pan: [[3.8, 1.6], [2.6, 0.8]], orbit: [-4, 4] },
      fx: [{ type: 'mist', n: 14, color: '#ffffff', alpha: 0.07, center: [3, 1, -1.5] }, { type: 'motes', n: 130, color: '#fff2cc', size: 0.05 }, { type: 'sparkle', n: 30, color: '#ffffff' }], shimmer: [0.5, 0.75, 0.0006] } }], events: [] },
  C2: { beats: [{ from: 0, to: 1, light: 'tempestade', paint: { ...cena(7), amp: 3.2, flick: 0.4, pulse: 0.9, tint: [0.92, 0.94, 1.0], vig: 0.6, cam: { zoom: [1.08, 1.3], pan: [[0, -0.4], [0, 0.3]], orbit: [-4, 4] },
      glows: [{ u: 0.52, v: 0.84, size: 4.5, color: '#d8b8ff', i: 0.6, flick: 0.3, speed: 3 }], fx: [{ type: 'magic', n: 60, color: '#c585ff', center: [0, 1.5, 1.0], box: [8, 5, 3] }, { type: 'sparkle', n: 40, color: '#bfd8ff' }] } }],
    events: [flash(0.62, 0.4), thunder(0.65)] },
  C3: { beats: [{ from: 0, to: 1, light: 'auroraDia', paint: { ...cena(8), amp: 3.6, flick: 0.2, vig: 0.6, cam: { zoom: [2.0, 1.7], pan: [[2.0, 2.0], [-1.2, 1.8]], orbit: [4, -4] },
      fx: [{ type: 'mist', n: 16, color: '#ffffff', alpha: 0.08, center: [0, 2.0, -1.5] }, { type: 'motes', n: 100, color: '#fff2cc', size: 0.05 }, { type: 'sparkle', n: 30, color: '#ffffff' }] } }], events: [] },
  C4: { beats: [{ from: 0, to: 1, light: 'portoGolden', paint: { ...cena(12), amp: 3.2, flick: 0.4, vig: 0.6, cam: { zoom: [1.1, 1.3], pan: [[-1.6, 0.1], [0.8, 0.0]], orbit: [4, -4] },
      fx: [{ type: 'motes', n: 120, color: '#ffe3a8', size: 0.05 }, { type: 'sparkle', n: 30, color: '#ffffff' }] } }], events: [{ at: 0.1, do: 'ui.counter', args: { n: 0 } }] },
  // finale chapters (no painting exists for these places: closest-matching scenes, re-framed)
  P16: { // Nara, trail markers: Cena 03 (map in hand, pointing at the river crossing), right-hand side
    beats: [{ from: 0, to: 1, light: 'auroraDia', paint: { ...cena(3), amp: 3.0, flick: 0.3, cam: { zoom: [1.5, 1.28], pan: [[3.2, -0.4], [1.2, 0.5]], orbit: [-4, 4] },
      glows: [{ u: 0.94, v: 0.52, size: 2.4, color: '#bfe8ff', i: 0.5, flick: 0.2, speed: 4, at: 0.7 }],
      fx: [{ type: 'motes', n: 130, color: '#d8e890', size: 0.05 }, { type: 'sparkle', n: 40, color: '#cfeeff' }, { type: 'mist', n: 8, color: '#e9f3ff', alpha: 0.05, center: [3, -1, -1], box: [8, 4, 2] }], shimmer: [0.0, 0.3, 0.0006] } }],
    events: [{ at: 0.04, do: 'sfx.hammer' }, { at: 0.1, do: 'sfx.hammer' }, { at: 0.16, do: 'sfx.hammer' }, { at: 0.88, do: 'sfx.sting', args: { n: 2 } }, { at: 0.88, do: 'ui.counter', args: { n: 2 } }],
  },
  P17: { // the healers' reserves: Cena 08, the daylight camp with the healers
    beats: [{ from: 0, to: 1, light: 'auroraDia', paint: { ...cena(8), amp: 3.2, flick: 0.3, cam: { zoom: [1.12, 1.45], pan: [[-1.8, 0.0], [0.8, -0.5]], orbit: [4, -4] },
      fx: [{ type: 'motes', n: 150, color: '#e6ee9a', size: 0.05 }, { type: 'sparkle', n: 30, color: '#ffffff' }, { type: 'mist', n: 10, color: '#ffffff', alpha: 0.06, center: [0, 1.0, -1.5] }] } }],
    events: [{ at: 0.88, do: 'sfx.sting', args: { n: 3 } }, { at: 0.88, do: 'ui.counter', args: { n: 3 } }],
  },
  P18: { // Borin's forge scale: Cena 14, Borin with hammer, rulers and the box on the table (left side)
    beats: [{ from: 0, to: 1, light: 'auroraDia', paint: { ...cena(14), amp: 3.2, flick: 0.5, cam: { zoom: [1.55, 1.3], pan: [[-3.6, -0.6], [-1.6, -0.2]], orbit: [-4, 4] },
      glows: [{ u: 0.08, v: 0.2, size: 2.2, color: '#ff9a3a', i: 0.5, flick: 0.5, speed: 11 }],
      fx: [{ type: 'embers', n: 90, color: '#ff9a3a' }, { type: 'motes', n: 90, color: '#ffe0a0', size: 0.045 }] } }],
    events: [{ at: 0.36, do: 'sfx.hammer' }, { at: 0.43, do: 'sfx.hammer' }, { at: 0.5, do: 'sfx.hammer' }, { at: 0.88, do: 'sfx.sting', args: { n: 4 } }, { at: 0.88, do: 'ui.counter', args: { n: 4 } }],
  },
  P19: { // Cael in the hills: Cena 14, the archer on the right, wind and light
    beats: [{ from: 0, to: 1, light: 'auroraDia', paint: { ...cena(14), amp: 3.2, flick: 0.3, cam: { zoom: [1.5, 1.28], pan: [[3.6, 0.0], [1.4, 0.3]], orbit: [4, -4] },
      fx: [{ type: 'motes', n: 160, color: '#fff2cc', size: 0.055, vel: [0.5, 0.08, 0] }, { type: 'sparkle', n: 40, color: '#ffffff' }, { type: 'mist', n: 8, color: '#ffffff', alpha: 0.05, center: [3, 1, -1.5], box: [8, 5, 2], vel: [0.5, 0, 0] }] } }],
    events: [{ at: 0.8, do: 'sfx.sting', args: { n: 5 } }, { at: 0.8, do: 'ui.counter', args: { n: 5 } }, { at: 0.9, do: 'ui.counterFlicker' }],
  },
  P20: { // Selena yields: Cena 09 pulled back from the core, violet light giving way to a warm sliver
    beats: [{ from: 0, to: 1, light: 'eclipse', paint: { ...cena(9), amp: 3.2, flick: 0.9, pulse: 0.8, tint: [1.0, 0.96, 0.96], vig: 0.55, cam: { zoom: [1.6, 1.12], pan: [[-0.9, -1.5], [0.2, 0.2]], orbit: [4, -4] },
      glows: [{ u: 0.44, v: 0.24, size: 2.6, color: '#c06bff', i: 0.7, flick: 0.3, speed: 2.4 }, { u: 0.09, v: 0.31, size: 2.4, color: '#ffb25a', i: 0.5, flick: 0.5, speed: 12 }, { u: 0.8, v: 0.72, size: 4.5, color: '#ffd9a0', i: 0.5, flick: 0.05, at: 0.62 }],
      fx: [{ type: 'magic', n: 40, color: '#c585ff', center: [-0.5, -2.2, 1.0], box: [3, 3, 2] }, { type: 'motes', n: 80, color: '#ffe3a8', size: 0.04 }] } }],
    events: [{ at: 0.8, do: 'ui.counterFlicker' }],
  },
  C5: { beats: [{ from: 0, to: 1, light: 'portoGolden', paint: { img: 'cenas/lia-e-os-paes.webp', depth: 'depth/lia-e-os-paes.png', amp: 3.4, flick: 0.2, vig: 0.6, cam: { zoom: [1.9, 1.5], pan: [[-2.6, 1.6], [-0.8, 0.8]], orbit: [-4, 4] },
      fx: [{ type: 'motes', n: 110, color: '#ffe3a8', size: 0.05 }, { type: 'sparkle', n: 30, color: '#ffffff' }, { type: 'mist', n: 8, color: '#fff3dc', alpha: 0.05, center: [-2, 1, -1.5] }], shimmer: [0.55, 0.85, 0.0006] } }], events: [] },
  P23: { // "Os caminhos estao abertos": art-ponte, slow push-in, light shafts, warm end glow
    beats: [{ from: 0, to: 1, light: 'portoGolden', paint: { img: 'depth/art-ponte.webp', depth: 'depth/art-ponte.png', amp: 3.6, flick: 0.2, vig: 0.5, bloom: 0.3, cam: { zoom: [1.05, 1.5], pan: [[0.6, 0.3], [0.2, 0.7]], orbit: [-3, 3], ease: 'easeInOutSine' },
      glows: [{ u: 0.78, v: 0.9, size: 6, color: '#ffd89a', i: 0.35, flick: 0.05 }, { u: 0.45, v: 0.8, size: 9, color: '#ffe2a8', i: 0.55, flick: 0.04, at: 0.55 }],
      fx: [{ type: 'mist', n: 6, color: '#ffe2a8', alpha: 0.05, additive: true, size: 7, center: [3, 2, 0], box: [10, 6, 3], vel: [0.05, 0, 0] }, { type: 'mist', n: 5, color: '#fff0c8', alpha: 0.04, additive: true, size: 5, center: [-3, 1, 0.5], box: [8, 6, 3], vel: [0.04, 0, 0] },
        { type: 'motes', n: 180, color: '#ffeab8', size: 0.055 }, { type: 'sparkle', n: 50, color: '#ffe8a0' }] } }],
    events: [{ at: 0.6, do: 'ui.flash', args: { color: '#ffe2a8', ms: 1600, peak: 0.28 } }, { at: 0.02, do: 'sfx.bell' }],
  },
  P21: {
    beats: [{ from: 0, to: 1, light: 'auroraDia', paint: { img: 'depth/art-ponte.webp', depth: 'depth/art-ponte.png', amp: 3.4, flick: 0.2, cam: { zoom: [1.08, 1.3], pan: [[-1.4, -0.2], [1.2, 0.4]], orbit: [5, -5] },
      fx: [{ type: 'motes', n: 160, color: '#fff2cc', size: 0.055 }, { type: 'mist', n: 12, color: '#ffffff', alpha: 0.07, center: [0, -1, -1.5] }, { type: 'sparkle', n: 50, color: '#ffe8a0' }] } }],
    events: [{ at: 0.45, do: 'ui.flash', args: { color: '#ffe8a0', ms: 700, peak: 0.3 } }],
  },
  P22: {
    beats: [{ from: 0, to: 1, light: 'auroraDia', paint: { img: 'depth/art-panorama.webp', depth: 'depth/art-panorama.png', amp: 3.6, flick: 0.2, cam: { zoom: [1.06, 1.3], pan: [[1.0, 0.1], [-0.6, 0.4]], orbit: [-5, 5] },
      fx: [{ type: 'mist', n: 14, color: '#ffffff', alpha: 0.07, center: [0, -1, -1.5] }, { type: 'motes', n: 120, color: '#fff2cc', size: 0.05 }, { type: 'sparkle', n: 40, color: '#ffffff' }], shimmer: [0.18, 0.36, 0.0006] } }],
    events: [],
  },
};

export function applyLive(SHOTS) {
  const only = new URLSearchParams(location.search).get('live');
  for (let i = 0; i < SHOTS.length; i++) {
    const s = SHOTS[i]; let L = LIVE[s.id]; if (!L) continue; if (typeof L === 'function') L = L(s);
    if (only === '0') continue;
    SHOTS[i] = { ...s, beats: L.beats, events: L.events, lightning: [], rain: undefined, live: true, kind: s.kind === 'title' ? 'title' : s.kind, transitionOut: s.transitionOut && s.transitionOut.type === 'cut' ? s.transitionOut : { type: 'fade', seconds: 0.5 } };
  }
}
