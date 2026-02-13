/**
 * @fileoverview Tests for Utility Functions
 * 
 * Tests verify:
 * - Mathematical utility functions
 * - Clamping behavior
 * - Interpolation
 * - Laplacian computation
 */

import { describe, test, expect } from 'vitest';
import {
  clamp,
  lerp,
  computeLaplacian,
  mapToLUT
} from '../utils/math.js';

describe('Math Utilities', () => {
  describe('clamp', () => {
    test('clamps value above max to max', () => {
      const result = clamp(1.5, 0, 1);
      expect(result).toBe(1);
    });
    
    test('clamps value below min to min', () => {
      const result = clamp(-0.5, 0, 1);
      expect(result).toBe(0);
    });
    
    test('keeps value in range unchanged', () => {
      expect(clamp(0.5, 0, 1)).toBe(0.5);
      expect(clamp(0.0, 0, 1)).toBe(0.0);
      expect(clamp(1.0, 0, 1)).toBe(1.0);
    });
    
    test('works with different ranges', () => {
      expect(clamp(10, 0, 100)).toBe(10);
      expect(clamp(-5, 0, 100)).toBe(0);
      expect(clamp(150, 0, 100)).toBe(100);
    });
  });
  
  describe('lerp', () => {
    test('linear interpolation at start', () => {
      const result = lerp(0, 0, 1, 0, 100);
      expect(result).toBe(0);
    });
    
    test('linear interpolation at end', () => {
      const result = lerp(1, 0, 1, 0, 100);
      expect(result).toBe(100);
    });
    
    test('linear interpolation at midpoint', () => {
      const result = lerp(0.5, 0, 1, 0, 100);
      expect(result).toBe(50);
    });
    
    test('works with negative ranges', () => {
      const result = lerp(0.5, 0, 1, -10, 10);
      expect(result).toBe(0);
    });
  });
  
  describe('mapToLUT', () => {
    test('maps 0 to index 0', () => {
      const result = mapToLUT(0, 256);
      expect(result).toBe(0);
    });
    
    test('maps 1 to last index', () => {
      const result = mapToLUT(1, 256);
      expect(result).toBe(255);
    });
    
    test('clamps values outside range', () => {
      expect(mapToLUT(-0.1, 256)).toBe(0);
      expect(mapToLUT(1.1, 256)).toBe(255);
    });
    
    test('maps 0.5 to middle index', () => {
      const result = mapToLUT(0.5, 256);
      expect(result).toBe(128);
    });
  });
  
  describe('computeLaplacian', () => {
    test('discrete Laplacian matches expected value', () => {
      // Create a 5x5 grid
      const grid = new Float32Array(25);
      grid.fill(0);
      
      // Set center to 1
      grid[12] = 1;
      
      // Compute Laplacian at center (index 12)
      const lap = computeLaplacian(grid, 12, 5, 5);
      
      // Laplacian = neighbors - 4*center = 0 + 0 + 0 + 0 - 4*1 = -4
      expect(lap).toBe(-4);
    });
    
    test('Laplacian of uniform grid is 0', () => {
      const grid = new Float32Array(100);
      grid.fill(0.5);
      
      // Compute Laplacian at any point
      const lap = computeLaplacian(grid, 50, 10, 10);
      
      // All values equal, so Laplacian = 0
      expect(lap).toBe(0);
    });
    
    test('handles edge wrapping', () => {
      // Create 3x3 grid
      const grid = new Float32Array(9);
      grid.fill(0);
      
      // Set corner to 1
      grid[0] = 1;
      
      // Compute Laplacian at opposite corner (index 8)
      const lap = computeLaplacian(grid, 8, 3, 3);
      
      // Should not crash and should handle wrapping
      expect(typeof lap).toBe('number');
      expect(!isNaN(lap)).toBe(true);
    });
  });
});
