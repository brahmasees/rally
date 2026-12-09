# Decisions

This log records each design decision. Each entry gives the decision, the reason and the alternatives.

## Index

| No. | Decision | Area |
|----|----------|------|
| D1 | Use TypeScript, Vite and Tauri | Platform |
| D2 | Keep the code in a private GitHub repository named `rally` | Process |
| D3 | Commit directly to `main`, one commit for each feature | Process |
| D4 | Train the RL opponent in Python and run it in TypeScript | AI |
| D5 | Make the menus with HTML and CSS, and draw the game on a canvas | Interface |
| D6 | Run the tests and the build in CI after each push | Process |
| D7 | Advance the physics in fixed steps of 1/120 s | Game loop |
| D8 | `step()` changes the state object in place | Game loop |
| D9 | Use the classic hit-position rule for the bounce angle | Physics |
| D10 | Write the collision code, do not use a physics engine | Physics |
| D11 | Serve toward the player who lost the point | Rules |
| D12 | Give the random function to `step()` as a parameter | Physics |
| D13 | Show the state between physics steps with interpolation | Rendering |
| D14 | Use the "Press Start 2P" font from an npm package | Interface |
| D15 | Keep the screen changes in a table in `screens.ts` | Interface |
| D16 | Use Esc to pause, with RESUME and MENU on the pause screen | Interface |
| D17 | Make the CPU aim error larger when the ball is faster | CPU |
| D18 | Set the difficulty values from simulated matches | CPU |
| D19 | Make the sounds with Web Audio oscillators | Sound |
| D20 | Scale one fixed 800 x 600 stage to the window | Rendering |
| D21 | Do not let the app load content from the network | Security |
| D22 | Make an ad-hoc signed `.dmg` for Apple Silicon | Release |
| D23 | Make the ball a square | Physics |
| D24 | Play a short tune at the end of the game | Sound |
| D25 | Move the mouse paddle at keyboard speed, and faster on a flick | Input |
| D26 | Show the word RALLY in the menu font on the app icon | Release |
| D27 | Use the browser focus as the menu highlight | Interface |
| D28 | Keep the technical documentation in `docs/` | Process |
| D29 | Play the click sound when the button goes down | Sound |
| D30 | Play a soft tick when the menu highlight moves | Sound |

## D1: Use TypeScript, Vite and Tauri

**Decision:** Write the game in TypeScript. Use Vite to build it. Use Tauri to make the macOS app.

**Reason:** The game is one canvas and some buttons. A web page is the fastest way to make this. Tauri uses the WebKit view of macOS, so the app is approximately 10 MB. Tauri makes a `.dmg` with one command.

**Alternatives:**
- Electron. It adds a browser of approximately 100 MB and gives no advantage here.
- Pygame. It needs PyInstaller, and PyInstaller packages on macOS often fail.
- Swift. The user does not want Swift.

## D2: Keep the code in a private GitHub repository named `rally`

**Decision:** Keep the project in a private repository with the name `rally`.

**Reason:** The name "Rally" is original. It does not use the trademarked name of the original arcade game.

**Alternatives:** A public repository. The user can make the repository public later.

## D3: Commit directly to `main`, one commit for each feature

**Decision:** Make one commit for each feature and push it to `main`. Do not use branches.

**Reason:** One developer works on the project. Small commits are easy to revert, and `git blame` shows the reason for each line.

**Alternatives:** A branch and a pull request for each step. This adds a review stage that the user does not need.

## D4: Train the RL opponent in Python and run it in TypeScript

**Decision:** Train the network with PPO from stable-baselines3 on a Python copy of the physics. A parity test makes sure that the Python physics and the TypeScript physics give the same result. Export the weights to JSON. Run the network in TypeScript.

**Reason:** stable-baselines3 is a tested PPO library. A PPO algorithm that is written from the start is a risk. The app does not need a machine learning runtime, because the forward pass is approximately 20 lines.

**Alternatives:** Train in TypeScript only. This gives one physics engine, but no mature PPO library exists for it.

## D5: Make the menus with HTML and CSS, and draw the game on a canvas

**Decision:** Make the buttons and the overlays with HTML elements above the canvas. Draw only the game on the canvas.

**Reason:** CSS transitions give the fade without animation code. A CSS flexbox keeps the buttons symmetric. HTML buttons work with the keyboard.

**Alternatives:** Draw the buttons on the canvas. This needs hit tests and animation code.

## D6: Run the tests and the build in CI after each push

**Decision:** A GitHub Actions workflow runs `npm test` and `npm run build` on Ubuntu after each push.

**Reason:** Commits go directly to `main` without review. CI is the only automatic check. The workflow is one small file.

**Alternatives:** Also make the `.dmg` in CI. A macOS runner uses 10 times more minutes in a private repository. The developer makes the `.dmg` on the local Mac.

## D7: Advance the physics in fixed steps of 1/120 s

**Decision:** `step()` always advances the game by 1/120 s. The game loop calls `step()` zero or more times for each frame.

**Reason:** Fixed steps give the same result on 60 Hz and 120 Hz displays. The tests and the RL training get results that they can repeat. At the maximum speed, the ball moves less than a paddle width in one step. Thus it cannot go through a paddle.

**Alternatives:** Use the frame time as the step. Then the result changes with the frame rate, and a slow frame can let the ball go through a paddle.

## D8: `step()` changes the state object in place

**Decision:** `step()` changes the state that it gets. It does not return a new state.

**Reason:** This is the simplest code. It makes no new objects in each step, so the RL training is faster.

**Alternatives:** Return a new state for each step. This makes more objects and gives no advantage here.

## D9: Use the classic hit-position rule for the bounce angle

**Decision:** The point where the ball hits the paddle sets the exit angle. The angle is 0° at the center and 60° at the edges. The ball speed increases by 5% for each hit, to a maximum of 900 units/s. The ball also gets 30% of the paddle velocity.

**Reason:** This is the rule of the traditional game. The player can aim the ball. With the paddle velocity, a moving paddle can make the ball faster or slower, as the user specified.

**Alternatives:** A mirror reflection. With this rule the player cannot aim the ball.

## D10: Write the collision code, do not use a physics engine

**Decision:** The code does a rectangle-to-rectangle test. It does not use a physics library.

**Reason:** The bounce rule (D9) is not a physical reflection. A physics engine would make the bounce rule more difficult to apply. The test is 3 lines.

**Alternatives:** A physics engine, for example Matter.js.

## D11: Serve toward the player who lost the point

**Decision:** After a point, the ball stays 1 s at the center. Then it moves toward the player who lost the point, at a random angle between -30° and +30°. The first player with 11 points wins.

**Reason:** These are the traditional rules. The 1 s pause gives the player time to see the score.

**Alternatives:** Serve toward the player who won the point.

## D12: Give the random function to `step()` as a parameter

**Decision:** `newGame()` and `step()` get a `rand` function. The default is `Math.random`.

**Reason:** Tests can make the serve angle fixed. The parity test (D4) can use the same random numbers in TypeScript and in Python.

**Alternatives:** Call `Math.random` directly. Then the tests cannot make the serve angle fixed.

## D13: Show the state between physics steps with interpolation

**Decision:** Draw each frame between the last two physics states. The position of the frame in the step interval sets the blend.

**Reason:** Physics steps and screen refreshes do not occur at the same times. Without interpolation, the ball sometimes moves 2 steps in a frame and sometimes 1 step. The user sees this as stutter.

**Alternatives:** Draw only the last state. This is simpler, but the movement is not smooth.

## D14: Use the "Press Start 2P" font from an npm package

**Decision:** Install `@fontsource/press-start-2p` and import the Latin subset. Vite puts the font file into the app.

**Reason:** The font is a free pixel arcade font (SIL Open Font License). The app does not need a network connection. npm controls the font version.

**Alternatives:**
- Load the font from Google Fonts. This does not work without a network.
- Copy the font file into the repository by hand. Then npm does not control the version.

## D15: Keep the screen changes in a table in `screens.ts`

**Decision:** A table in `screens.ts` gives the next screen for each screen and action. `game.ts` contains only the physics.

**Reason:** The table shows all screen changes in one location. Tests can examine each screen change without the physics.

**Alternatives:** Use `if` statements in `main.ts`. Then the screen changes are in many locations in the code, and tests cannot examine them.

## D16: Use Esc to pause, with RESUME and MENU on the pause screen

**Decision:** Esc pauses the game and shows two buttons: RESUME and MENU. Esc again continues the game. MENU goes to the title screen. Cmd+Q closes the app.

**Reason:** The user asked for a way to stop a game and go to the home screen. One key gives the pause and the exit. The pause screen asks for a second action, so the user cannot lose a game by accident with one key.

**Alternatives:** Esc goes directly to the title screen. Then one key can stop a game by accident.

## D17: Make the CPU aim error larger when the ball is faster

**Decision:** The CPU aim error is the level error multiplied by (ball speed / serve speed).

**Reason:** With a fixed error, the Medium and Hard CPUs did not miss. A simulated game of Medium against Medium did not end. A larger error at high speed causes misses in long rallies, as with a human player.

**Alternatives:** A fixed error. Then long rallies do not end.

## D18: Set the difficulty values from simulated matches

**Decision:**

| Level | Speed | Delay | Error | Off-center aim |
|-------|:---:|:---:|:---:|:---:|
| Easy | 50% | 0.30 s | ±50 | none |
| Medium | 65% | 0.15 s | ±34 | none |
| Hard | 90% | 0.05 s | ±18 | ±22 |

**Reason:** A simulation played 30 games for each pair of CPU levels. Medium won 95% of the points against Easy. Hard won 87% of the points against Medium. Games between two CPUs of the same level were even, and each game ended. The values of the first plan (Medium 80%, Hard 100%) made Medium and Hard perfect, so games between them did not end.

**Alternatives:** The values of the first plan. The simulation showed that those values do not work.

## D19: Make the sounds with Web Audio oscillators

**Decision:** Make each sound with a square-wave oscillator. `step()` returns the hit type (paddle, wall or point), and `main.ts` plays the related sound.

**Reason:** The square wave gives the sound of an arcade game. There are no audio files to keep. `game.ts` does not use browser functions, so the tests and the Python copy stay simple.

**Alternatives:**
- Audio files. These add files and do not give a better sound for short beeps.
- Play the sound inside `step()`. Then `game.ts` needs the browser, and the tests cannot run it.

## D20: Scale one fixed 800 x 600 stage to the window

**Decision:** The game and the menus use a fixed area of 800 x 600 units. A CSS scale makes the area fit the window and keeps the 4:3 shape. The canvas buffer has the size of the device pixels.

**Reason:** The physics, the tests and the RL training do not change when the window size changes. One scale operation moves the game and the menus together. A buffer with the device pixel size keeps the picture sharp on Retina displays.

**Alternatives:** Change the field size with the window. This changes the game, and a trained AI does not work on a field of a different size.

## D21: Do not let the app load content from the network

**Decision:** The content security policy (CSP) lets the page load files only from the app (`default-src 'self'`). Inline styles are permitted, because Vite adds style elements in development mode.

**Reason:** The game does not need the network. The policy stops the page from loading external scripts.

**Alternatives:** No CSP. This was the default of `tauri init`.

## D22: Make an ad-hoc signed `.dmg` for Apple Silicon

**Decision:** Tauri makes `Rally.app` and a `.dmg` with an ad-hoc signature. The build is for the processor of this Mac (aarch64).

**Reason:** Apple Silicon does not run an app without a signature. An ad-hoc signature does not need an Apple Developer account.

**Alternatives:**
- Notarization. This removes the Gatekeeper warning on other Macs, but it needs a paid Apple Developer ID.
- A universal build for Intel and Apple Silicon. This needs a second Rust target and is not necessary now.

## D23: Make the ball a square

**Decision:** Draw the ball as a square, 16 units wide. The collision test uses the same square.

**Reason:** The user prefers a square ball. It is the look of the original arcade games. The collision shape is the same as the shape on the screen, so a hit occurs only when the square touches the paddle.

**Alternatives:** Draw a square and keep a circle test. Then a corner of the square can go through the corner of a paddle without a hit.

## D24: Play a short tune at the end of the game

**Decision:** At the end of the game, play four square-wave notes. A win gives a rising tune (C, E, G, C). A loss gives a slow falling tune (G, E, C, G). The 2-player mode always plays the win tune.

**Reason:** Arcade games tell the result with a short tune. The notes use the same oscillator as the other sounds, so there are no audio files.

**Alternatives:** Audio files. These add files to the project for 4 notes.

## D25: Move the mouse paddle at keyboard speed, and faster on a flick

**Decision:** In 1-player mode, the left paddle moves to the mouse position. The speed limit is the speed of the mouse, but not less than the keyboard speed and not more than 3 times the keyboard speed. After a flick, the limit decreases by 5% in each step until it is the keyboard speed again. The device that the player used last (mouse or keys) controls the paddle. The 2-player mode does not use the mouse.

**Reason:** The user wants normal speed by default and fast paddle movements only on a flick, for trick shots. A fast paddle gives more spin (D9). The slow decrease keeps the limit high between two mouse events. In 2-player mode, one mouse cannot belong to two players.

**Alternatives:**
- A fixed limit of 3 times the keyboard speed. This was the first version. The paddle moved fast also when it caught up to a far mouse position. The user did not want this.
- Move the paddle directly to the mouse position. Then one step can give a very large spin.

## D26: Show the word RALLY in the menu font on the app icon

**Decision:** The icon shows "RALLY" in white on a black rounded square. The SVG draws each pixel of the 8 x 8 font characters as a square.

**Reason:** The user asked for the title text as the icon. The icon tool cannot load web fonts, so the letters are squares. With squares, the letters are the same as the font, pixel for pixel.

**Alternatives:** An SVG text element. The icon tool cannot find the font, so it uses a different font.

## D27: Use the browser focus as the menu highlight

**Decision:** The selected menu button is the focused button. The arrow keys and the A, W, S, D keys move the focus. Enter or Space pushes the button. When the mouse goes over a button, that button gets the focus. When a menu opens, the first button gets the focus. Each button push makes a click sound.

**Reason:** This is the standard behavior. Buttons already respond to Enter and Space. Only one button can have the focus, so the mouse and the keyboard cannot highlight two buttons at the same time.

**Alternatives:** A separate "selected" value for each menu. This adds code for a function that the browser already has.

## D28: Keep the technical documentation in `docs/`

**Decision:** The `docs/` folder holds the technical documentation and this log. The documents use ASD-STE100 Simplified Technical English and many diagrams. Mermaid makes the diagrams.

**Reason:** The documents explain the full codebase to a reader who does not know TypeScript. Diagrams are easier to follow than long text. GitHub shows Mermaid diagrams directly, so no image files are necessary.

**Alternatives:** Image files for the diagrams. These are difficult to change when the code changes.

## D29: Play the click sound when the button goes down

**Decision:** The click sound is 880 Hz for 0.06 s. A mouse push plays it when the mouse button goes down. A keyboard push plays it with the click event. The audio starts at the first key press or mouse press in the window.

**Reason:** The first click sound (1200 Hz, 0.03 s) was too short to hear. It also came late for two reasons. The mouse click event occurs when the button comes up. The audio started only at the first sound, and the start takes time.

**Alternatives:** Play the sound in the click event only. Then the mouse sound comes when the button comes up, and the user hears a delay.

## D30: Play a soft tick when the menu highlight moves

**Decision:** When the highlight moves to a different button, play a 440 Hz triangle-wave tick for 0.025 s. The keys and the mouse both cause the tick. A screen that opens and selects its first button does not cause the tick.

**Reason:** Games give a sound for each move in a menu. The user asked for this feedback. A triangle wave at a lower frequency sounds softer than the push click, so the user can hear the difference between a move and a push.

**Alternatives:**
- A high square-wave blip. It sounds too much like the push click.
- A tick only for the keys. Then the mouse and the keyboard give different feedback for the same change.
