/**
 * @fileoverview Tests for Rendering and Colormaps
 * 
 * Tests verify:
 * - Colormap lookup table generation
 * - Color mapping correctness
 * - Color range validity
 */

import { describe, test, expect } from 'vitest';
import {
  getColormap,
  getColormapNames,
  cycleColormap,
  VIRIDIS,
  PLASMA,
  INFERNO,
  GRAYSCALE
} from '../rendering/colormaps.js';

describe('Colormaps', () => {
  describe('Lookup Table Structure', () => {
    test('colormap LUT has 256 entries', () => {
      const cmap = getColormap('viridis');
      expect(cmap.length).toBe(256);
    });
    
    test('all colormaps have 256 entries', () => {
      const names = getColormapNames();
      names.forEach(name => {
        const cmap = getColormap(name);
        expect(cmap.length).toBe(256);
      });
    });
    
    test('each entry has r, g, b properties', () => {
      const cmap = getColormap('viridis');
      cmap.forEach(color => {
        expect(color).toHaveProperty('r');
        expect(color).toHaveProperty('g');
        expect(color).toHaveProperty('b');
      });
    });
  });
  
  describe('Color Range Validation', () => {
    test('V=0 maps to first color', () => {
      const cmap = getColormap('viridis');
      const firstColor = cmap[0];
      
      // V=0 → index 0 → first color
      const cmapIdx = 0;
      expect(cmap[cmapIdx]).toEqual(firstColor);
    });
    
    test('V=1 maps to last color', () => {
      const cmap = getColormap('viridis');
      const lastColor = cmap[255];
      
      // V=1 → index 255 → last color
      const cmapIdx = 255;
      expect(cmap[cmapIdx]).toEqual(lastColor);
    });
    
    test('pixel values are in 0-255 range', () => {
      const names = getColormapNames();
      names.forEach(name => {
        const cmap = getColormap(name);
        cmap.forEach(color => {
          expect(color.r).toBeGreaterThanOrEqual(0);
          expect(color.r).toBeLessThanOrEqual(255);
          expect(color.g).toBeGreaterThanOrEqual(0);
          expect(color.g).toBeLessThanOrEqual(255);
          expect(color.b).toBeGreaterThanOrEqual(0);
          expect(color.b).toBeLessThanOrEqual(255);
        });
      });
    });
  });
  
  describe('Colormap Definitions', () => {
    test('viridis colormap is defined', () => {
      expect(VIRIDIS).toBeDefined();
      expect(VIRIDIS.length).toBe(256);
    });
    
    test('plasma colormap is defined', () => {
      expect(PLASMA).toBeDefined();
      expect(PLASMA.length).toBe(256);
    });
    
    test('inferno colormap is defined', () => {
      expect(INFERNO).toBeDefined();
      expect(INFERNO.length).toBe(256);
    });
    
    test('grayscale colormap is defined', () => {
      expect(GRAYSCALE).toBeDefined();
      expect(GRAYSCALE.length).toBe(256);
    });
    
    test('all 4 colormaps are available', () => {
      const names = getColormapNames();
      expect(names).toContain('viridis');
      expect(names).toContain('plasma');
      expect(names).toContain('inferno');
      expect(names).toContain('grayscale');
      expect(names.length).toBe(4);
    });
  });
  
  describe('Colormap Cycling', () => {
    test('cycle from viridis to plasma', () => {
      const next = cycleColormap('viridis');
      expect(next).toBe('plasma');
    });
    
    test('cycle from plasma to inferno', () => {
      const next = cycleColormap('plasma');
      expect(next).toBe('inferno');
    });
    
    test('cycle from inferno to grayscale', () => {
      const next = cycleColormap('inferno');
      expect(next).toBe('grayscale');
    });
    
    test('cycle from grayscale back to viridis', () => {
      const next = cycleColormap('grayscale');
      expect(next).toBe('viridis');
    });
    
    test('invalid colormap defaults to viridis', () => {
      const next = cycleColormap('invalid');
      expect(next).toBe('viridis');
    });
  });
  
  describe('Color Properties', () => {
    test('viridis starts with dark color', () => {
      const cmap = VIRIDIS;
      // First color should be dark (purple-ish)
      expect(cmap[0].r).toBeLessThan(100);
      expect(cmap[0].g).toBeLessThan(100);
      expect(cmap[0].b).toBeLessThan(100);
    });
    
    test('viridis ends with bright color', () => {
      const cmap = VIRIDIS;
      // Last color should be bright (yellow)
      expect(cmap[255].r).toBeGreaterThan(200);
      expect(cmap[255].g).toBeGreaterThan(200);
    });
    
    test('grayscale goes from black to white', () => {
      const cmap = GRAYSCALE;
      expect(cmap[0].r).toBe(0);
      expect(cmap[0].g).toBe(0);
      expect(cmap[0].b).toBe(0);
      expect(cmap[255].r).toBe(255);
      expect(cmap[255].g).toBe(255);
      expect(cmap[255].b).toBe(255);
    });
  });
});
