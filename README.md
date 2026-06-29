# WorldCanvas

A 2D top-down creative world building game built with TypeScript, Vite, and Phaser 3.

Create open worlds by placing themed assets, then explore your creation in exploration mode.

## Quick Start

```bash
npm install
npm run generate-assets
npm run dev
```

Then open http://localhost:3000 in your browser.

## Controls

### Creator Mode
| Key | Action |
|-----|--------|
| WASD | Move camera |
| Mouse wheel | Zoom in/out |
| Middle mouse / drag | Pan camera |
| Left click | Place selected asset / select placed asset |
| Right click | Cancel selection |
| R | Rotate selection or preview |
| Q | Scale down |
| E | Scale up |
| G | Toggle grid |
| B | Toggle delete mode |
| Delete | Delete selected asset |
| Ctrl+S | Save to localStorage |
| Ctrl+O | Load from localStorage |
| Tab | Switch to Explore mode |
| Esc | Cancel selection |

### Explore Mode
| Key | Action |
|-----|--------|
| WASD / Arrow keys | Move character |
| Mouse wheel | Zoom in/out |
| Tab | Return to Editor |

## Project Structure

```
public/
  assets/
    asset_catalog.json      # Asset metadata catalog
    asset_manifest.json     # Asset manifest summary
    world/
      terrain/              # Ground tiles
      nature/               # Trees, rocks, plants
      medieval/             # Medieval buildings and walls
      modern/               # Modern houses and city items
      ancient/              # Ruins and ancient structures
      fantasy/              # Fantasy buildings and decor
      scifi/                # Sci-fi bases and tech
      decoration/           # Small decorative props
    ui/
      icons/                # UI icons
      panels/               # Panel backgrounds
      thumbnails/           # Asset thumbnails for the editor
    characters/
      explorer/             # Player character sprites

src/
  main.ts                   # Entry point
  game/
    Game.ts                 # Phaser game configuration
    scenes/
      BootScene.ts          # Asset loading screen
      EditorScene.ts        # Main world editor
      ExploreScene.ts       # Exploration mode
    managers/
      AssetManager.ts       # Asset catalog loading
      MapManager.ts         # World map and placed assets
      SaveLoadManager.ts    # Save/load/export/import
      CameraManager.ts      # Camera controls
      InputManager.ts       # Keyboard/mouse input
    systems/
      PlacementSystem.ts    # Asset placement preview
      SelectionSystem.ts    # Asset selection
      CollisionSystem.ts    # Basic collision for exploration
      GridSystem.ts         # Visual grid overlay
    ui/
      EditorUI.ts           # Status bar updates
      AssetPalette.ts       # Asset selection panel
      Toolbar.ts            # Top toolbar buttons
    types/
      AssetDefinition.ts    # Asset metadata types
      PlacedAsset.ts        # Placed asset data types
      WorldSaveData.ts      # World save format

styles/
  main.css                  # UI styles

scripts/
  generate-assets.js        # Asset generation script
```

## Asset Catalog

Assets are defined in `public/assets/asset_catalog.json`. Each entry includes:

- `id`: unique identifier matching the PNG filename
- `displayName`: human-readable name
- `category`: category for the editor panel
- `file`: path to the PNG asset
- `thumbnail`: path to the thumbnail image
- `size`: asset dimensions in pixels
- `placement`: snap-to-grid, rotation, and scale settings
- `collision`: whether the asset blocks movement in explore mode
- `rendering`: layer and z-index for draw order

### Adding new assets

1. Add your PNG to the appropriate `public/assets/world/<category>/` folder
2. Create a 64x64 thumbnail in `public/assets/ui/thumbnails/`
3. Add an entry to `public/assets/asset_catalog.json`
4. The editor will pick it up on next reload

## Save/Load

- **Save**: Quick save to browser localStorage (Ctrl+S)
- **Load**: Quick load from browser localStorage (Ctrl+O)
- **Export**: Download world as a `.worldcanvas.json` file
- **Import**: Load a world from a saved `.worldcanvas.json` file

World data includes all placed assets with their positions, rotations, and scales.

## Asset Generation

Assets can be regenerated with:

```bash
npm run generate-assets
```

This creates PNG files in `public/assets/` using programmatic vector-style drawing with the `canvas` npm package.

## Tech Stack

- **TypeScript** for type safety
- **Vite** for fast development and bundling
- **Phaser 3** for rendering and game loop
- **HTML5 Canvas / WebGL** renderer
- **CSS** for UI overlay
- **localStorage** for persistence

## License

MIT
