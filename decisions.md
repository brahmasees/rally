# Decisions

Each entry records one design decision. The text uses ASD-STE100 Simplified Technical English.

## D1: Use TypeScript, Vite and Tauri

Decision: Write the game in TypeScript. Use Vite to build it. Use Tauri to make the macOS app.
Reason: The game is one canvas and some buttons. A web page is the fastest way to make this. Tauri uses the macOS WebKit view, so the app is 5–10 MB. Tauri makes a `.dmg` with one command.
Alternatives: Electron adds a 100 MB browser and gives no advantage here. Pygame needs PyInstaller, and PyInstaller packaging on macOS often fails. Swift: the user does not want Swift.

## D2: Keep the code in a private GitHub repo named `rally`

Decision: Keep the project in a private repo with the name `rally`.
Reason: The name "Rally" is original. It does not use the trademarked name of the original arcade game.
Alternatives: A public repo. The user can make the repo public later.

## D3: Commit directly to `main`, one commit for each feature

Decision: Make one commit for each substep and push it to `main`. Do not use branches.
Reason: One developer works on the project. Small commits are easy to revert and easy to read with `git blame`.
Alternatives: A branch and a pull request for each step. This adds a review stage that the user does not need.

## D4: Train the RL opponent in Python and run it in TypeScript

Decision: Train the network with PPO from stable-baselines3 on a Python copy of the physics. A parity test makes sure that the Python physics and the TypeScript physics give the same result. Export the weights to JSON. Run the network in TypeScript.
Reason: stable-baselines3 is a tested PPO library. A PPO algorithm written from scratch is a risk. The app does not need an ML runtime, because the forward pass is approximately 20 lines.
Alternatives: Training in TypeScript only. This gives one physics engine, but there is no mature PPO library for it.

## D5: Make the menus with HTML and CSS, and draw the game on a canvas

Decision: Make the buttons and overlays with HTML elements over the canvas. Draw only the game on the canvas.
Reason: CSS transitions give the hover fade without animation code. CSS flexbox keeps the buttons symmetric. HTML buttons work with Tab and Enter.
Alternatives: Draw the buttons on the canvas. This needs hit tests and animation code.

## D6: Run tests and the build in CI on each push

Decision: A GitHub Actions workflow runs `npm test` and `npm run build` on Ubuntu for each push.
Reason: Commits go directly to `main` without review. CI is the only automatic check. The workflow is one small file.
Alternatives: Build the `.dmg` in CI. macOS runners use 10 times more minutes in a private repo. We build the `.dmg` locally.

## D7: Advance the physics in fixed steps of 1/120 s

Decision: `step()` always advances the game by 1/120 s. The render loop calls `step()` zero or more times for each frame.
Reason: Fixed steps give the same result on 60 Hz and 120 Hz screens. Tests and the RL training get repeatable results. At the maximum ball speed, the ball moves less than its radius in one step, so it cannot pass through a paddle.
Alternatives: Use the frame time as the step. The result changes with the frame rate, and a slow frame can let the ball pass through a paddle.

## D8: `step()` changes the state object in place

Decision: `step()` changes the state that it gets. It does not return a new state.
Reason: This is the simplest code. It makes no new objects in each step, so RL training is faster.
Alternatives: Return a new state for each step. This makes more objects and gives no advantage here.

## D9: Use the classic hit-position rule for the bounce angle

Decision: The point where the ball hits the paddle sets the exit angle. The angle is 0° at the center and 60° at the edges. The ball speed increases by 5% for each hit, to a maximum of 900 units/s. The ball also gets 30% of the paddle velocity.
Reason: This is the rule of the traditional game. The player can aim the ball. The paddle velocity lets a moving paddle increase or decrease the ball speed, as the user specified.
Alternatives: Mirror reflection. The player cannot aim the ball with this rule.

## D10: Write the collision code, do not use a physics engine

Decision: The code does a box-to-box test. It does not use a physics library.
Reason: The bounce rule (D9) is not a physical reflection. A physics engine would make the bounce rule more difficult to apply. The test is 3 lines.
Alternatives: A physics engine, for example Matter.js.

## D11: Serve toward the player who lost the point

Decision: After a point, the ball waits 1 s at the center. Then it moves toward the player who lost the point, at a random angle between -30° and +30°. The first player with 11 points wins.
Reason: These are the traditional rules. The 1 s wait gives the player time to see the score.
Alternatives: Serve toward the player who won the point.

## D12: Give the random function to `step()` as a parameter

Decision: `newGame()` and `step()` get a `rand` function. The default is `Math.random`.
Reason: Tests can make the serve angle fixed. The parity test (step 8) can use the same random numbers in TypeScript and in Python.
Alternatives: Call `Math.random` directly. Tests then cannot make the serve angle fixed.

## D13: Show the state between physics steps with interpolation

Decision: Draw each frame between the last two physics states. The position of the frame in the step interval sets the blend.
Reason: Physics steps and screen refreshes do not occur at the same times. Without interpolation, the ball sometimes moves 2 steps in a frame and sometimes 0 steps. The user sees this as stutter.
Alternatives: Draw only the last state. This is simpler, but the movement is not smooth.

## D14: Use the "Press Start 2P" font from an npm package

Decision: Install `@fontsource/press-start-2p` and import the Latin subset. Vite puts the font file in the app.
Reason: The font is a free pixel arcade font (SIL Open Font License). The app does not need a network connection. npm controls the font version.
Alternatives: Load the font from Google Fonts. This does not work offline. Copy the font file into the repo by hand. Then npm does not control the version.

## D15: Keep the screen changes in a separate table in `screens.ts`

Decision: A table in `screens.ts` gives the next screen for each screen and action. `game.ts` contains only the physics.
Reason: The table shows all screen changes in one location. Tests can examine each screen change without the physics. The plan put this logic in `game.ts`. A separate file keeps the two subjects apart.
Alternatives: Use `if` statements in `main.ts`. The screen changes are then spread out in the code, and tests cannot examine them.

## D16: Use Esc to pause, with RESUME and MENU on the pause screen

Decision: Esc pauses the game and shows two buttons: RESUME and MENU. Esc again resumes the game. MENU goes to the title screen. Cmd+Q closes the app.
Reason: The user asked for a way to stop a game and go to the home screen. One key gives the pause and the exit. The pause screen asks for a second action, so the user cannot lose a game by accident with one key.
Alternatives: Esc goes directly to the title screen. Then one key can stop a game by accident.

## D17: Make the CPU aim error larger when the ball is faster

Decision: The CPU aim error is the level error × (ball speed ÷ serve speed).
Reason: With a fixed error, the Medium and Hard CPUs never missed. A simulation of Medium against Medium did not end. A larger error at high speed causes misses in long rallies, as with a human player.
Alternatives: A fixed error. Long rallies then do not end.

## D18: Set the difficulty values from simulated matches

Decision: Easy: speed 50%, delay 0.30 s, error ±50 px. Medium: speed 65%, delay 0.15 s, error ±34 px. Hard: speed 90%, delay 0.05 s, error ±18 px, off-center aim ±22 px.
Reason: We played 30 games for each pair of CPU levels. Medium won 95% of points against Easy. Hard won 87% of points against Medium. Games between two CPUs of the same level were even, and each game ended. The values in the plan (Medium 80%, Hard 100%) made Medium and Hard perfect, so games between them did not end.
Alternatives: The values in the plan. The simulation showed that those values do not work.

## D19: Make the sounds with Web Audio oscillators

Decision: Make each sound with a square-wave oscillator. `step()` returns the hit type (paddle, wall or point), and `main.ts` plays the related sound.
Reason: The square wave gives the sound of an arcade game. There are no audio files to keep. `game.ts` does not use browser APIs, so the tests and the Python port stay simple.
Alternatives: Audio files. These add files and do not give a better sound for short beeps. Play the sound inside `step()`. Then `game.ts` needs the browser, and the tests cannot run it.

## D20: Scale one fixed 800 × 600 stage to the window

Decision: The game and the menus use a fixed 800 × 600 area. A CSS scale makes the area fit the window and keeps the 4:3 shape. The canvas pixel buffer has the size of the screen pixels.
Reason: The physics, the tests and the RL training do not change when the window size changes. One scale operation moves the game and the menus together. A buffer with the screen size keeps the image sharp on Retina screens.
Alternatives: Change the field size with the window. This changes the game, and the trained AI does not work on a field with a different size.

## D21: Do not let the app load content from the network

Decision: The content security policy (CSP) lets the page load files only from the app (`default-src 'self'`). Inline styles are permitted, because Vite adds style tags in development mode.
Reason: The game does not need the network. The policy stops the page from loading external scripts.
Alternatives: No CSP. This was the default of `tauri init`.

## D22: Make an ad-hoc signed `.dmg` for Apple Silicon

Decision: Tauri makes `Rally.app` and a `.dmg` with an ad-hoc signature. The build is for the CPU of this Mac (aarch64).
Reason: Apple Silicon does not run an app without a signature. An ad-hoc signature does not need an Apple Developer account.
Alternatives: Notarization. This removes the Gatekeeper warning on other Macs, but it needs a paid Apple Developer ID. A universal build (Intel and Apple Silicon). This needs a second Rust target and is not necessary now.

## D23: Make the ball a square

Decision: Draw the ball as a square, 16 units wide. The collision test uses the same square.
Reason: The user prefers a square ball, which is the look of the original arcade games. The collision shape is the same as the shape on the screen, so a hit occurs only when the square touches the paddle.
Alternatives: Draw a square and keep the circle test. Then a corner of the square can go through the corner of a paddle without a hit.

## D24: Play a short tune at the end of the game

Decision: At the end of the game, play four square-wave notes. A win gives a rising tune (C, E, G, C). A loss gives a slow falling tune (G, E, C, G). The 2-player mode always plays the win tune.
Reason: Arcade games tell the result with a short tune. The notes use the same oscillator as the other sounds, so there are no audio files.
Alternatives: Audio files. These add files to the project for 4 notes.

## D25: Let the mouse move the paddle at 3 times the keyboard speed in 1-player mode

Decision: In 1-player mode, the left paddle moves to the mouse position at a maximum of 3 times the keyboard speed. The last device that the player used (mouse or keys) controls the paddle. The 2-player mode does not use the mouse.
Reason: The user wants fast paddle movements for trick shots. A fast paddle gives more spin (D9). A speed limit prevents a jump to the mouse position in one step. Without the limit, the spin would be too large. In 2-player mode, one mouse cannot belong to two players.
Alternatives: Move the paddle directly to the mouse position. Then one step can give a very large paddle speed and a very large spin.

## D26: Show the word "RALLY" in the menu font on the app icon

Decision: The icon shows "RALLY" in white on a black rounded square. The SVG draws each pixel of the 8 × 8 font glyphs as a square.
Reason: The user asked for the title text as the icon. The icon tool cannot load web fonts, so the letters are squares. With squares, the letters are the same as the font, pixel for pixel.
Alternatives: An SVG text element. The icon tool cannot find the font, so it uses a different font.
