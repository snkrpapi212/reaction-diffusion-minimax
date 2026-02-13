# Architecture Documentation

This document explains the technical architecture of the Gray-Scott Reaction-Diffusion Simulator.

## Overview

The application follows a clean, layered architecture:

```
┌─────────────────────────────────────────┐
│              UI Layer (React)            │
│  ┌─────────────┐  ┌──────────────────┐   │
│  │   Controls  │  │     Canvas      │   │
│  │  (JSX/CSS)  │  │   (Rendering)    │   │
│  └─────────────┘  └──────────────────┘   │
├─────────────────────────────────────────┤
│           Application Layer             │
│  ┌──────────────────────────────────┐  │
│  │        App.jsx (Coordinator)      │  │
│  │  - Animation Loop                │  │
│  │  - Event Handling                │  │
│  │  - State Management              │  │
│  └──────────────────────────────────┘  │
├─────────────────────────────────────────┤
│          Simulation Layer              │
│  ┌──────────────────────────────────┐  │
│  │      GrayScott.js (Engine)       │  │
│  │  - Double Buffering               │  │
│  │  - Reaction-Diffusion Math        │  │
│  │  - Boundary Conditions            │  │
│  └──────────────────────────────────┘  │
├─────────────────────────────────────────┤
│           Rendering Layer              │
│  ┌──────────────────────────────────┐  │
│  │          Renderer.js              │  │
│  │  - Colormap LUT                   │  │
│  │  - ImageData Manipulation         │  │
│  │  - Canvas Rendering               │  │
│  └──────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

## Simulation Algorithm

### The Gray-Scott Model

The simulation implements the Gray-Scott reaction-diffusion equations:

```
dU/dt = Du × ∇²U - UV² + f(1 - U)
dV/dt = Dv × ∇²V + UV² - (f + k)V
```

### Key Components

1. **Chemical U (Feed)**
   - Initial concentration: 1.0 everywhere
   - Diffuses at rate `Du = 0.2097`
   - Added at rate `f` to restore to 1.0
   - Consumed by reaction with V

2. **Chemical V (Kill)**
   - Initial concentration: 0.0 everywhere
   - Diffuses at rate `Dv = 0.105`
   - Removed at rate `f + k`
   - Produced by consuming U (autocatalytic)

3. **The Reaction: 2V + U → 3V**
   - Represented by `-UV²` (U consumed) and `+UV²` (V created)
   - Rate proportional to probability of V-V-U collisions

### Discrete Laplacian (5-Point Stencil)

The Laplacian operator `∇²` is discretized as:

```
∇²X[i,j] = X[i-1,j] + X[i+1,j] + X[i,j-1] + X[i,j+1] - 4×X[i,j]
```

This measures how much a cell differs from its neighbors:
- Positive when neighbors are higher (concave down)
- Negative when neighbors are lower (concave up)
- Zero for uniform regions

### Toroidal Boundary Conditions

The grid uses wrapping boundaries:
- Left edge connects to right edge
- Top edge connects to bottom edge
- Creates an infinite, seamless tiling effect

### Time Integration (Euler Method)

For each cell, per time step `dt = 1.0`:

```
U_next = U + dt × (Du × ∇²U - UV² + f(1 - U))
V_next = V + dt × (Dv × ∇²V + UV² - (f + k)V)
```

## Data Structures

### Grid Representation

```javascript
// 1D flattened Float32Array for 2D grid
// Index = y × width + x
const grid = new Float32Array(width × height);
```

**Why Float32Array?**
- **Memory efficiency**: 4 bytes per value vs ~24 bytes for JS objects
- **Cache locality**: Contiguous memory for fast iteration
- **Native operations**: Modern JS engines optimize typed arrays
- **Numerical stability**: Consistent precision throughout

### Double Buffering

Two sets of arrays prevent read/write conflicts:

```javascript
// Current state (read-only during step)
uCurrent, vCurrent

// Next state (write-only during step)
uNext, vNext

// After each step: swap pointers
[uCurrent, uNext] = [uNext, uCurrent];
```

This ensures:
- Consistent simulation results
- No race conditions
- Clear data flow

### Color Lookup Table (LUT)

```javascript
// 256-entry colormap
const colormap = [
  { r: 68, g: 1, b: 84 },   // V = 0.0
  { r: 72, g: 35, b: 116 }, // V = 0.008
  ...
  { r: 253, g: 231, b: 37 } // V = 1.0
];
```

**Benefits:**
- O(1) color lookup
- Pre-computed interpolation
- Easy to swap colormaps
- Reduced GPU/CPU load

## Rendering Pipeline

### Step-by-Step Rendering

```
1. Get V concentration grid from simulation
   └─ Float32Array read (O(1) per cell)

2. For each cell (x, y):
   a. Get V value (0.0 to 1.0)
   b. Map to colormap index: idx = min(255, max(0, floor(V × 255)))
   c. Get RGB from LUT
   d. Write to ImageData buffer: [R, G, B, A]

3. Push ImageData to canvas:
   ctx.putImageData(imageData, 0, 0)
```

### ImageData Format

Canvas `ImageData` uses a `Uint8ClampedArray`:
- 4 bytes per pixel: `[R, G, B, A]`
- 0-255 range for each channel
- Automatically clamped by browser

### Performance Considerations

- **Single pass**: Process all cells in one loop
- **No intermediate objects**: Direct array access
- **Batch canvas updates**: Single `putImageData` call
- **Fixed-size LUT**: No allocation during render

## Performance Optimizations

### Simulation Optimizations

1. **Multiple Steps Per Frame**
   - Run 4-8 simulation steps per render
   - Balances visual speed vs. CPU load
   - Target: 60 FPS with 512×512 grid

2. **Flat Arrays**
   - 1D arrays better for CPU cache
   - Predictable memory layout
   - No pointer chasing

3. **Inline Computations**
   - Avoid function calls in hot loops
   - Manual index calculations
   - Direct array access

### Rendering Optimizations

1. **Pre-computed LUT**
   - Colors computed once at startup
   - O(1) lookup during render
   - 256 entries fits in L1 cache

2. **ImageData API**
   - Direct pixel manipulation
   - No intermediate canvases
   - GPU-accelerated blit

3. **Minimal State Changes**
   - No React renders for animation frame
   - Canvas updated directly via refs
   - UI state separate from animation

### Memory Management

```javascript
// Reuse arrays instead of allocating new ones
this.uNext.fill(initialU);  // Clear in-place
this.vNext.fill(initialV);

// Swap references (no allocation)
[this.uCurrent, this.uNext] = [this.uNext, this.uCurrent];
```

## Component Design

### GrayScott Class

**Responsibilities:**
- Store simulation state (U, V grids, parameters)
- Compute reaction-diffusion equations
- Handle boundary conditions
- Provide injectChemical() for user interaction

**Key Methods:**
```javascript
constructor(width, height)      // Initialize grids
step()                           // Run one simulation step
stepMultiple(count)              // Run multiple steps
injectChemical(x, y, radius)     // Add V at location
reset()                          // Clear to initial state
getVGrid()                        // Return V for rendering
```

### Renderer Class

**Responsibilities:**
- Convert V grid to pixels
- Manage colormap
- Handle canvas resizing

**Key Methods:**
```javascript
constructor(canvas, options)      // Initialize with canvas
render(vGrid)                     // Render V to canvas
setColormap(name)                 // Change colormap
resize(width, height)             // Handle window resize
```

### Controls Component

**Responsibilities:**
- Display current parameters
- Handle user input (sliders, buttons)
- Show FPS and status

**State:**
```javascript
params: { f, k, speed, brushSize }
preset: string
colormap: string
fps: number
isRunning: boolean
```

### App Component

**Responsibilities:**
- Coordinate simulation, rendering, and UI
- Run animation loop
- Handle global events (keyboard, resize)

**Architecture:**
- Uses refs for simulation/renderer (no re-renders)
- React state only for UI controls
- `requestAnimationFrame` for smooth animation

## Code Comments Strategy

All functions have JSDoc comments explaining:
- **Purpose**: What the function does
- **Parameters**: What each parameter means
- **Returns**: What the function returns
- **Why**: The mathematical/algorithmic reasoning

Complex sections have inline comments explaining:
- The physics/math behind calculations
- Performance trade-offs
- Edge case handling
- Design decisions

## Testing Strategy

### Unit Tests (Vitest)

**Simulation Tests (10):**
- Initialization correctness
- Step behavior
- Parameter effects
- Laplacian computation
- Boundary handling
- Preset validation

**Rendering Tests (6):**
- LUT structure
- Color mapping
- Range validation
- Colormap definitions
- Cycling behavior

**Utils Tests (3):**
- Clamping behavior
- Interpolation
- Laplacian matches expected

**Total: 25+ tests**

### Test Coverage

- Core mathematical operations
- Edge cases (boundaries, empty input)
- Parameter ranges
- Visual output correctness

## Dependencies

| Package | Purpose |
|---------|---------|
| react | UI framework |
| react-dom | DOM rendering |
| @vitejs/plugin-react | Vite React plugin |
| vite | Build tool |
| vitest | Testing framework |

## Browser Compatibility

- Chrome/Edge (best performance)
- Firefox (good performance)
- Safari (good performance)
- Mobile browsers (limited controls)

## Future Enhancements

1. **WebGPU/WebGL Renderer** - Much faster for large grids
2. **Multiple Presets** - User-saveable custom presets
3. **Export** - Save animations as GIF/WebM
4. **3D Mode** - Visualize as height map or volumetric
5. **Mobile Support** - Touch controls for painting
