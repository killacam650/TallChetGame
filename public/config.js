// Every tuning value for Tall Chet lives here.
// Distances are in "units": Chet's own standing height is always 100 units, at
// any real size, because the camera zooms out as he grows. So a gap of 70 means
// "70% of his height" whether he is 6 feet or 600 feet tall. Times are seconds.
export const CONFIG = {
  chet: {
    startHeight: 77, // inches: 6'5"
    doubleEvery: 40, // seconds for his height to double
    // How much of his growth his head and limb thickness share.
    // 1 = he scales up evenly, 0 = his head never grows at all.
    headGrowth: 0.78,
    duckRatio: 0.5, // height when fully ducked, as a share of standing height
    headBack: 7, // how far his head reaches behind and in front, for hits
    headFront: 7,
    stride: 1.15,
  },
  spurt: 1.25, // how much taller the growth spurt between levels makes him
  duck: {
    downTime: 0.55, // hold this long to get all the way down
    upTime: 0.26, // release: time to stand back up from the bottom
  },
  back: {
    fillShallow: 0.24, // meter per second for a slight duck (1 = full meter)
    fillDeep: 0.44, // meter per second at the very bottom
    drain: 0.6, // meter per second while standing
    popTime: 0.12, // how fast he springs upright when it fills
    lockTime: 0.75, // how long he then can't duck
  },
  bonk: {
    lives: 3,
    grow: 0.01, // taller by this share per bonk, for the rest of the level
    lump: 2.5, // height of each lump in units; lumps count as part of his head
    invincible: 1.3,
    freeze: 0.09, // tiny pause on impact
    shake: 2.2,
  },
  bonus: {
    coin: 0.005, // each coin makes him 0.5% taller
    shave: 0.005, // each close shave, multiplied by the combo
    shaveGap: 5, // clear an obstacle by less than this for a close shave
    maxCombo: 5,
  },
  coin: { height: 92, radius: 4.5 },
  levels: [
    {
      id: "house",
      name: "The House",
      length: 45,
      speed: 50, // units per second
      ceiling: 126,
      firstObstacle: 3.4,
      clearFinish: 2.6, // quiet seconds at the end
      gapEasy: 86, // highest gap, used at the start
      gapHard: 64, // lowest gap, used by the end
      restEasy: 1.75, // seconds of standing room between obstacles
      restHard: 1.05,
      pairChance: 0.22, // two obstacles close together
      coinChance: 0.6,
      kinds: { door: [9, 11], lamp: [13, 17] }, // widths
    },
    {
      id: "bus",
      name: "The School Bus",
      length: 45,
      speed: 57,
      ceiling: 126,
      firstObstacle: 3.2,
      clearFinish: 2.6,
      gapEasy: 82,
      gapHard: 61,
      restEasy: 1.55,
      restHard: 0.95,
      pairChance: 0.12,
      coinChance: 0.6,
      kinds: { roof: [20, 27], rail: [9, 11] },
      // Rails that arrive to a steady beat, all at the same height.
      group: { kind: "rail", chance: 0.38, count: [2, 3], beat: [0.85, 1] },
    },
    {
      id: "wedding",
      name: "The Wedding",
      length: 45,
      speed: 62,
      ceiling: 126,
      firstObstacle: 3,
      clearFinish: 2.6,
      gapEasy: 80,
      gapHard: 59.5,
      restEasy: 1.4,
      restHard: 0.86,
      pairChance: 0.2,
      coinChance: 0.6,
      // The bouquet is thrown: it appears later and flies in faster.
      kinds: { lights: [17, 21], disco: [13, 16], drape: [21, 27], bouquet: [14, 16] },
      // The DJ blows a fuse: dark from here to here. Things show up once they
      // are this many units away, at least a second before they reach him.
      blackout: { from: 17, to: 30, reveal: 88 },
    },
    {
      id: "sf",
      name: "San Francisco",
      length: 45,
      speed: 66,
      ceiling: 126,
      firstObstacle: 2.6,
      clearFinish: 2.2,
      gapEasy: 78.5,
      gapHard: 58.8,
      restEasy: 0.98,
      restHard: 0.98,
      pairChance: 0.3,
      coinChance: 0.6,
      kinds: { bridge: [17, 20], crane: [8, 10], copter: [11, 14], blimp: [14, 17] },
      // An earthquake: whatever arrives in this time bobs up and down.
      quake: { from: 19, to: 32, period: 0.9, bob: [4, 8] },
    },
    {
      // The final exam: every twist so far, one after another, then a new one.
      id: "moon",
      name: "The Moon",
      length: 45,
      speed: 72,
      ceiling: 126,
      firstObstacle: 2.4,
      clearFinish: 1.8,
      gapEasy: 75,
      gapHard: 58.1,
      restEasy: 0.93,
      restHard: 0.93,
      pairChance: 0.3,
      coinChance: 0.6,
      kinds: { satellite: [14, 17], station: [16, 19], astronaut: [8, 10], saucer: [12, 15], car: [12, 14], meteor: [10, 12] },
      blackout: { from: 8, to: 17, reveal: 96 },
      quake: { from: 18, to: 29.5, period: 0.8, bob: [4, 8] },
      // Meteors arrive `rush` times faster than he walks, with a warning first.
      meteors: { from: 4, storm: 30.5, chance: 0.45, stormChance: 0.85, rush: 2.3, rest: 0.94, warn: 1.3 },
    },
  ],
};
