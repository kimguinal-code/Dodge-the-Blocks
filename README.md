# Dodge the Blocks

An original, simple 2D survival arcade game created for **Lab 3 — Game Using WebGL**. Control a small cyan square, stay clear of falling blocks, and survive as long as possible to earn a high score. The game becomes more challenging over time.

## 1. Project Overview

Dodge the Blocks is a single-player browser game. The player moves horizontally across the bottom of the game area while randomly positioned obstacles fall from above. The game ends when an obstacle hits the player. The objective is to survive, increase the score, and beat previous records.

All game-area graphics are drawn using Phaser's WebGL renderer. The interface uses HTML and CSS. The game does not require a server, account, database, or internet connection after downloading this project.

## 2. Game Features

- Keyboard controls (left/right arrows or A/D).
- Touch controls (drag across the game area or hold the left/right buttons).
- Randomized falling blocks with increasing difficulty.
- Live score, level, elapsed time, and personal best.
- Start, pause, resume, game over, and replay screens.
- Five highest scores saved locally in the browser.
- Larger, game-first desktop layout with a compact sidebar and responsive mobile layout.
- Player shatters into 25 small glowing block fragments on collision, then the game-over screen appears.
- Arcade sound effects for start/replay, level-up, collision, and a new personal best, with a persistent sound on/off setting.
- Soft instrumental background music that loops during gameplay, with a separate music on/off setting.

## 3. Technologies Used

| Technology | Purpose |
| --- | --- |
| HTML5 | Defines the interface and game container. |
| CSS3 | Provides the layout, colors, typography, and responsive controls. |
| JavaScript | Handles the game loop, movement, obstacles, collision detection, score, and game states. |
| Phaser.js 3.80.1 | Provides the 2D game framework, input handling, drawing, and the game loop. |
| WebGL | Uses GPU-accelerated graphics rendering for the game canvas. |
| Local Storage | Stores personal top-five scores and both audio preferences in the current browser. |
| HTML Audio | Plays short bundled WAV sound effects and looping MP3 background music. |

The Phaser dependency is bundled in the `vendor/` folder, so no npm installation or CDN connection is needed. Phaser is distributed under the MIT License; its license is included.

## 4. Setup and Execution

### Option A: Open the game directly

1. Download and extract the project ZIP.
2. Open the **Dodge-the-Blocks** folder.
3. Double-click `index.html` to open the game in a modern browser.
4. Check that the header shows **WebGL active**.
5. Click **Play game**.

### Option B: Use VS Code and Live Server (recommended)

1. Open the project folder in Visual Studio Code.
2. Install the **Live Server** extension if it is not installed.
3. Right-click `index.html` and select **Open with Live Server**.
4. Play the game in the browser.

You can also run a local web server with Python from the project directory:

```bash
python -m http.server 8000
```

Then visit http://localhost:8000.

A browser with working WebGL support is required. If WebGL is unavailable, try enabling browser hardware acceleration or switching browsers. Score persistence depends on the browser permitting local storage; using Live Server is recommended for consistent storage behavior.

## 5. How to Play

| Control | Action |
| --- | --- |
| Left arrow / A | Move left |
| Right arrow / D | Move right |
| P / Escape | Pause or resume |
| Enter | Start, resume, or replay |
| Touch drag | Move toward the touched position |
| On-screen arrows | Hold to move left or right |
| Sound on/off | Mute or enable game sound effects |
| Music on/off | Mute or enable background music independently |

1. Press **Play game** to begin.
2. Move the cyan square to avoid the falling blocks.
3. Survive to earn 10 points per second.
4. A new level is reached every 12 seconds, up to level 14. Blocks spawn more frequently and move faster as levels increase.
5. If a block hits the player, the game ends and the score is added to the personal leaderboard.
6. Press **Play again** for another attempt.

## 6. How the Game Works

### Game loop

Phaser calls the scene's `update()` method each frame. The game updates the elapsed time, player movement, obstacle movement, spawning, score, and difficulty. The drawing layer then renders the current game state.

### Player movement

The player moves at a fixed speed based on elapsed frame time. The desktop canvas is 840 × 530 logical pixels, while the compact mobile canvas remains 640 × 530; both scale to the available space. The position is limited to the game area so the player cannot escape through the sides.

### Obstacle generation

Blocks have random widths, heights, positions, colors, and falling speeds within defined ranges. Higher levels increase the base speed and reduce the spawn interval.

### Collision detection

The game uses axis-aligned bounding box checks. It compares the position of the player with each falling block. The player has a slightly smaller collision box than its visual shape to make movement feel fair. When a collision occurs, gameplay and scoring freeze immediately, the score is saved once, and the player breaks into 25 small rotating, fading square fragments. After the brief 0.68-second effect the game-over overlay appears. The collision sound plays at impact and background music stops. The next run resets the fragments and restores the player.

### WebGL implementation

In `game.js`, the Phaser configuration explicitly sets:

```javascript
type: Phaser.WEBGL
```

This selects the WebGL renderer rather than using the Canvas fallback. The background grid, player, and obstacles are rendered using Phaser Graphics objects on the WebGL canvas. HTML elements display the score and menu controls outside the rendered scene. The game displays a message if WebGL is unavailable.

### Sound effects

Four locally bundled WAV clips play on specific game events. The sound toggle in the header controls playback and stores the preference in browser local storage. Sounds are stopped while paused or when switching away from the browser. The first sound is triggered by a user interaction to comply with browser audio playback restrictions. The clips are original generated arcade sound effects.

### Background music

An original, quiet instrumental track is bundled as an MP3 file in the assets/music folder. The music loops during active gameplay at 20% playback volume so the arcade effects remain prominent. It starts after the player clicks Play, pauses when the game pauses, resumes with gameplay, stops at game over, and restarts with a new run. The Music on/off switch is independent of the sound-effects switch, and the choices remain saved locally.

### Score persistence

The five highest scores are stored in the browser through `localStorage`. No personal information is collected, and the scores are not shared between devices or browsers.

## 7. Project Structure

```text
Dodge-the-Blocks/
├── index.html              # Game page and user interface
├── styles.css              # Responsive interface styling
├── game.js                 # Main gameplay and rendering logic
├── README.md               # Project documentation
├── assets/
│   ├── sfx/                # Four bundled WAV sound effects
│   └── music/              # Bundled instrumental background loop
└── vendor/
    ├── phaser.min.js        # Local Phaser 3.80.1 dependency
    └── PHASER-LICENSE.md   # Phaser license
```

## 8. Execution Verification

The project was smoke-tested in headless Chromium with a software WebGL implementation: WebGL initialization, keyboard movement, pause/resume, collision and game over, restart, high-score persistence, mobile layout, and on-screen movement all worked. In the sound update, Chromium also confirmed playback of all four WAV clips, mute/unmute, saved sound preference, and existing personal scores. The music update was also tested in Chromium for looping playback, 20% volume, pause/resume, game-over stopping, independent audio toggles, saved settings, and responsive layout. The visual update was tested in Chromium for the larger desktop arena, smaller sidebar, mobile layout, 25 animated fragments, frozen score on collision, one-time score persistence, game-over transition, restart and music playback. The following checklist can be used for final testing on your own device (including a longer survival run).

| Test | Expected result |
| --- | --- |
| Open game in browser | Start screen and WebGL active status appear |
| Click Play game | Blocks begin falling and score increases |
| Hold left/right keyboard controls | Player moves within the game boundaries |
| Tap or hold mobile controls | Player moves in the correct direction |
| Survive for 12 seconds | Level advances and new obstacles become more difficult |
| Pause and resume | Game stops updating and continues correctly when resumed |
| Collide with an obstacle | Player shatters into small square fragments, gameplay freezes, then Game over displays the final score |
| View on desktop | Wider game arena occupies most of the window, with compact instructions and scores on the right |
| Restart | Score, level, player position, and obstacles reset |
| Refresh the page | Saved high scores remain when local storage is enabled |
| Start, level up, or collide | The corresponding short sound effect plays |
| Set a new high score | A record sound plays after the collision |
| Toggle Sound off | Sound effects stop and remain muted after a refresh |
| Start and pause a run | Background music plays only during gameplay and pauses/resumes correctly |
| Toggle Music off | Music stops while sound effects still play; setting survives refresh |

For your submitted repository, capture your own screenshots of the start screen, active gameplay, and game over screen. Add them to a screenshots folder if desired.

## 9. GitHub Submission

1. Create a new **public** repository on GitHub (recommended name: `dodge-the-blocks`).
2. Upload the contents of this folder, including `vendor/` and `README.md`, to the repository root.
3. Confirm that your README appears on the repository homepage.
4. Optional: In repository Settings → Pages, select Deploy from a branch, then the `main` branch and `/ (root)`. Save to publish a playable demo.
5. Copy your public repository URL and submit it on MOLE.

## 10. Credits

- Developed for Lab 3: Game Using WebGL.
- Game graphics and layout: original geometric game design.
- Sound effects: original generated arcade sound effects.
- Background music: original generated instrumental arcade track.
- [Phaser.js](https://phaser.io/) — MIT-licensed game framework; see `vendor/PHASER-LICENSE.md`.

## Live Demo

[Play Dodge the Blocks](https://kimguinal-code.github.io/Dodge-the-Blocks/)