# MEGA ENGINE 88

A mobile-friendly browser-based 3D city exploration prototype by Adam Farchi.

## Run it
This project uses Three.js as an ES module from jsDelivr, so run it from a local web server (not by opening `index.html` as a `file://` URL).

### Quick local run
- Open the folder in VS Code.
- Use the Live Server extension, or run `python -m http.server 8000` in the project folder.
- Visit `http://localhost:8000`.

### GitHub Pages
1. Create a new GitHub repository.
2. Upload `index.html`, `styles.css`, and the `src` folder.
3. In repository Settings → Pages, deploy from the `main` branch and `/ (root)`.
4. Open the published Pages URL.

## Controls
- Desktop: WASD / arrow keys to move, Space to jump, E to enter or leave a nearby car, Escape to pause.
- Mobile: left joystick to move; ENTER VEHICLE and JUMP buttons on the right.

## Included systems
- Procedural block-based city layout with buildings, windows, roads, trees and lamps
- Third-person character controller and jump
- Drivable vehicles with basic acceleration, steering and collision checks
- Wandering pedestrian NPCs
- Day/night lighting and a simple rain/clear weather cycle
- Mobile touch controls and responsive start/pause screens

## Notes
This is a playable foundation, not a 50,000-line AAA game. The city and gameplay can be expanded in later builds. Internet access is required to load Three.js from the CDN.
