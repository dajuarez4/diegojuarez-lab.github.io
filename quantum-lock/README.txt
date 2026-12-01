QUANTUM LOCK — A MOLECULAR QUBIT GAME

Play the browser version
  Serve this folder with any static web server. For example, from the website
  repository root run python3 -m http.server 8000, then open
  http://localhost:8000/quantum-lock/ on that computer.

  Public deployment path:
  https://dajuarez4.github.io/diegojuarez-lab.github.io/quantum-lock/
  This is the deployment destination, not proof that a branch is published.

  GitHub Pages serves every runtime asset from this folder. There are no CDN
  scripts, external fonts, API requests, accounts, or Python-runtime downloads.
  A phone on cellular data can use the public HTTPS URL after deployment.
  Opening index.html directly using file:// is not supported by ES modules.

Play the Python version
  cd quantum-lock
  python3 play.py
  The terminal game needs only Python's standard library, with no installation.
  Commands are X, H, Z, ISOLATE, WAIT, HINT, RETRY and QUIT.

Rebuild the browser engine after changing Python
  python3 -m pip install -r requirements-build.txt
  python3 build_browser.py
  Commit engine.py and the regenerated generated/*.js together.
  Transcrypt 3.9.5 compiles the Python engine ahead of time. The browser and
  terminal versions share the same source; app.js draws the interface only.
  The shipped generated files let visitors play without the build compiler.

Verification
  python3 -m unittest discover -s tests -v
  Physics checks use independent complex density-matrix calculations, and a
  breadth-first search verifies a shortest winning route for every level.
  The browser release is also checked against CPython for matching results.

Mobile behavior
  Portrait layout; touch and keyboard controls; no hover-only actions or drag
  gestures required. Reduced-motion preferences are respected. Rotation can
  be paused. Progress is saved locally when storage is available; blocked
  browser storage does not prevent play. No personal data is collected.

What the model means
  The qubit is one selected two-level subspace, represented by a Bloch vector.
  H, X and Z are ideal unitary gates. WAIT is a dephasing channel, multiplying
  the transverse Bloch components by 0.20 (exposed) or 0.96 (isolated), without
  changing populations. This is completely positive and trace preserving.
  These values define a winnable teaching puzzle; they are not TbPc2 parameters.
  Win: at least 95% overlap with the pure target state, plus the level's noise
  requirement. There is no random measurement or timed failure.
  A density matrix makes equal populations with different coherence visible.

  Coherence is basis-dependent: the meter is sqrt(rx^2+ry^2)=2|rho01|.
  A pure |0> or |1> has zero value on this meter, despite purity one.
  A noisy mixed state can retain populations but lose transverse coherence.
  A later unitary cannot restore the purity lost to this channel.
  The readouts are simulator diagnostics, not extra physical measurements.

  Magnetic bistability and qubit coherence are distinct. The game does not
  compute magnetic hysteresis, a barrier, spin-phonon rates, temperature,
  physical pulse times, or a molecule-specific electronic/nuclear encoding.

Molecule and attribution
  The fixed TbPc2 geometry is from Ramanantoanina et al., Chem. Commun. (2019),
  DOI 10.1039/C8CC09321K, ESI Table S2, GGA PBE column. It has 113 atoms and was
  sourced as a neutral scaffold. The camera rotates; atoms do not undergo MD.
  CC BY-NC 3.0, as stated on the source article; educational noncommercial use.
  The game does not present a new DFT result or reproduce the charged 2003 salt.
  Review: Roy & Basu (2026), DOI 10.1088/1361-648X/ae87ef.

  Transcrypt runtime: copyright Jacques de Hooge / GEATEC engineering,
  Apache License 2.0. See THIRD_PARTY_NOTICES.txt.

Every lock has a solution
  1: X
  2: H
  3: Z
  4: H Z H
  5: ISOLATE WAIT
  6: H Z ISOLATE WAIT H
  Extra moves can earn fewer stars; a successful lock is always a win.
