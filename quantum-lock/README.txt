MOLECULE RUN — FIVE-CONTROL SMM RUNNER

A simple dinosaur-style runner, replacing the more complicated Quantum Lock
puzzle at the same /quantum-lock/ URL. The Academy calls it Molecule Run.

PLAY
  Tap Jump or Play. Run to the flag without losing all three hearts.
  Jump over orange heat; duck under teal vibration waves. The correct button
  lights up as each obstacle approaches. A perfect run takes about 24 seconds;
  using Cool makes it longer and gives more reaction time. There is no deadline.

FIVE CONTROLS
  Jump: tap to jump. Space / Up on a keyboard.
  Duck: tap to crouch for a generous interval. Down on a keyboard.
  Shield: protect against one bump; recharges automatically. S on a keyboard.
  Cool: slow the whole game for four seconds; recharges. C on a keyboard.
  Play / Restart / Again: start or try again, always the same fifth button. R.
  Space also starts the game when it is not running.

There are exactly five large colored buttons inside the bottom of the game
frame. All five are visible before the run starts; tapping Jump starts the
run and jumps immediately. No gates, equations, sidebars, move budgets,
levels, menus, random hazards or required drag gestures. Switching away from
the browser stops advancement until the page is visible again. All primary
controls stay in the viewport on the tested phone layouts.

PYTHON AND HOSTING
  The authoritative game and collision logic is in engine.py. Transcrypt 3.9.5
  precompiles it to generated/*.js, keeping the phone download small. Rendering
  and the five controls are in app.js. No CDN, external font, API or Python
  runtime is downloaded by visitors. All files are served by GitHub Pages.

  To play locally, run python3 play.py, or python3 play.py --port 8001.
  This uses only Python's standard library and opens the browser automatically.
  For a phone on cellular, use the public HTTPS game URL:
  https://dajuarez4.github.io/diegojuarez-lab.github.io/quantum-lock/

  After changing engine.py:
    python3 -m pip install -r requirements-build.txt
    python3 build_browser.py
    python3 -m unittest discover -s tests -v
  Commit engine.py and the regenerated .js files together.

SCIENCE AND LIMITS
  Molecular magnets can be disturbed by thermal fluctuations and vibrations.
  This game introduces that motivation with a cartoon molecular character.
  It does not calculate quantum states, coherence, magnetic relaxation, a
  barrier, a temperature, or spin-phonon coupling. Jumping and ducking are
  gameplay metaphors. Cool slows game time, including jumps; it does not claim
  that cooling makes real phonons travel more slowly. Shielding is a fictional
  one-hit power-up. The drawing is not a particular TbPc2 structure or MD run.

  Background: Roy & Basu (2026), DOI 10.1088/1361-648X/ae87ef.
  Runtime: Transcrypt / Jacques de Hooge / GEATEC engineering, Apache 2.0;
  see THIRD_PARTY_NOTICES.txt and TRANSCRYPT_LICENSE.txt.
