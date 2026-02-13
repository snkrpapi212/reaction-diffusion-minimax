/**
 * @fileoverview Utility Functions for Gray-Scott Simulation
 * 
 * Common mathematical utilities used throughout the simulation
 * and rendering pipeline.
 */

/**
 * Clamp a value to a specified range
 * 
 * This is a fundamental operation for:
 * - Keeping concentrations in valid range [0, 1]
 * - Preventing numerical instability
 * - Ensuring array indices are valid
 * 
 * @param {number} value - Value to clamp
 * @param {number} min - Minimum allowed value
 * @param {number} max - Maximum allowed value
 * @returns {number} - Clamped value
 */
export function clamp(value, min, max) {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

/**
 * Linear interpolation between two values
 * 
 * Maps a value from one range to another:
 * result = min + (value - inMin) * (max - min) / (inMax - inMin)
 * 
 * This is used for:
 * - Mapping simulation values to array indices
 * - Normalizing values for display
 * 
 * @param {number} value - Input value
 * @param {number} inMin - Input range minimum
 * @param {number} inMax - Input range maximum
 * @param {number} outMin - Output range minimum
 * @param {number} outMax - Output range maximum
 * @returns {number} - Interpolated value
 */
export function lerp(value, inMin, inMax, outMin, outMax) {
  return outMin + (value - inMin) * (outMax - outMin) / (inMax - inMin);
}

/**
 * Compute discrete Laplacian using 5-point stencil
 * 
 * The Laplacian measures how much a value differs from the
 * average of its neighbors. In the Gray-Scott model, this
 * represents diffusion - the spread of chemicals.
 * 
 * Mathematical definition:
 * ∇²X = (X[i-1] + X[i+1] + X[j-1] + X[j+1]) / 4 - X[i,j]
 * 
 * Which can be rewritten as:
 * ∇²X = X[i-1] + X[i+1] + X[j-1] + X[j+1] - 4*X[i,j]
 * 
 * @param {Float32Array} grid - 1D flattened 2D grid
 * @param {number} idx - Current cell index
 * @param {number} width - Grid width
 * @param {number} height - Grid height
 * @returns {number} - Laplacian value
 */
export function computeLaplacian(grid, idx, width, height) {
  const x = idx % width;
  const y = Math.floor(idx / width);
  
  // Get neighbor indices with toroidal wrapping
  // This creates a seamless, infinite grid
  const left = idx - 1;
  const right = idx + 1;
  const up = idx - width;
  const down = idx + width;
  
  // Handle wrapping at edges
  const actualLeft = x === 0 ? idx + width - 1 : left;
  const actualRight = x === width - 1 ? idx - width + 1 : right;
  const actualUp = y === 0 ? idx + width * (height - 1) : up;
  const actualDown = y === height - 1 ? idx - width * (height - 1) : down;
  
  // 5-point stencil formula
  return (
    grid[actualLeft] +
    grid[actualRight] +
    grid[actualUp] +
    grid[actualDown] -
    4 * grid[idx]
  );
}

/**
 * Map a value to an index in a lookup table
 * 
 * Ensures the value is clamped to the valid range before
 * converting to an integer index.
 * 
 * @param {number} value - Value in [0, 1]
 * @param {number} tableSize - Size of lookup table
 * @returns {number} - Integer index
 */
export function mapToLUT(value, tableSize = 256) {
  const clamped = clamp(value, 0, 1);
  return Math.min(tableSize - 1, Math.floor(clamped * tableSize));
}

export default {
  clamp,
  lerp,
  computeLaplacian,
  mapToLUT
};
