/**
 * @fileoverview Renderer for Gray-Scott Simulation
 * 
 * Handles converting the simulation state (V concentration grid)
 * into visible pixels on an HTML5 Canvas.
 * 
 * Performance considerations:
 * - Use ImageData/putImageData for direct pixel manipulation
 * - Pre-compute colormap LUT for fast color lookup
 * - Process pixels in a single pass
 * - Use Uint8ClampedArray for pixel data
 */

import { getColormap } from './colormaps.js';

/**
 * Renderer for converting simulation state to canvas pixels
 * 
 * The renderer maps V concentration values to colors using a
 * colormap lookup table (LUT). This is more efficient than
 * computing colors on-the-fly for each pixel.
 */
export class Renderer {
  /**
   * Create a new renderer for a canvas
   * 
   * @param {HTMLCanvasElement} canvas - Target canvas element
   * @param {Object} options - Rendering options
   * @param {string} options.colormap - Colormap name (default: 'viridis')
   */
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    
    // Get canvas dimensions
    this.width = canvas.width;
    this.height = canvas.height;
    
    // Create ImageData object for pixel manipulation
    // ImageData uses a Uint8ClampedArray where each pixel has 4 values:
    // [R, G, B, A] (red, green, blue, alpha)
    this.imageData = this.ctx.createImageData(this.width, this.height);
    
    // Current colormap for visualization
    this.colormapName = options.colormap || 'viridis';
    this.colormap = getColormap(this.colormapName);
    
    // Performance tracking
    this.renderCount = 0;
  }
  
  /**
   * Render the simulation grid to the canvas
   * 
   * This method:
   * 1. Gets the V concentration values from the simulation
   * 2. Converts each value to a color using the colormap
   * 3. Writes pixels to the ImageData buffer
   * 4. Pushes the buffer to the canvas
   * 
   * @param {Float32Array} vGrid - V concentration grid from simulation
   * @returns {void}
   */
  render(vGrid) {
    const { width, height, imageData, colormap } = this;
    const pixels = imageData.data;
    
    /**
     * Render loop - iterate over all cells
     * 
     * For each cell:
     * 1. Get V concentration (0.0 to 1.0)
     * 2. Map to colormap index (0 to 255)
     * 3. Get RGB color from LUT
     * 4. Write to ImageData buffer
     * 
     * The colormap lookup is a simple array index operation,
     * which is much faster than computing colors mathematically.
     */
    for (let i = 0; i < width * height; i++) {
      const v = vGrid[i];
      
      // Clamp and convert to colormap index
      // V is in [0, 1], map to [0, 255]
      const cmapIdx = Math.min(255, Math.max(0, Math.floor(v * 255)));
      
      // Get color from lookup table
      const color = colormap[cmapIdx];
      
      // Write to pixel buffer
      // ImageData uses RGBA order
      const pxIdx = i * 4;
      pixels[pxIdx] = color.r;     // Red
      pixels[pxIdx + 1] = color.g; // Green
      pixels[pxIdx + 2] = color.b; // Blue
      pixels[pxIdx + 3] = 255;     // Alpha (fully opaque)
    }
    
    // Push the rendered pixels to the canvas
    // putImageData is the fastest way to update canvas pixels
    this.ctx.putImageData(imageData, 0, 0);
    
    this.renderCount++;
  }
  
  /**
   * Change the current colormap
   * 
   * Changing the colormap affects how V concentrations
   * are mapped to colors in subsequent renders.
   * 
   * @param {string} name - New colormap name
   * @returns {void}
   */
  setColormap(name) {
    if (this.colormapName !== name) {
      this.colormapName = name;
      this.colormap = getColormap(name);
    }
  }
  
  /**
   * Get the current colormap name
   * @returns {string}
   */
  getColormapName() {
    return this.colormapName;
  }
  
  /**
   * Resize the renderer to match a new canvas size
   * 
   * When the canvas is resized, we need to:
   * 1. Create a new ImageData buffer
   * 2. The simulation grid size remains fixed (we scale during render)
   * 
   * @param {number} newWidth - New canvas width
   * @param {number} newHeight - New canvas height
   * @returns {void}
   */
  resize(newWidth, newHeight) {
    this.width = newWidth;
    this.height = newHeight;
    this.imageData = this.ctx.createImageData(newWidth, newHeight);
  }
  
  /**
   * Clear the canvas with black
   * @returns {void}
   */
  clear() {
    this.ctx.fillStyle = '#000';
    this.ctx.fillRect(0, 0, this.width, this.height);
  }
  
  /**
   * Get rendering performance statistics
   * @returns {Object} - Render statistics
   */
  getStats() {
    return {
      renderCount: this.renderCount,
      colormap: this.colormapName
    };
  }
}

/**
 * Create a new renderer for a canvas
 * 
 * Factory function for convenient renderer creation.
 * 
 * @param {HTMLCanvasElement} canvas - Target canvas
 * @param {Object} options - Rendering options
 * @returns {Renderer} - New renderer instance
 */
export function createRenderer(canvas, options) {
  return new Renderer(canvas, options);
}
