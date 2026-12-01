"""Quantum Lock: shared Python source for terminal and compiled browser play.

The state is an exact one-qubit Bloch vector. Gates are ideal; WAIT applies a
specified dephasing channel. No SMM energy barrier, temperature or TbPc2
coherence time is predicted. Compile with Transcrypt 3.9.5 for static hosting.
"""

LEVELS = [
    {
        "title": "Turn the key", "topic": "Bit flip", "target_name": "|1⟩",
        "initial": [0.0, 0.0, 1.0], "target": [0.0, 0.0, -1.0],
        "actions": ["X"], "budget": 1, "optimal": 1, "wait_required": False,
        "superposed_wait": False,
        "goal": "Move the qubit from zero to one with a single pulse.",
        "hint": "The X operation exchanges |0⟩ and |1⟩. Tap Flip once.",
        "lesson": "A controlled operation changes the selected spin state. A magnetic moment alone does not give you that control.",
    },
    {
        "title": "Find the balance", "topic": "Superposition", "target_name": "|+⟩",
        "initial": [0.0, 0.0, 1.0], "target": [1.0, 0.0, 0.0],
        "actions": ["H"], "budget": 1, "optimal": 1, "wait_required": False,
        "superposed_wait": False,
        "goal": "Create equal populations with a shared, well-defined phase.",
        "hint": "H prepares |+⟩ from |0⟩: equal probabilities and a definite relative phase.",
        "lesson": "A superposition has both populations and phase. Fifty-fifty probabilities alone do not establish coherence.",
    },
    {
        "title": "The invisible change", "topic": "Relative phase", "target_name": "|−⟩",
        "initial": [1.0, 0.0, 0.0], "target": [-1.0, 0.0, 0.0],
        "actions": ["H", "Z"], "budget": 2, "optimal": 1, "wait_required": False,
        "superposed_wait": False,
        "goal": "Change plus into minus without changing the two populations.",
        "hint": "Z changes the relative phase by half a turn. The populations stay at fifty-fifty.",
        "lesson": "|+⟩ and |−⟩ have the same probabilities in the zero/one basis, but different relative phases.",
    },
    {
        "title": "Open the phase lock", "topic": "Interference", "target_name": "|1⟩",
        "initial": [0.0, 0.0, 1.0], "target": [0.0, 0.0, -1.0],
        "actions": ["H", "Z"], "budget": 5, "optimal": 3, "wait_required": False,
        "superposed_wait": False,
        "goal": "Reach one using only superposition and phase operations.",
        "hint": "Try H, then Z, then H. The last H converts a phase difference into a different population.",
        "lesson": "Interference makes relative phase observable. H, Z, H has the same action as X on this qubit.",
    },
    {
        "title": "Keep the clocks together", "topic": "Coherence", "target_name": "|+⟩",
        "initial": [1.0, 0.0, 0.0], "target": [1.0, 0.0, 0.0],
        "actions": ["ISOLATE", "WAIT"], "budget": 2, "optimal": 2, "wait_required": True,
        "superposed_wait": True,
        "goal": "Keep the plus state through one encounter with environmental noise.",
        "hint": "Isolate before you wait. Protection reduces future phase loss; it does not repair phase information already lost.",
        "lesson": "Dephasing can reduce coherence while leaving both populations unchanged. Here, isolation preserves 96% of the initial transverse coherence.",
    },
    {
        "title": "The molecular quantum lock", "topic": "Final challenge", "target_name": "|1⟩",
        "initial": [0.0, 0.0, 1.0], "target": [0.0, 0.0, -1.0],
        "actions": ["H", "Z", "ISOLATE", "WAIT"], "budget": 8, "optimal": 5, "wait_required": True,
        "superposed_wait": True,
        "goal": "Prepare a superposition, protect it through noise, then use its phase to finish in one.",
        "hint": "One solution is H, Z, Isolate, Wait, H. Your state must be coherent when it enters the noise step.",
        "lesson": "Chemistry can provide a useful pair of states. Preparation, phase control, protection and readout make quantum information useful.",
    },
]

ACTION_LABELS = {"X": "Flip", "H": "Superpose", "Z": "Change phase", "ISOLATE": "Isolate", "WAIT": "Wait"}
THRESHOLD = 0.95


def create_game(level=0):
    if level < 0 or level >= len(LEVELS):
        raise ValueError("Choose a level from zero to five.")
    return {
        "level": level, "r": list(LEVELS[level]["initial"]), "history": [],
        "isolated": False, "waited": False, "won": False, "failed": False,
        "message": "Choose an operation to begin.",
    }


def coherence(game):
    r = game["r"]
    return (r[0] * r[0] + r[1] * r[1]) ** 0.5


def fidelity(game):
    r = game["r"]
    target = LEVELS[game["level"]]["target"]
    return max(0.0, min(1.0, (1.0 + r[0] * target[0] + r[1] * target[1] + r[2] * target[2]) / 2.0))


def allowed(game, action):
    level = LEVELS[game["level"]]
    if game["won"] or game["failed"] or action not in level["actions"]:
        return False
    if action == "ISOLATE" and (game["isolated"] or game["waited"]):
        return False
    if action == "WAIT":
        if game["waited"]:
            return False
        if level["superposed_wait"] and coherence(game) < 0.9:
            return False
    return True


def act(game, action):
    """Apply one legal action. Invalid actions leave the state untouched."""
    if not allowed(game, action):
        return False
    x, y, z = game["r"]
    if action == "X":
        game["r"] = [x, -y, -z]
        game["message"] = "X exchanged the zero and one populations."
    elif action == "H":
        game["r"] = [z, -y, x]
        game["message"] = "H exchanged the roles of population difference and phase coherence."
    elif action == "Z":
        game["r"] = [-x, -y, z]
        game["message"] = "Z changed the relative phase. The populations did not change."
    elif action == "ISOLATE":
        game["isolated"] = True
        game["message"] = "Isolation is ready. It reduces phase loss during the next noise step."
    elif action == "WAIT":
        factor = 0.96 if game["isolated"] else 0.20
        game["r"] = [factor * x, factor * y, z]
        game["waited"] = True
        game["message"] = "Noise preserved the populations and reduced transverse coherence."
    game["history"].append(action)
    level = LEVELS[game["level"]]
    requirements = not level["wait_required"] or game["waited"]
    game["won"] = requirements and fidelity(game) >= THRESHOLD - 1e-10
    has_action = False
    for candidate in level["actions"]:
        if allowed(game, candidate):
            has_action = True
    game["failed"] = not game["won"] and (len(game["history"]) >= level["budget"] or not has_action)
    if game["won"]:
        game["message"] = "Lock opened! " + level["lesson"]
    elif game["failed"]:
        game["message"] = "The lock is still closed. Retry the level; the hint shows a winning route."
    return True


def view(game):
    level = LEVELS[game["level"]]
    x, y, z = game["r"]
    purity = (1.0 + x*x + y*y + z*z) / 2.0
    label = "Mixed state"
    if purity > 1.0 - 1e-8:
        if z > 1.0 - 1e-8:
            label = "|0⟩"
        elif z < -1.0 + 1e-8:
            label = "|1⟩"
        elif x > 1.0 - 1e-8:
            label = "|+⟩"
        elif x < -1.0 + 1e-8:
            label = "|−⟩"
        else:
            label = "Pure state"
    stars = 0
    if game["won"]:
        stars = 3 if len(game["history"]) <= level["optimal"] else 2 if len(game["history"]) <= level["optimal"] + 1 else 1
    return {
        "level": game["level"], "definition": level, "r": list(game["r"]),
        "p0": (1.0 + z) / 2.0, "p1": (1.0 - z) / 2.0,
        "coherence": coherence(game), "purity": purity, "fidelity": fidelity(game),
        "label": label, "stars": stars, "won": game["won"], "failed": game["failed"],
        "moves": len(game["history"]), "remaining": level["budget"] - len(game["history"]),
        "history": list(game["history"]), "isolated": game["isolated"], "waited": game["waited"],
        "message": game["message"],
        "available": [action for action in level["actions"] if allowed(game, action)],
        "density": [[[(1.0 + z) / 2.0, 0.0], [x / 2.0, -y / 2.0]],
                    [[x / 2.0, y / 2.0], [(1.0 - z) / 2.0, 0.0]]],
    }
