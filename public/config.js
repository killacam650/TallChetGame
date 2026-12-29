// Every tuning value for Tall Chet lives here. Heights are in inches.
export const CONFIG = {
  chet: {
    startHeight: 77, // 6'5"
    // How much of his growth his head and limb thickness share.
    // 1 = he scales up evenly, 0 = his head never grows at all.
    // They always scale evenly in both directions, so his face never stretches.
    headGrowth: 0.78,
    // Height when fully ducked, as a share of his standing height.
    duckRatio: 0.5,
  },
};
