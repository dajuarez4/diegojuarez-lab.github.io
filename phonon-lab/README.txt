NiTi PHONON LAB
==============

Live: https://dajuarez4.github.io/diegojuarez-lab.github.io/phonon-lab/
Research website: https://dajuarez4.github.io/diegojuarez-lab.github.io/

Open index.html, or download downloads/NiTi_BvK_playground.html for a
self-contained offline version. No installation or external libraries are
needed. Keep the other files and assets together for the multi-file version.

Choose an M5-prime diagonal reference or an X5-prime out-of-plane reference.
Set masses and spring constants, then click sites with the Vacancy, Antisite,
or Antisite pair tool. "Follow the closest normal mode" compares eigenspaces
at equal initial energy. "Release the original wave" evolves the original
displacement in the modified lattice, allowing mode mixing.

MODEL
The mass-weighted stiffness matrix of a periodic 2 x N x N B2 supercell is
diagonalized. All atoms have three displacement coordinates; the canvas
shows a [100] projection. Interactions through five neighbor shells carry
symmetric 3 x 3 tensors. Onsite terms enforce the acoustic sum rule.
Vacancies remove coordinates and bonds; antisites change species, mass,
and chemical interactions. Motion follows the analytic harmonic modal
solution, including exponential growth for unstable eigenvalues.

Default masses: Ni 58.6934 u; Ti 47.867 u.
Springs are in N/m; displacement is in Angstrom; time is in ps.
Trajectory exports contain physical values before display magnification.

SCOPE
Default force constants are illustrative, not fitted predictions for NiTi.
Defect chemistry follows the explicit scaling in physics.js. No local
relaxation, anharmonicity, or rule that defects must stiffen/soften a mode is
imposed. Exact symmetry labels generally do not survive point defects.
The reference GIFs illustrate the excitation types; their frequencies are
not fitted. Quantitative material predictions require appropriate fitted
force constants and validation.

VERIFICATION
Run: node tests.js
Checks cover an analytic dimer, shell connectivity, matrix symmetry,
eigenpair residuals, acoustic sum rule, frequency scaling, vacancy removal,
antisite chemistry, energy conservation, and out-of-plane X polarization.

SOURCES
https://www.ciaaw.org/nickel.htm
https://www.ciaaw.org/titanium.htm
https://phonopy.github.io/phonopy/formulation.html
