/**
 * @fileoverview Gray-Scott Reaction-Diffusion Simulation Core
 * 
 * The Gray-Scott model simulates two chemicals (U and V) that react and diffuse
 * across a 2D grid, producing complex self-organizing patterns.
 * 
 * The key insight is that this is a reaction-diffusion system where:
 * - U is the "food" chemical (high concentration initially)
 * - V is the "predator" chemical (injected by user)
 * - They react: 2V + U → 3V (V consumes U to reproduce)
 * - They diffuse at different rates
 * 
 * The feed rate (f) adds U, and the kill rate (k) removes V.
 * Different (f, k) combinations produce different patterns.
 */

/**
 * Configuration constants for the Gray-Scott simulation
 * These values are tuned to produce stable, interesting patterns
 */
const CONFIG = {
  /** Grid dimensions (width and height in cells) */
  width: 512,
  height: 512,
  
  /** Diffusion rates - V diffuses slower than U, creating patterns */
  Du: 0.2097,
  Dv: 0.105,
  
  /** Time step for Euler integration - kept small for stability */
  dt: 1.0,
  
  /** Default simulation steps per animation frame */
  defaultStepsPerFrame: 8,
  
  /** Initial concentrations */
  initialU: 1.0,
  initialV: 0.0
};

/**
 * Creates a new Float32Array filled with a constant value
 * Float32Array provides better performance than regular arrays
 * for large numerical computations due to:
 * - Contiguous memory layout (cache-friendly)
 * - Less memory overhead than JS objects
 * - Native typed arithmetic in modern JS engines
 * 
 * @param {number} width - Array width
 * @param {number} height - Array height
 * @param {number} value - Value to fill
 * @returns {Float32Array} - Flattened 2D array
 */
function createGrid(width, height, value) {
  const grid = new Float32Array(width * height);
  grid.fill(value);
  return grid;
}

/**
 * Gray-Scott Reaction-Diffusion Simulator
 * 
 * Uses double-buffering to avoid reading and writing to the same arrays
 * during simulation steps. This prevents race conditions and ensures
 * consistent results.
 * 
 * The simulation uses toroidal (wrapping) boundary conditions, meaning
 * cells on the left edge see neighbors from the right edge, and cells
 * on the top see neighbors from the bottom. This creates a seamless
 * infinite tiling effect.
 */
export class GrayScott {
  /**
   * Initialize the simulation with a grid of specified dimensions
   * @param {number} width - Grid width (default: 512)
   * @param {number} height - Grid height (default: 512)
   */
  constructor(width = CONFIG.width, height = CONFIG.height) {
    this.width = width;
    this.height = height;
    this.size = width * height;
    
    /**
     * Double buffering for U concentration:
     * - uCurrent: read from during simulation step
     * - uNext: write to during simulation step
     * Swapped after each full step
     */
    this.uCurrent = createGrid(width, height, CONFIG.initialU);
    this.uNext = createGrid(width, height, CONFIG.initialU);
    
    /**
     * Double buffering for V concentration:
     * - vCurrent: read from during simulation step
     * - vNext: write to during simulation step
     */
    this.vCurrent = createGrid(width, height, CONFIG.initialV);
    this.vNext = createGrid(width, height, CONFIG.initialV);
    
    /** Reaction parameters - these control pattern formation */
    this.f = 0.0545;  // Feed rate
    this.k = 0.062;   // Kill rate
    
    /** Number of simulation steps to run per frame */
    this.stepsPerFrame = CONFIG.defaultStepsPerFrame;
    
    /** Pause/resume state */
    this.isRunning = true;
  }
  
  /**
   * Get the 1D index for a 2D coordinate (row-major order)
   * 
   * We use a flattened 1D array instead of a 2D array for:
   * - Better cache locality during iteration
   * - Simpler memory allocation
   * - Easier interoperability with Canvas ImageData
   * 
   * @param {number} x - Column index
   * @param {number} y - Row index
   * @returns {number} - Flattened array index
   */
  getIndex(x, y) {
    // Use modulo for wrapping (toroidal boundary)
    // This ensures negative indices wrap correctly
    const wrappedX = (x + this.width) % this.width;
    const wrappedY = (y + this.height) % this.height;
    return wrappedY * this.width + wrappedX;
  }
  
  /**
   * Compute the discrete Laplacian using a 5-point stencil
   * 
   * The Laplacian ∇² measures how much a cell's value differs from
   * the average of its neighbors. Mathematically:
   * 
   * ∇²X[i,j] = X[i-1,j] + X[i+1,j] + X[i,j-1] + X[i,j+1] - 4*X[i,j]
   * 
   * This is equivalent to the sum of second derivatives in x and y,
   * representing the curvature of the field at each point.
   * 
   * The Laplacian is positive when neighbors are higher than the center
   * (concave down), and negative when neighbors are lower (concave up).
   * 
   * @param {Float32Array} grid - The grid to compute Laplacian on
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   * @returns {number} - Laplacian value at (x, y)
   */
  computeLaplacian(grid, x, y) {
    const idx = y * this.width + x;
    
    // Get indices of the 4 neighbors with wrapping
    // Using getIndex would be cleaner but slower due to function call overhead
    const left = ((x - 1 + this.width) % this.width) + y * this.width;
    const right = ((x + 1) % this.width) + y * this.width;
    const up = x + ((y - 1 + this.height) % this.height) * this.width;
    const down = x + ((y + 1) % this.height) * this.width;
    
    // 5-point stencil formula
    // This computes how much the cell differs from average of neighbors
    return grid[left] + grid[right] + grid[up] + grid[down] - 4 * grid[idx];
  }
  
  /**
   * Run one simulation step using Euler integration
   * 
   * The Gray-Scott equations are:
   * dU/dt = Du * ∇²U - U*V² + f*(1-U)
   * dV/dt = Dv * ∇²V + U*V² - (f+k)*V
   * 
   * Euler integration approximates these ODEs as:
   * U_next = U + dt * (reaction-diffusion term)
   * 
   * The key reaction is: 2V + U → 3V
   * - This is represented by -U*V² (U consumed) and +U*V² (V created)
   * - The rate is proportional to U*V² (probability of collision)
   * 
   * The feed term f*(1-U) slowly adds U to the system
   * The kill term -(f+k)*V removes V at rate (f+k)
   * 
   * @returns {void}
   */
  step() {
    const { width, height, uCurrent, vCurrent, uNext, vNext, f, k, Du, Dv, dt } = this;
    
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        
        const u = uCurrent[idx];
        const v = vCurrent[idx];
        
        // Compute Laplacians for diffusion
        // This spreads concentrations to neighboring cells
        const lapU = this.computeLaplacian(uCurrent, x, y);
        const lapV = this.computeLaplacian(vCurrent, x, y);
        
        // Reaction term: U*V²
        // This is the autocatalytic reaction 2V + U → 3V
        const reaction = u * v * v;
        
        /**
         * Compute next state using Euler integration:
         * 
         * U change = diffusion - reaction + feed
         * - Du * lapU: U spreads to neighbors
         * - reaction: U is consumed by reaction with V
         * + f * (1-U): U is added at rate f (restores to 1.0)
         * 
         * V change = diffusion + reaction - kill
         * + Dv * lapV: V spreads to neighbors
         * + reaction: V is created from U
         * - (f+k) * V: V is removed at rate f+k
         */
        const du = Du * lapU - reaction + f * (1 - u);
        const dv = Dv * lapV + reaction - (f + k) * v;
        
        // Update concentrations with time step
        // Clamp values to valid range [0, 1] for numerical stability
        uNext[idx] = Math.max(0, Math.min(1, u + dt * du));
        vNext[idx] = Math.max(0, Math.min(1, v + dt * dv));
      }
    }
    
    // Swap buffers: next becomes current for the next step
    // We swap references instead of creating new arrays
    const tempU = this.uCurrent;
    this.uCurrent = uNext;
    this.uNext = tempU;
    this.uNext.fill(CONFIG.initialU);  // Clear for next step
    
    const tempV = this.vCurrent;
    this.vCurrent = vNext;
    this.vNext = tempV;
    this.vNext.fill(CONFIG.initialV);  // Clear for next step
  }
  
  /**
   * Run multiple simulation steps per frame
   * Running multiple steps per frame speeds up the simulation
   * since each step only advances time by dt=1.0
   * 
   * @param {number} count - Number of steps to run
   * @returns {void}
   */
  stepMultiple(count) {
    for (let i = 0; i < count; i++) {
      this.step();
    }
  }
  
  /**
   * Inject chemical V at a specific location
   * 
   * When the user paints on the canvas, we inject a circular
   * blob of chemical V (and remove U) to seed pattern formation.
   * 
   * The circle has radius r, with V=1.0 and U=0.0 inside.
   * This "seeding" triggers the reaction-diffusion dynamics.
   * 
   * @param {number} cx - Center X coordinate
   * @param {number} cy - Center Y coordinate
   * @param {number} radius - Injection radius in cells
   * @returns {void}
   */
  injectChemical(cx, cy, radius) {
    const { uCurrent, vCurrent, width, height } = this;
    
    // Iterate over a bounding box around the circle
    const startX = Math.max(0, cx - radius);
    const endX = Math.min(width - 1, cx + radius);
    const startY = Math.max(0, cy - radius);
    const endY = Math.min(height - 1, cy + radius);
    
    const radiusSq = radius * radius;
    
    for (let y = startY; y <= endY; y++) {
      for (let x = startX; x <= endX; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const distSq = dx * dx + dy * dy;
        
        // Check if point is inside the circle
        if (distSq <= radiusSq) {
          const idx = y * width + x;
          // Set V to maximum, U to minimum
          // This creates a seed for the reaction
          vCurrent[idx] = 1.0;
          uCurrent[idx] = 0.0;
        }
      }
    }
  }
  
  /**
   * Reset the simulation to initial state
   * 
   * This clears all V (sets to 0) and restores U to 1.0 everywhere.
   * It's useful for restarting with new parameters.
   * 
   * @returns {void}
   */
  reset() {
    const { width, height, uCurrent, vCurrent } = this;
    
    // Fill with initial concentrations
    uCurrent.fill(CONFIG.initialU);
    vCurrent.fill(CONFIG.initialV);
    
    // Also clear the next buffers
    this.uNext.fill(CONFIG.initialU);
    this.vNext.fill(CONFIG.initialV);
  }
  
  /**
   * Get the V concentration grid for rendering
   * @returns {Float32Array} - The current V concentrations
   */
  getVGrid() {
    return this.vCurrent;
  }
  
  /**
   * Get the U concentration grid for rendering
   * @returns {Float32Array} - The current U concentrations
   */
  getUGrid() {
    return this.uCurrent;
  }
}

/**
 * Create a new Gray-Scott simulation instance
 * @param {number} width - Grid width
 * @param {number} height - Grid height
 * @returns {GrayScott} - New simulation instance
 */
export function createSimulation(width, height) {
  return new GrayScott(width, height);
}
