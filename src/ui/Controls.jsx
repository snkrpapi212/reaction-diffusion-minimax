/**
 * @fileoverview Controls Component for Gray-Scott Simulator
 * 
 * Provides the user interface for:
 * - Adjusting simulation parameters (feed rate, kill rate, speed)
 * - Selecting presets
 * - Cycling colormaps
 * - Displaying status information
 * 
 * The controls panel is designed to be:
 * - Non-intrusive (can be minimized)
 * - Dark-themed (matches the simulation aesthetic)
 * - Responsive (adapts to screen size)
 */

import React, { useState, useCallback } from 'react';

/**
 * Control panel styles - dark theme matching the simulation
 */
const styles = {
  container: {
    position: 'fixed',
    top: 20,
    left: 20,
    background: 'rgba(30, 30, 50, 0.95)',
    padding: '20px',
    borderRadius: '12px',
    color: '#fff',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    fontSize: '14px',
    minWidth: '280px',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
    backdropFilter: 'blur(10px)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    zIndex: 1000
  },
  header: {
    marginBottom: '16px',
    paddingBottom: '12px',
    borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
  },
  title: {
    fontSize: '18px',
    fontWeight: '600',
    marginBottom: '4px',
    background: 'linear-gradient(90deg, #a855f7, #3b82f6)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent'
  },
  subtitle: {
    fontSize: '12px',
    color: '#888'
  },
  section: {
    marginBottom: '20px'
  },
  sectionTitle: {
    fontSize: '11px',
    textTransform: 'uppercase',
    letterSpacing: '1px',
    color: '#666',
    marginBottom: '10px'
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '10px'
  },
  label: {
    color: '#ccc',
    fontSize: '13px'
  },
  value: {
    color: '#fff',
    fontWeight: '500',
    minWidth: '50px',
    textAlign: 'right',
    fontFamily: 'monospace'
  },
  slider: {
    width: '100%',
    height: '6px',
    borderRadius: '3px',
    background: 'rgba(255, 255, 255, 0.1)',
    appearance: 'none',
    cursor: 'pointer',
    marginTop: '4px'
  },
  presetGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '8px'
  },
  presetButton: {
    padding: '8px 12px',
    background: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: '6px',
    color: '#ccc',
    fontSize: '12px',
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  activePreset: {
    background: 'rgba(168, 85, 247, 0.2)',
    borderColor: '#a855f7',
    color: '#fff'
  },
  colormapButton: {
    width: '100%',
    padding: '10px',
    background: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: '6px',
    color: '#ccc',
    fontSize: '13px',
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  stats: {
    fontSize: '12px',
    color: '#666',
    padding: '10px',
    background: 'rgba(0, 0, 0, 0.3)',
    borderRadius: '6px',
    fontFamily: 'monospace'
  },
  help: {
    fontSize: '11px',
    color: '#555',
    lineHeight: '1.6'
  },
  helpKey: {
    display: 'inline-block',
    padding: '2px 6px',
    background: 'rgba(255, 255, 255, 0.1)',
    borderRadius: '4px',
    marginRight: '6px',
    fontFamily: 'monospace'
  }
};

/**
 * Slider component for numeric controls
 * 
 * @param {Object} props
 * @param {string} props.label - Display label
 * @param {number} props.value - Current value
 * @param {number} props.min - Minimum value
 * @param {number} props.max - Maximum value
 * @param {number} props.step - Step size
 * @param {Function} props.onChange - Change handler
 * @param {string} props.format - Value formatter function
 */
function Slider({ label, value, min, max, step, onChange, format = (v) => v.toFixed(3) }) {
  return (
    <div style={styles.row}>
      <label style={styles.label}>{label}</label>
      <span style={styles.value}>{format(value)}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{
          ...styles.slider,
          width: '140px',
          marginLeft: '12px'
        }}
      />
    </div>
  );
}

/**
 * Controls Component
 * 
 * @param {Object} props
 * @param {Object} props.params - Simulation parameters (f, k, etc.)
 * @param {Function} props.onParamChange - Parameter change handler
 * @param {string} props.preset - Current preset name
 * @param {Function} props.onPresetChange - Preset change handler
 * @param {string} props.colormap - Current colormap name
 * @param {Function} props.onColormapChange - Colormap change handler
 * @param {number} props.fps - Current FPS
 * @param {boolean} props.isRunning - Simulation running state
 * @param {Function} props.onTogglePause - Pause toggle handler
 * @param {Function} props.onReset - Reset handler
 */
export function Controls({
  params,
  onParamChange,
  preset,
  onPresetChange,
  colormap,
  onColormapChange,
  fps,
  isRunning,
  onTogglePause,
  onReset
}) {
  const presetNames = ['coral', 'spots', 'stripes', 'mitosis', 'labyrinth', 'worms'];
  
  /**
   * Handle feed rate change
   */
  const handleFChange = useCallback((f) => {
    onParamChange({ ...params, f });
  }, [params, onParamChange]);
  
  /**
   * Handle kill rate change
   */
  const handleKChange = useCallback((k) => {
    onParamChange({ ...params, k });
  }, [params, onParamChange]);
  
  /**
   * Handle speed change (steps per frame)
   */
  const handleSpeedChange = useCallback((speed) => {
    onParamChange({ ...params, speed });
  }, [params, onParamChange]);
  
  /**
   * Handle brush size change
   */
  const handleBrushSizeChange = useCallback((brushSize) => {
    onParamChange({ ...params, brushSize });
  }, [params, onParamChange]);
  
  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.title}>Gray-Scott Simulator</div>
        <div style={styles.subtitle}>Reaction-Diffusion System</div>
      </div>
      
      {/* Parameters Section */}
      <div style={styles.section}>
        <div style={styles.sectionTitle}>Parameters</div>
        
        <Slider
          label="Feed Rate (f)"
          value={params.f}
          min={0.01}
          max={0.1}
          step={0.001}
          onChange={handleFChange}
        />
        
        <Slider
          label="Kill Rate (k)"
          value={params.k}
          min={0.04}
          max={0.07}
          step={0.001}
          onChange={handleKChange}
        />
        
        <Slider
          label="Speed"
          value={params.speed}
          min={1}
          max={16}
          step={1}
          onChange={handleSpeedChange}
          format={(v) => `${v} steps/frame`}
        />
        
        <Slider
          label="Brush Size"
          value={params.brushSize}
          min={5}
          max={30}
          step={1}
          onChange={handleBrushSizeChange}
          format={(v) => `${v}px`}
        />
      </div>
      
      {/* Presets Section */}
      <div style={styles.section}>
        <div style={styles.sectionTitle}>Presets</div>
        <div style={styles.presetGrid}>
          {presetNames.map((name) => (
            <button
              key={name}
              style={{
                ...styles.presetButton,
                ...(preset === name ? styles.activePreset : {})
              }}
              onClick={() => onPresetChange(name)}
              title={name}
            >
              {name.charAt(0).toUpperCase() + name.slice(1)}
            </button>
          ))}
        </div>
      </div>
      
      {/* Appearance Section */}
      <div style={styles.section}>
        <div style={styles.sectionTitle}>Appearance</div>
        <button
          style={styles.colormapButton}
          onClick={onColormapChange}
        >
          Colormap: {colormap.charAt(0).toUpperCase() + colormap.slice(1)}
        </button>
      </div>
      
      {/* Controls Section */}
      <div style={styles.section}>
        <div style={styles.sectionTitle}>Controls</div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            style={{
              ...styles.colormapButton,
              flex: 1,
              background: isRunning ? 'rgba(239, 68, 68, 0.2)' : 'rgba(34, 197, 94, 0.2)',
              borderColor: isRunning ? '#ef4444' : '#22c55e',
              color: isRunning ? '#fca5a5' : '#86efac'
            }}
            onClick={onTogglePause}
          >
            {isRunning ? '⏸ Pause' : '▶ Resume'}
          </button>
          <button
            style={{
              ...styles.colormapButton,
              flex: 1,
              background: 'rgba(59, 130, 246, 0.2)',
              borderColor: '#3b82f6',
              color: '#93c5fd'
            }}
            onClick={onReset}
          >
            ↺ Reset
          </button>
        </div>
      </div>
      
      {/* Stats Section */}
      <div style={styles.section}>
        <div style={styles.sectionTitle}>Statistics</div>
        <div style={styles.stats}>
          <div>FPS: {fps.toFixed(1)}</div>
          <div>Preset: {preset}</div>
          <div style={{ color: '#888', marginTop: '4px' }}>
            f: {params.f.toFixed(4)} | k: {params.k.toFixed(4)}
          </div>
        </div>
      </div>
      
      {/* Help Section */}
      <div style={styles.section}>
        <div style={styles.sectionTitle}>Keyboard Shortcuts</div>
        <div style={styles.help}>
          <div><span style={styles.helpKey}>Space</span> Pause/Resume</div>
          <div><span style={styles.helpKey}>R</span> Reset simulation</div>
          <div><span style={styles.helpKey}>1-6</span> Select preset</div>
          <div><span style={styles.helpKey}>C</span> Cycle colormap</div>
        </div>
      </div>
    </div>
  );
}

export default Controls;
