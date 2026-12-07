# SNOWBALL — A winter duel

A two-player browser snowball game for a Zoom or Google Meet break. Share a room link, play a fast duel, and keep voice in your call.

## Play

1. Enter your callsign and choose **Start a duel**. Send the room link in your call chat. Both players keep their game tabs open.
2. Aim, hold and release the mouse (or touch). Space throws; A/D or arrow keys dodge.
3. Optionally enable the camera. An open palm packs a snowball in 280 ms; flick or close your fingers to throw. Moving your palm aims and dodges.
4. Press **Q** or **Whiteout** to arm the gigantic snowball, then throw. A wide blast awards two points and recharges in 10 seconds.
5. First to 7 points wins, or highest score after 60 seconds. Both players accept a rematch.

**Warm up with Pip** is a fast moving practice opponent. Camera controls are optional. To see one another, both players enable their cameras and select **Share Video**. Your own preview and your friend's video sit in separate, level panels. No microphone access is requested.

## Implementation

- Original 3D paper winter arena: Three.js, the requested papercraft skill's unchanged rendering harness, procedural snow trees, folded gifts, cabins, lamps and layered snow characters.
- Scene-integrated menus and results, compact scoreboard, upright video tiles that collapse when cameras are off, and a responsive phone layout.
- Original 100 BPM procedural winter groove, separate persistent music/effects controls, layered snow crunch, directional throws, distinct hit/taken-hit cues, countdown, recharge, victory/defeat themes, and a bass-heavy Whiteout. Music ducks around Whiteout and pauses when the tab is hidden. All audio is synthesized locally after interaction.
- Normal snowballs fly in 300 ms (previously 650 ms). Throw cooldown is 330 ms (previously 850 ms). Whiteout flies in 480 ms with a larger hit area, shards, shockwave, short camera shake and low impact audio. Reduced-motion preferences reduce the motion and flash.
- Hand landmarks are processed on each available video frame using a 60 fps camera preference, with GPU inference and a CPU fallback. Actual throughput depends on the camera, browser and device.
- Own movement is immediate, guest movement sends up to every 20 ms, and host state sends every 33 ms. Guest throw visuals are predicted immediately and deduplicated on acknowledgment. The host validates cooldowns, the Whiteout recharge, hits, scores and round timing.
- PeerJS/WebRTC data and opt-in video. Camera inference runs on the device. Video goes to the connected player only after **Share Video**. Audio stays in Zoom/Meet.
- The game is a standalone browser companion to a call; it does not inject effects into Zoom or Meet.

## Run

    npm run dev
    # http://localhost:4173
    npm test

Python 3 serves dist/; Node runs the tests. No build step. Deploy dist/ to an HTTPS static host. The .openai/hosting.json identity belongs to this specific Sites project.

## Code

- dist/core.js: scoring, collision, cooldowns, Whiteout and palm gesture gate.
- dist/main.js: UI, input, bot and authoritative multiplayer orchestration.
- dist/world3d.js: original procedural 3D world and characters.
- dist/arena.js: fast aiming, snowballs, particles and impact effects.
- dist/tracking.js: lazy MediaPipe loading and camera inference.
- dist/network.js: rooms and independent video streams.
- dist/audio.js: original Web Audio soundtrack, snow foley and spatial game cues.
- test/core.test.js: 15 behavior tests.

## Verification and practical limits

- The refined UI was checked at desktop and 390px phone widths, including lobby, controls drawer, gameplay and results. Two live WebRTC clients agreed on 3–1 / 1–3 after normal and Whiteout hits.
- All 18 sound cues and a complete music phrase were rendered through OfflineAudioContext: finite, nonzero output with peaks below clipping. Muting both buses produced exact silence; saved settings survived reload. This verifies signal output, not a hardware listening assessment.

- Fifteen tests pass, covering countdown, hit/dodge resolution, one-time scoring, cooldown, end-of-round behavior, late impacts, hand recognition, lost tracking, fast gestures, Whiteout radius, two-point hits and recharge.
- Two browser clients were connected through a real WebRTC room. Normal and Whiteout throws scored correctly, both final scores agreed (7–2 / 2–7), and both players successfully rematched.
- Both video directions were tested simultaneously with generated canvas streams. Stopping one stream preserved the other; re-sharing restored it. No personal webcam footage was used for this test.
- Desktop and 390px mobile layouts were visually inspected. Oversized snowball, shockwave and rendering were checked locally.
- Physical hand tracking and cross-device webcam behavior have not been manually verified. Test on two laptops in current Chrome/Edge before a wider release.
- PeerJS Cloud is shared signaling. Default STUN cannot connect every restrictive network. A larger production launch should use monitored signaling and authenticated, short-lived TURN credentials. Do not ship long-lived TURN secrets in JavaScript.
- The host must keep the game tab active. Sleep, background throttling or network interruption can delay updates. Anyone with a room link can claim the second slot; this remains a casual game, without competitive anti-cheat.
- MediaPipe 0.10.18, its WASM runtime and Google's hand-landmarker model load on first camera use. Google Fonts has system fallbacks. Three.js and PeerJS are vendored.

## Credits

- Interaction reference: [Frosty](https://frosty-snow.vercel.app/).
- Visual direction: [Dear Santa Gift World](https://dear-santa-gift-world.vercel.app/).
- [xikhar/papercraft](https://github.com/xikhar/papercraft), MIT: requested skill, unchanged 3D harness, paper-material plumbing. All arena artwork is original code; no reference website art or code is copied. Licenses in PAPERCRAFT-LICENSE and dist/lib/LICENSE.
- [Three.js](https://threejs.org/), MIT, version 0.187.0. License in dist/vendor/THREE-LICENSE.
- [PeerJS](https://peerjs.com/), MIT, version 1.5.5. License in dist/vendor/PEERJS-LICENSE.
- [Google MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js), Apache 2.0.

No paid services or credentials were added.
