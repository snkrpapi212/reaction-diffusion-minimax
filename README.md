# Gray-Scott Reaction-Diffusion Simulator

A visually stunning browser-based simulation of the Gray-Scott reaction-diffusion system, implemented in React with HTML5 Canvas.

![Gray-Scott Simulation Screenshot](https://via.placeholder.com/800x600/1a1a2e/a855f7?text=Gray-Scott+Simulation)

## What It Is

The Gray-Scott simulator visualizes a mathematical model of how two chemicals interact, diffuse, and react on a 2D surface. This produces mesmerizing, self-organizing patterns that resemble:

- Coral reefs
- Animal spots and stripes
- Labyrinth mazes
- Biological cells undergoing mitosis

These patterns emerge spontaneously from simple rules—no explicit drawing occurs. The simulation reveals how complex structures can arise from simple chemical interactions.

## The Science Behind It

The Gray-Scott model simulates two chemicals (U and V) that:
1. **Diffuse** at different rates across the grid
2. **React** according to: `2V + U → 3V` (V consumes U to create more V)
3. Are added (feed rate `f`) and removed (kill rate `k`)

**The Equations:**

```
dU/dt = Du × ∇²U - UV² + f(1 - U)
dV/dt = Dv × ∇²V + UV² - (f + k)V
```

Where:
- `U` = "food" chemical (high initial concentration)
- `V` = "predator" chemical (injected by user)
- `Du`, `Dv` = diffusion rates
- `f` = feed rate (adds U)
- `k` = kill rate (removes V)
- `∇²` = Laplacian operator (spreads concentrations)

Different `(f, k)` combinations produce different patterns—spots, stripes, coral, mazes, and more!

## Tech Stack

- **React 18** - UI framework
- **Vite** - Build tool and dev server
- **HTML5 Canvas 2D** - High-performance rendering
- **Vitest** - Unit testing
- **Float32Array** - Optimized numerical arrays

## How to Run

### Prerequisites
- Node.js v18+
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/snkrpapi212/reaction-diffusion-minimax.git
cd reaction-diffusion-minimax

# Install dependencies
npm install
```

### Development Mode

```bash
npm run dev
```

Starts the Vite dev server at `http://localhost:3000`. Changes reload automatically.

### Production Build

```bash
npm run build
```

Builds optimized assets to the `dist/` folder.

### Preview Production Build

```bash
npm run preview
```

### Run Tests

```bash
npm test
```

Runs all unit tests (25+ tests covering simulation, rendering, and utilities).

## Controls & Features

### Mouse Interaction
- **Click & Drag** - Paint chemical V onto the canvas
- Creates circular blobs that seed pattern formation

### Keyboard Shortcuts
| Key | Action |
|-----|--------|
| `Space` | Pause/Resume simulation |
| `R` | Reset simulation |
| `1-6` | Select preset pattern |
| `C` | Cycle colormap |

### Sliders
- **Feed Rate (f)** - Controls how fast chemical U is added (0.01–0.1)
- **Kill Rate (k)** - Controls how fast chemical V is removed (0.04–0.07)
- **Speed** - Simulation steps per frame (1–16)
- **Brush Size** - Size of chemical injection brush (5–30px)

### Presets
Click preset buttons to instantly set parameters for different pattern types:
- 🪸 **Coral** - Interconnected coral-like structures
- 🔴 **Spots** - Isolated circular spots
- 📊 **Stripes** - Parallel bands and lines
- 🧬 **Mitosis** - Dividing cell patterns
- 🌀 **Labyrinth** - Maze-like winding paths
- 🐛 **Worms** - Short worm-like segments

### Colormaps
Four color schemes for visualization:
- **Viridis** - Purple → Blue → Green → Yellow (default)
- **Plasma** - Purple → Red → Orange → Yellow
- **Inferno** - Black → Purple → Red → Yellow → White
- **Grayscale** - Black → White

## Screenshots Description

1. **Main Interface** - Full-screen canvas with dark theme controls panel showing current parameters, FPS counter, and preset selection
2. **Coral Preset** - Interconnected purple and teal coral structures with bright yellow highlights
3. **Spots Preset** - Isolated circular spots of various sizes scattered across the grid
4. **Mitosis Sequence** - A cell dividing (large circle → figure-8 → two separate circles)
5. **Labyrinth Pattern** - Winding maze-like paths with even-width corridors

## Performance

- **Grid Size**: 512×512 cells (256K cells total)
- **Double Buffering**: Two Float32Array pairs for U and V chemicals
- **Optimization**: 4–8 simulation steps per animation frame
- **Target**: Stable 60 FPS on modern browsers
- **Rendering**: Direct pixel manipulation via ImageData API

## Project Structure

```
reaction-diffusion-minimax/
├── src/
│   ├── simulation/
│   │   ├── GrayScott.js     # Core simulation logic
│   │   └── presets.js       # Pattern presets
│   ├── rendering/
│   │   ├── Renderer.js      # Canvas rendering
│   │   └── colormaps.js     # Color lookup tables
│   ├── ui/
│   │   ├── App.jsx          # Main application
│   │   ├── Controls.jsx    # Control panel
│   │   └── main.jsx         # Entry point
│   ├── utils/
│   │   └── math.js          # Math utilities
│   └── tests/
│       ├── simulation.test.js
│       ├── rendering.test.js
│       └── utils.test.js
├── index.html
├── package.json
├── vite.config.js
├── vitest.config.js
└── README.md
```

## License

MIT License - Feel free to use, modify, and share!
