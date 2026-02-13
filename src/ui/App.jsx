/**
 * @fileoverview Main Application Component for Gray-Scott Simulator
 * 
 * This is the root component that:
 * - Initializes the simulation and renderer
 * - Handles the animation loop
 * - Manages user interactions (mouse, keyboard)
 * - Coordinates between simulation, rendering, and UI
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GrayScott, createSimulation } from '../simulation/GrayScott.js';
import { createRenderer } from '../rendering/Renderer.js';
import { getColormapNames, cycleColormap } from '../rendering/colormaps.js';
import { getPreset, getAllPresets } from '../simulation/presets.js';
import { Controls } from './Controls.jsx';

/**
 * Default simulation parameters
 * These are the starting values before user adjustment
 */
const DEFAULT_PARAMS = {
  f: 0.0545,
  k: 0.062,
  speed: 8,
  brushSize: 10
};

/**
 * Default preset name
 */
const DEFAULT_PRESET = 'coral';

/**
 * Main App Component
 * 
 * Manages the complete application including:
 * - Canvas setup and sizing
 * - Simulation initialization
 * - Animation loop
 * - User interaction handling
 * - UI state management
 */
export function App() {
  // Refs for simulation and rendering (these persist across renders)
  const canvasRef = useRef(null);
  const simulationRef = useRef(null);
  const rendererRef = useRef(null);
  const animationRef = useRef(null);
  const lastFrameTimeRef = useRef(0);
  const frameCountRef = useRef(0);
  const fpsUpdateTimeRef = useRef(0);
  
  // UI state
  const [params, setParams] = useState(DEFAULT_PARAMS);
  const [preset, setPreset] = useState(DEFAULT_PRESET);
  const [colormap, setColormap] = useState('viridis');
  const [fps, setFps] = useState(60);
  const [isRunning, setIsRunning] = useState(true);
  const [isPausedByUser, setIsPausedByUser] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  
  /**
   * Initialize the simulation on component mount
   */
  useEffect(() => {
    if (!canvasRef.current) return;
    
    const canvas = canvasRef.current;
    
    // Set canvas size to fill window
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    // Initialize simulation with 512x512 grid
    // This is the standard size for Gray-Scott simulation
    // It provides good detail while maintaining performance
    const gridSize = 512;
    simulationRef.current = createSimulation(gridSize, gridSize);
    
    // Initialize renderer
    rendererRef.current = createRenderer(canvas, { colormap });
    
    // Handle window resize
    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      if (rendererRef.current) {
        rendererRef.current.resize(window.innerWidth, window.innerHeight);
      }
    };
    
    window.addEventListener('resize', handleResize);
    
    // Cleanup on unmount
    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);
  
  /**
   * Animation loop
   * 
   * The animation loop:
   * 1. Runs simulation steps (multiple per frame for speed)
   * 2. Renders the current state
   * 3. Tracks FPS for performance monitoring
   * 
   * Using requestAnimationFrame ensures:
   * - Smooth 60fps rendering
   * - Efficient CPU usage (pauses when tab is hidden)
   * - Automatic frame rate adaptation
   */
  const animate = useCallback((timestamp) => {
    if (!simulationRef.current || !rendererRef.current) {
      animationRef.current = requestAnimationFrame(animate);
      return;
    }
    
    const sim = simulationRef.current;
    const renderer = rendererRef.current;
    
    // Only update if simulation is running
    if (isRunning && !isPausedByUser) {
      // Run multiple simulation steps per frame
      // This speeds up the simulation visual progression
      // while maintaining the same frame rate
      sim.stepMultiple(params.speed);
    }
    
    // Render the current state
    // We render V concentration, which shows the patterns
    const vGrid = sim.getVGrid();
    renderer.render(vGrid);
    
    // FPS calculation
    frameCountRef.current++;
    const fpsUpdateInterval = 500; // Update FPS display every 500ms
    
    if (timestamp - fpsUpdateTimeRef.current > fpsUpdateInterval) {
      const elapsed = timestamp - fpsUpdateTimeRef.current;
      const currentFps = (frameCountRef.current / elapsed) * 1000;
      setFps(currentFps);
      frameCountRef.current = 0;
      fpsUpdateTimeRef.current = timestamp;
    }
    
    // Continue animation loop
    animationRef.current = requestAnimationFrame(animate);
  }, [isRunning, isPausedByUser, params.speed]);
  
  // Start animation loop
  useEffect(() => {
    animationRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [animate]);
  
  /**
   * Inject chemical at mouse position
   * 
   * When the user drags on the canvas, we inject
   * chemical V at that location to seed pattern formation.
   * 
   * @param {number} x - Mouse X position
   * @param {number} y - Mouse Y position
   */
  const injectAtPosition = useCallback((x, y) => {
    if (!simulationRef.current) return;
    
    const sim = simulationRef.current;
    
    // Scale canvas coordinates to grid coordinates
    // The canvas may be larger than the simulation grid
    const scaleX = sim.width / window.innerWidth;
    const scaleY = sim.height / window.innerHeight;
    
    const gridX = Math.floor(x * scaleX);
    const gridY = Math.floor(y * scaleY);
    
    // Inject chemical in a circle
    sim.injectChemical(gridX, gridY, params.brushSize);
  }, [params.brushSize]);
  
  /**
   * Mouse event handlers for painting
   */
  const handleMouseDown = useCallback((e) => {
    setIsDrawing(true);
    injectAtPosition(e.clientX, e.clientY);
  }, [injectAtPosition]);
  
  const handleMouseMove = useCallback((e) => {
    if (isDrawing) {
      injectAtPosition(e.clientX, e.clientY);
    }
  }, [isDrawing, injectAtPosition]);
  
  const handleMouseUp = useCallback(() => {
    setIsDrawing(false);
  }, []);
  
  /**
   * Keyboard shortcuts
   */
  useEffect(() => {
    const handleKeyDown = (e) => {
      switch (e.code) {
        case 'Space':
          e.preventDefault();
          setIsPausedByUser((prev) => !prev);
          break;
          
        case 'KeyR':
          if (simulationRef.current) {
            simulationRef.current.reset();
          }
          break;
          
        case 'Digit1':
        case 'Digit2':
        case 'Digit3':
        case 'Digit4':
        case 'Digit5':
        case 'Digit6':
          const presetIndex = parseInt(e.code.slice(-1)) - 1;
          const presetNames = Object.keys(getAllPresets());
          if (presetIndex >= 0 && presetIndex < presetNames.length) {
            const newPreset = presetNames[presetIndex];
            const presetConfig = getPreset(newPreset);
            if (presetConfig) {
              setPreset(newPreset);
              setParams((prev) => ({
                ...prev,
                f: presetConfig.f,
                k: presetConfig.k
              }));
            }
          }
          break;
          
        case 'KeyC':
          setColormap((prev) => cycleColormap(prev));
          if (rendererRef.current) {
            rendererRef.current.setColormap(cycleColormap(colormap));
          }
          break;
          
        default:
          break;
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [colormap]);
  
  /**
   * Update simulation parameters
   */
  const handleParamChange = useCallback((newParams) => {
    setParams(newParams);
    if (simulationRef.current) {
      simulationRef.current.f = newParams.f;
      simulationRef.current.k = newParams.k;
      simulationRef.current.stepsPerFrame = newParams.speed;
    }
  }, []);
  
  /**
   * Change preset
   */
  const handlePresetChange = useCallback((newPreset) => {
    const config = getPreset(newPreset);
    if (config) {
      setPreset(newPreset);
      setParams((prev) => ({
        ...prev,
        f: config.f,
        k: config.k
      }));
      if (simulationRef.current) {
        simulationRef.current.f = config.f;
        simulationRef.current.k = config.k;
      }
    }
  }, []);
  
  /**
   * Cycle colormap
   */
  const handleColormapChange = useCallback(() => {
    setColormap((prev) => {
      const next = cycleColormap(prev);
      if (rendererRef.current) {
        rendererRef.current.setColormap(next);
      }
      return next;
    });
  }, []);
  
  /**
   * Toggle pause state
   */
  const handleTogglePause = useCallback(() => {
    setIsPausedByUser((prev) => !prev);
  }, []);
  
  /**
   * Reset simulation
   */
  const handleReset = useCallback(() => {
    if (simulationRef.current) {
      simulationRef.current.reset();
    }
  }, []);
  
  // Calculate actual running state
  const actualIsRunning = isRunning && !isPausedByUser;
  
  return (
    <div style={{ width: '100vw', height: '100vh', overflow: 'hidden' }}>
      {/* Main canvas for rendering */}
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{
          display: 'block',
          cursor: 'crosshair',
          background: '#000'
        }}
      />
      
      {/* Controls panel */}
      <Controls
        params={params}
        onParamChange={handleParamChange}
        preset={preset}
        onPresetChange={handlePresetChange}
        colormap={colormap}
        onColormapChange={handleColormapChange}
        fps={fps}
        isRunning={actualIsRunning}
        onTogglePause={handleTogglePause}
        onReset={handleReset}
      />
    </div>
  );
}

export default App;
