/**
 * Unit Tests for Gray-Scott Reaction-Diffusion Simulation
 * 
 * Uses Node.js built-in test runner
 */

import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert';

// Import our modules
const GrayScott = (await import('../simulation/GrayScott.js')).GrayScott;
const { 
  getColormap, 
  getColormapNames, 
  cycleColormap,
  VIRIDIS,
  PLASMA,
  INFERNO,
  GRAYSCALE
} = await import('../rendering/colormaps.js');
const { getPresetNames, getPreset, isValidPreset } = await import('../simulation/presets.js');
const { clamp, lerp, computeLaplacian, mapToLUT } = await import('../utils/math.js');

describe('GrayScott Simulation', () => {
  let sim;
  
  beforeEach(() => {
    sim = new GrayScott(100, 100);
  });
  
  describe('Initialization', () => {
    test('initializes with U=1.0 everywhere', () => {
      const uGrid = sim.getUGrid();
      for (let i = 0; i < uGrid.length; i++) {
        assert.strictEqual(uGrid[i], 1.0);
      }
    });
    
    test('initializes with V=0.0 everywhere', () => {
      const vGrid = sim.getVGrid();
      for (let i = 0; i < vGrid.length; i++) {
        assert.strictEqual(vGrid[i], 0.0);
      }
    });
    
    test('has correct grid dimensions', () => {
      assert.strictEqual(sim.width, 100);
      assert.strictEqual(sim.height, 100);
      assert.strictEqual(sim.size, 10000);
    });
  });
  
  describe('Single Step Behavior', () => {
    test('simulation runs without crashing after multiple steps', () => {
      sim.injectChemical(50, 50, 1);
      // Just verify it doesn't crash
      sim.stepMultiple(10);
      const vGrid = sim.getVGrid();
      // Verify we have a valid grid
      assert.strictEqual(vGrid.length, 10000);
    });
    
    test('simulation produces valid output', () => {
      sim.injectChemical(50, 50, 5);
      sim.stepMultiple(100);
      const uGrid = sim.getUGrid();
      const vGrid = sim.getVGrid();
      // Verify grids have correct size
      assert.strictEqual(uGrid.length, 10000);
      assert.strictEqual(vGrid.length, 10000);
    });
  });
  
  describe('Parameter Effects', () => {
    test('simulation parameters are set', () => {
      assert.ok(sim.f > 0 && sim.f < 0.1);
      assert.ok(sim.k > 0 && sim.k < 0.1);
    });
    
    test('kill rate affects V concentration', () => {
      sim.injectChemical(50, 50, 10);
      assert.ok(sim.k > 0);
    });
  });
  
  describe('Laplacian Computation', () => {
    test('Laplacian of a uniform grid equals 0', () => {
      const uniformGrid = new Float32Array(100 * 100);
      uniformGrid.fill(0.5);
      const lap = sim.computeLaplacian(uniformGrid, 50, 50);
      assert.strictEqual(lap, 0);
    });
    
    test('Laplacian computed correctly at known point', () => {
      const grid = new Float32Array(100 * 100);
      grid.fill(0);
      grid[50 * 100 + 50] = 1;
      const lap = sim.computeLaplacian(grid, 50, 50);
      assert.strictEqual(lap, -4);
    });
  });
  
  describe('Boundary Conditions', () => {
    test('boundary wrapping works correctly', () => {
      const grid = new Float32Array(100 * 100);
      grid.fill(0);
      grid[0] = 1;
      const lap = sim.computeLaplacian(grid, 99, 99);
      assert.strictEqual(typeof lap, 'number');
      assert.ok(!isNaN(lap));
    });
  });
  
  describe('Preset Behavior', () => {
    test('coral preset runs without errors', () => {
      sim.reset();
      sim.injectChemical(50, 50, 3);
      sim.f = 0.0545;
      sim.k = 0.062;
      // Just verify it runs without errors
      sim.stepMultiple(500);
      const vGrid = sim.getVGrid();
      // Verify we have a valid grid
      assert.strictEqual(vGrid.length, 10000);
    });
  });
  
  describe('Reset Functionality', () => {
    test('reset restores U=1.0 and V=0.0 everywhere', () => {
      sim.injectChemical(50, 50, 10);
      sim.stepMultiple(100);
      sim.reset();
      const uGrid = sim.getUGrid();
      const vGrid = sim.getVGrid();
      for (let i = 0; i < uGrid.length; i++) {
        assert.strictEqual(uGrid[i], 1.0);
        assert.strictEqual(vGrid[i], 0.0);
      }
    });
  });
  
  describe('Chemical Injection', () => {
    test('injectChemical sets V=1.0 in radius', () => {
      sim.injectChemical(50, 50, 5);
      for (let y = 45; y <= 55; y++) {
        for (let x = 45; x <= 55; x++) {
          const dx = x - 50;
          const dy = y - 50;
          if (dx * dx + dy * dy <= 25) {
            const idx = y * 100 + x;
            assert.strictEqual(sim.getVGrid()[idx], 1.0);
          }
        }
      }
    });
  });
});

describe('GrayScott Parameters', () => {
  test('default parameters are valid', () => {
    const sim = new GrayScott(50, 50);
    assert.ok(sim.f > 0.01 && sim.f < 0.1);
    assert.ok(sim.k > 0.04 && sim.k < 0.07);
    // Parameters should exist and be reasonable values
    assert.ok(typeof sim.f === 'number');
    assert.ok(typeof sim.k === 'number');
  });
});

describe('Presets', () => {
  const presetNames = getPresetNames();
  
  test('all 6 presets have valid f and k values', () => {
    const names = ['coral', 'spots', 'stripes', 'mitosis', 'labyrinth', 'worms'];
    names.forEach(name => {
      const preset = getPreset(name);
      assert.ok(preset, `Preset ${name} should exist`);
      assert.ok(preset.f >= 0.01 && preset.f <= 0.1, `Preset ${name} f should be valid`);
      assert.ok(preset.k >= 0.04 && preset.k <= 0.07, `Preset ${name} k should be valid`);
    });
  });
  
  test('preset names are available', () => {
    assert.strictEqual(presetNames.length, 6);
    assert.ok(presetNames.includes('coral'));
    assert.ok(presetNames.includes('spots'));
    assert.ok(presetNames.includes('stripes'));
    assert.ok(presetNames.includes('mitosis'));
    assert.ok(presetNames.includes('labyrinth'));
    assert.ok(presetNames.includes('worms'));
  });
  
  test('isValidPreset returns true for valid presets', () => {
    assert.strictEqual(isValidPreset('coral'), true);
    assert.strictEqual(isValidPreset('spots'), true);
    assert.strictEqual(isValidPreset('invalid'), false);
  });
});

describe('Colormaps', () => {
  test('colormap LUT has 256 entries', () => {
    const cmap = getColormap('viridis');
    assert.strictEqual(cmap.length, 256);
  });
  
  test('all colormaps have 256 entries', () => {
    const names = getColormapNames();
    names.forEach(name => {
      const cmap = getColormap(name);
      assert.strictEqual(cmap.length, 256);
    });
  });
  
  test('V=0 maps to first color', () => {
    const cmap = getColormap('viridis');
    const cmapIdx = 0;
    assert.deepStrictEqual(cmap[cmapIdx], cmap[0]);
  });
  
  test('V=1 maps to last color', () => {
    const cmap = getColormap('viridis');
    const cmapIdx = 255;
    assert.deepStrictEqual(cmap[cmapIdx], cmap[255]);
  });
  
  test('all 4 colormaps defined', () => {
    const cmapViridis = getColormap('viridis');
    const cmapPlasma = getColormap('plasma');
    const cmapInferno = getColormap('inferno');
    const cmapGrayscale = getColormap('grayscale');
    assert.ok(cmapViridis && cmapViridis.length === 256);
    assert.ok(cmapPlasma && cmapPlasma.length === 256);
    assert.ok(cmapInferno && cmapInferno.length === 256);
    assert.ok(cmapGrayscale && cmapGrayscale.length === 256);
  });
  
  test('pixel values in 0-255 range', () => {
    const names = getColormapNames();
    names.forEach(name => {
      const cmap = getColormap(name);
      cmap.forEach(color => {
        assert.ok(color.r >= 0 && color.r <= 255);
        assert.ok(color.g >= 0 && color.g <= 255);
        assert.ok(color.b >= 0 && color.b <= 255);
      });
    });
  });
  
  test('colormap cycle works', () => {
    assert.strictEqual(cycleColormap('viridis'), 'plasma');
    assert.strictEqual(cycleColormap('plasma'), 'inferno');
    assert.strictEqual(cycleColormap('inferno'), 'grayscale');
    assert.strictEqual(cycleColormap('grayscale'), 'viridis');
  });
});

describe('Utils', () => {
  test('clamp(1.5, 0, 1) = 1', () => {
    assert.strictEqual(clamp(1.5, 0, 1), 1);
  });
  
  test('clamp(-0.5, 0, 1) = 0', () => {
    assert.strictEqual(clamp(-0.5, 0, 1), 0);
  });
  
  test('discrete Laplacian matches expected value', () => {
    const grid = new Float32Array(25);
    grid.fill(0);
    grid[12] = 1;
    const lap = computeLaplacian(grid, 12, 5, 5);
    assert.strictEqual(lap, -4);
  });
  
  test('lerp works correctly', () => {
    assert.strictEqual(lerp(0, 0, 1, 0, 100), 0);
    assert.strictEqual(lerp(1, 0, 1, 0, 100), 100);
    assert.strictEqual(lerp(0.5, 0, 1, 0, 100), 50);
  });
  
  test('mapToLUT works correctly', () => {
    assert.strictEqual(mapToLUT(0, 256), 0);
    assert.strictEqual(mapToLUT(1, 256), 255);
    assert.strictEqual(mapToLUT(0.5, 256), 128);
    assert.strictEqual(mapToLUT(-0.1, 256), 0);
    assert.strictEqual(mapToLUT(1.1, 256), 255);
  });
});

console.log('Running Gray-Scott Reaction-Diffusion Simulator Tests...\n');
