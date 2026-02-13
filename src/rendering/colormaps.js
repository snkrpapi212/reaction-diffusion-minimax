/**
 * @fileoverview Colormap Definitions for Reaction-Diffusion Visualization
 * 
 * Colormaps transform numerical concentration values (0.0-1.0) into
 * visible colors. The choice of colormap affects perception of the data.
 * 
 * Design principles used:
 * - perceptually uniform (equal changes in value = equal perceived changes)
 * - maintain visibility across the entire range
 * - distinct start and end colors for clarity
 * 
 * All colormaps use 256-entry lookup tables (LUTs) for performance.
 */

/**
 * Create a perceptually uniform colormap from RGB values
 * 
 * This helper interpolates between control points to create
 * a smooth, continuous colormap. It ensures that:
 * - Values between control points are smoothly interpolated
 * - The colormap has 256 discrete entries for LUT access
 * - Each channel (R, G, B) is interpolated independently
 * 
 * @param {Array<{pos: number, r: number, g: number, b: number}>} points
 * @returns {Array<{r: number, g: number, b: number}>} - 256 color entries
 */
function createColormap(points) {
  const cmap = [];
  
  // Create 256 entries
  for (let i = 0; i < 256; i++) {
    const t = i / 255; // Normalized position in [0, 1]
    
    // Find the two control points we're between
    let left = points[0];
    let right = points[points.length - 1];
    
    for (let j = 0; j < points.length - 1; j++) {
      if (t >= points[j].pos && t <= points[j + 1].pos) {
        left = points[j];
        right = points[j + 1];
        break;
      }
    }
    
    // Interpolate between control points
    // Using linear interpolation for simplicity
    // For perceptual uniformity, could use Lab space instead
    const localT = (t - left.pos) / (right.pos - left.pos || 1);
    
    cmap.push({
      r: Math.round(left.r + (right.r - left.r) * localT),
      g: Math.round(left.g + (right.g - left.g) * localT),
      b: Math.round(left.b + (right.b - left.b) * localT)
    });
  }
  
  return cmap;
}

/**
 * Viridis colormap - perceptually uniform purple to yellow
 * 
 * Designed for:
 * - Perceptual uniformity (no banding artifacts)
 * - Accessibility (readable by colorblind individuals)
 * - Maximum information preservation
 * 
 * Colors: Dark purple → Blue → Teal → Green → Yellow
 * 
 * @constant
 */
const VIRIDIS = createColormap([
  { pos: 0.0, r: 68,   g: 1,    b: 84   },
  { pos: 0.2, r: 72,   g: 35,   b: 116  },
  { pos: 0.4, r: 64,   g: 67,   b: 135  },
  { pos: 0.6, r: 52,   g: 102,  b: 137  },
  { pos: 0.8, r: 41,   g: 144,  b: 114  },
  { pos: 1.0, r: 253,  g: 231,  b: 37   }
]);

/**
 * Plasma colormap - purple to orange to yellow
 * 
 * High contrast, good for showing subtle variations.
 * Colors: Dark purple → Red → Orange → Yellow
 * 
 * @constant
 */
const PLASMA = createColormap([
  { pos: 0.0, r: 13,   g: 8,    b: 135  },
  { pos: 0.3, r: 126,  g: 3,    b: 168  },
  { pos: 0.5, r: 204,  g: 71,   b: 120  },
  { pos: 0.7, r: 248,  g: 149,  b: 64   },
  { pos: 1.0, r: 240,  g: 249,  b: 33   }
]);

/**
 * Inferno colormap - black through fire colors to white
 * 
 * High dynamic range with bright highlights.
 * Colors: Black → Dark purple → Red → Orange → Yellow → White
 * 
 * @constant
 */
const INFERNO = createColormap([
  { pos: 0.0, r: 0,    g: 0,    b: 4    },
  { pos: 0.2, r: 31,   g: 7,    b: 125  },
  { pos: 0.4, r: 150,  g: 10,   b: 163  },
  { pos: 0.6, r: 231,  g: 63,   b: 92   },
  { pos: 0.8, r: 248,  g: 149,  b: 26   },
  { pos: 1.0, r: 252,  g: 253,  b: 191  }
]);

/**
 * Grayscale colormap - black to white
 * 
 * Simple, high contrast. Good for scientific visualization
 * where color might distract from the actual pattern.
 * 
 * @constant
 */
const GRAYSCALE = createColormap([
  { pos: 0.0, r: 0,   g: 0,   b: 0   },
  { pos: 1.0, r: 255, g: 255, b: 255 }
]);

/**
 * Available colormap names
 * @constant
 */
const COLORMAP_NAMES = ['viridis', 'plasma', 'inferno', 'grayscale'];

/**
 * Get colormap by name
 * @param {string} name - Colormap name
 * @returns {Array<{r: number, g: number, b: number}>} - Colormap LUT
 */
export function getColormap(name) {
  switch (name) {
    case 'viridis':
      return VIRIDIS;
    case 'plasma':
      return PLASMA;
    case 'inferno':
      return INFERNO;
    case 'grayscale':
      return GRAYSCALE;
    default:
      return VIRIDIS;
  }
}

/**
 * Get all available colormap names
 * @returns {string[]} - Array of colormap names
 */
export function getColormapNames() {
  return [...COLORMAP_NAMES];
}

/**
 * Cycle to the next colormap
 * @param {string} current - Current colormap name
 * @returns {string} - Next colormap name
 */
export function cycleColormap(current) {
  const idx = COLORMAP_NAMES.indexOf(current);
  if (idx === -1) return COLORMAP_NAMES[0];
  return COLORMAP_NAMES[(idx + 1) % COLORMAP_NAMES.length];
}

export default {
  VIRIDIS,
  PLASMA,
  INFERNO,
  GRAYSCALE,
  getColormap,
  getColormapNames,
  cycleColormap
};
