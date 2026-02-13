/**
 * @fileoverview Preset Configurations for Gray-Scott Simulation
 * 
 * Different combinations of feed rate (f) and kill rate (k) produce
 * distinct pattern types in the Gray-Scott reaction-diffusion system.
 * 
 * These presets have been empirically found to produce stable, visually
 * distinct patterns. The patterns emerge from the interplay between:
 * - Feed rate: how fast chemical U is added
 * - Kill rate: how fast chemical V is removed
 * 
 * The parameter space shows different pattern "phases":
 * - Low f, high k: V dies out quickly, U dominates (blank)
 * - Medium f, k: Spots or stripes form
 * - High f, low k: V grows uncontrollably, fills grid
 * 
 * Chaos exists at boundaries between these phases.
 */

/**
 * Preset configurations for the Gray-Scott simulation
 * 
 * Each preset is named after the primary pattern it produces:
 * - coral: Coral-like interconnected structures
 * - spots: Isolated circular spots
 * - stripes: Parallel lines or bands
 * - mitosis: Cells dividing (circle -> figure-8 -> two circles)
 * - labyrinth: Maze-like winding paths
 * - worms: Short, worm-like structures
 * 
 * @constant {Object<string, {f: number, k: number}>}
 */
const PRESETS = {
  coral: {
    f: 0.0545,
    k: 0.062,
    description: 'Coral-like interconnected structures'
  },
  spots: {
    f: 0.035,
    k: 0.065,
    description: 'Isolated circular spots'
  },
  stripes: {
    f: 0.022,
    k: 0.051,
    description: 'Parallel stripes and bands'
  },
  mitosis: {
    f: 0.028,
    k: 0.062,
    description: 'Dividing cells pattern'
  },
  labyrinth: {
    f: 0.029,
    k: 0.057,
    description: 'Maze-like winding paths'
  },
  worms: {
    f: 0.078,
    k: 0.061,
    description: 'Short worm-like structures'
  }
};

/**
 * Get all preset names
 * @returns {string[]} - Array of preset names
 */
export function getPresetNames() {
  return Object.keys(PRESETS);
}

/**
 * Get preset configuration by name
 * @param {string} name - Preset name (case-sensitive)
 * @returns {{f: number, k: number, description: string}|undefined} - Preset config or undefined
 */
export function getPreset(name) {
  return PRESETS[name];
}

/**
 * Get all presets
 * @returns {Object<string, {f: number, k: number, description: string}>} - All presets
 */
export function getAllPresets() {
  return PRESETS;
}

/**
 * Validate that a preset has valid parameters
 * 
 * Feed rate (f) typically ranges from 0.01 to 0.1
 * Kill rate (k) typically ranges from 0.04 to 0.07
 * These ranges are empirically determined to produce patterns
 * 
 * @param {string} name - Preset name
 * @returns {boolean} - True if preset is valid
 */
export function isValidPreset(name) {
  const preset = PRESETS[name];
  if (!preset) return false;
  
  const { f, k } = preset;
  
  // Validate ranges
  // Feed rate: 0.01 to 0.1 produces interesting patterns
  // Kill rate: 0.04 to 0.07 works well with the defaults
  return f >= 0.01 && f <= 0.1 && k >= 0.04 && k <= 0.07;
}

export default PRESETS;
