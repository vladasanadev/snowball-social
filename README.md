# Snowball Social

A two-player browser snowball game, designed to run beside a Zoom or Google Meet call. Built with vanilla JavaScript, a procedural Canvas papercraft scene, MediaPipe hand landmarks, PeerJS/WebRTC and Web Audio. No build step, login or microphone required.

## Play

1. Keep your video call open for voice.
2. Enter a nickname and start a snowball fight.
3. Copy the generated room link into the call chat. Your friend opens it and joins. Keep the host game tab open.
4. Enable hand tracking if desired. Hold an open palm for about 0.7 seconds. Aim the snowball at your friend, then flick or close your fingers. Moving sideways dodges.
5. Without a camera, hold the mouse or a finger to charge and release to throw. A/D or the buttons dodge. Space charges/releases at the current aim.
6. First to 7 hits wins, or highest score after 60 seconds. Both players opt into a rematch.

Practice with Pip works without another player. Mouse/touch mode remains available if camera permission, model loading or camera sharing with your call is unavailable.

## Why this execution

The game runs alongside the call. It does not try to inject effects into Zoom or Meet: doing that would require platform-specific integrations or a virtual camera and would make the first play much harder. A room link keeps the experience browser-only.

The host is authoritative for round timing, cooldowns, flight resolution and scoring. Each throw has 650 ms of flight time, so movement before impact can dodge it. WebRTC data channels exchange room state and actions; no central gameplay database is needed. PeerJS Cloud handles signaling. This is appropriate for a small, casual two-player game.

Camera frames are processed on the device. No camera frame is sent to the game server. The separate **Share my video with friend** button opts into a peer video stream. Microphone access is never requested, avoiding echo with the call. Sharing can be stopped independently of local tracking.

## Run and test

```sh
npm run dev
# http://localhost:4173
npm test
```

`npm run dev` uses Python 3. Tests use Node's built-in test runner. Deploy `dist/` on any HTTPS static host. The `.openai/hosting.json` manifest belongs to this specific Sites deployment; use your own project identity for another Site.

## Files

- `dist/core.js`: deterministic scoring, collision, round and gesture state logic.
- `dist/main.js`: screens, controls, practice bot, host/guest orchestration.
- `dist/network.js`: PeerJS rooms and explicit video sharing.
- `dist/tracking.js`: lazy-loaded MediaPipe camera inference.
- `dist/arena.js`: original procedural paper park and game animation.
- `dist/audio.js`: paper foley, synthesized crunch/whoosh/splat and score chimes.
- `test/core.test.js`: scoring, dodging, countdown, timeout, cooldown and gesture tests.

## Verification and practical limits

- Two local browser clients connected using a real PeerJS/WebRTC room. Throws scored in both directions; scores agreed, opponent movement synchronized, and a guest disconnect returned the host to a reusable room. The hosted invite flow was checked. A final-score timing bug was found and fixed; the full seven-hit result and two-player rematch were retested locally.
- Unit tests cover hits, misses through movement, cooldowns, first-to-seven, time expiration, late impacts, palm recognition, charge/throw/lost-hand transitions and safe names.
- Physical webcam gestures and video across two separate devices have not been manually verified. A good first hardware test is two laptops in current Chrome, then different networks.
- Desktop Chrome/Edge are the primary target. A 390px phone layout was visually checked using an embedded viewport. Physical mobile-camera behavior is not yet verified.
- PeerJS Cloud is a shared signaling service, and the default STUN configuration cannot traverse every restrictive network. For a production launch, use a monitored signaling service plus authenticated, short-lived TURN credentials. Never place a long-lived TURN secret in browser JavaScript.
- The host must keep the game open. Browser sleep or a heavily throttled background tab can delay state updates. The host clock determines the result.
- Anyone with a room link can claim its second slot. This is a casual game, not a competitive anti-cheat system.
- Initial hand tracking downloads the pinned MediaPipe 0.10.18 runtime/WASM and Google hand-landmarker model. Google Fonts is used with local font fallbacks.

## Sources and acknowledgments

- Interaction reference: [Frosty](https://frosty-snow.vercel.app/). This implementation is original; no reference code or art is shipped.
- [xikhar/papercraft](https://github.com/xikhar/papercraft): the requested skill, paper texture and foley plumbing, MIT. Original park art is drawn in code. License in `PAPERCRAFT-LICENSE` and `dist/lib/LICENSE`.
- [PeerJS](https://peerjs.com/client/faq): peer connections, signaling and TURN limitations. Vendored version 1.5.5; license in `dist/vendor/PEERJS-LICENSE`.
- [Google MediaPipe](https://github.com/google-ai-edge/mediapipe/tree/master/mediapipe/tasks/web/vision): on-device hand landmarks, Apache 2.0.

No paid services or credentials were added.
