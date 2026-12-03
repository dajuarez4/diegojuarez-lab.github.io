MOLECULE RUN — TWO CONTROLS

Jump heat and purple tunneling portals. Duck green vibration waves.
The molecule runs automatically, gradually speeding up for a 45-second round.
Reach the flag with at least one of three hearts remaining.

CONTROLS
  Jump: tap Jump, tap the game, or press Space / Up.
  Duck: tap Duck, swipe down on the game, or press Down.
  Tap Jump to start and to play again after winning or losing.
  R restarts a round on a keyboard. Switching tabs pauses advancement.

AUTOMATIC PICKUPS
  Snowflake: cooling reduces heat hazards for eight seconds.
  Aligned axes: a stronger anisotropy barrier blocks one heat collision.
  S+: a larger-spin bonus adds 150 points, without adding protection.
  Cooling and the barrier do not block vibration waves or tunneling portals.

PLAY LOCALLY
  python3 play.py
  python3 play.py --port 8001 --no-browser
  No Python dependencies are needed to play. Browser modules need an HTTP
  server; double-clicking index.html as a file is not supported.

SOURCE AND CHECKS
  engine.py is the authoritative gameplay logic. app.js draws the scene and
  handles the two controls. generated/ contains the compiled browser engine.
  No fonts, libraries or APIs are downloaded by visitors.

  Rebuild with a Python environment containing requirements-build.txt:
    python3 build_browser.py
    python3 -m unittest discover -s tests -v

  The workspace already has the build tools in quantum_lock_qa/python_tools:
    PYTHONPATH=../../quantum_lock_qa/python_tools python3 build_browser.py

SCIENCE
  The game connects magnetic memory, anisotropy, thermal disturbances and
  tunneling using arcade metaphors. It does not calculate spin states,
  temperatures, coherence or relaxation rates. The local-axis power-up is not
  a measured model of a particular molecule. Jumping over portals is a game
  action, not a literal means of preventing quantum tunneling.

  Background: Roy & Basu (2026), DOI 10.1088/1361-648X/ae87ef.
  Transcrypt / Jacques de Hooge / GEATEC engineering, Apache 2.0;
  see THIRD_PARTY_NOTICES.txt and TRANSCRYPT_LICENSE.txt.
