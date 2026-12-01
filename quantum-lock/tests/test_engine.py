"""Independent density-matrix checks and reachability of every puzzle."""
from collections import deque
import importlib.util
import json
import math
from pathlib import Path
import random
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("lock_engine", ROOT / "engine.py")
engine = importlib.util.module_from_spec(spec)
spec.loader.exec_module(engine)


def matmul(a, b):
    return [[sum(a[i][k] * b[k][j] for k in range(2)) for j in range(2)] for i in range(2)]


def density(r):
    x, y, z = r
    return [[(1 + z) / 2, (x - 1j * y) / 2], [(x + 1j * y) / 2, (1 - z) / 2]]


def direct_gate(rho, action):
    s = math.sqrt(0.5)
    u = {"X": [[0, 1], [1, 0]], "Z": [[1, 0], [0, -1]], "H": [[s, s], [s, -s]]}[action]
    dagger = [[complex(u[j][i]).conjugate() for j in range(2)] for i in range(2)]
    return matmul(matmul(u, rho), dagger)


def solve(index):
    queue = deque([engine.create_game(index)])
    seen = set()
    while queue:
        game = queue.popleft()
        if game["won"]:
            return game["history"]
        key = tuple(round(v, 8) for v in game["r"]) + (game["isolated"], game["waited"], len(game["history"]))
        if key in seen:
            continue
        seen.add(key)
        for action in engine.LEVELS[index]["actions"]:
            child = json.loads(json.dumps(game))
            if engine.act(child, action) and not child["failed"]:
                queue.append(child)
    return None


class EngineTests(unittest.TestCase):
    def test_every_lock_has_a_short_winning_route(self):
        for i, level in enumerate(engine.LEVELS):
            with self.subTest(level=i):
                route = solve(i)
                self.assertIsNotNone(route)
                self.assertEqual(len(route), level["optimal"])

    def test_gates_match_independent_complex_matrix_algebra(self):
        generator = random.Random(713)
        for _ in range(80):
            r = [generator.uniform(-1, 1) for _ in range(3)]
            norm = sum(x*x for x in r) ** 0.5
            r = [x / norm * generator.random() for x in r]
            for action in ["H", "X", "Z"]:
                game = engine.create_game(0 if action == "X" else 3)
                game["r"] = list(r)
                self.assertTrue(engine.act(game, action))
                expected = direct_gate(density(r), action)
                actual = density(game["r"])
                for i in range(2):
                    for j in range(2):
                        self.assertAlmostEqual(abs(expected[i][j] - actual[i][j]), 0, places=12)

    def test_phase_changes_without_population_change(self):
        game = engine.create_game(2)
        before = engine.view(game)
        engine.act(game, "Z")
        after = engine.view(game)
        self.assertEqual((before["p0"], before["p1"]), (after["p0"], after["p1"]))
        self.assertEqual(after["r"][0], -before["r"][0])
        self.assertTrue(after["won"])

    def test_dephasing_channel_is_physical_and_preserves_populations(self):
        for isolated, factor in [(False, 0.20), (True, 0.96)]:
            game = engine.create_game(5)
            engine.act(game, "H")
            if isolated:
                engine.act(game, "ISOLATE")
            before = density(game["r"])
            engine.act(game, "WAIT")
            after = density(game["r"])
            self.assertEqual(after[0][0], before[0][0])
            self.assertEqual(after[1][1], before[1][1])
            self.assertAlmostEqual(abs(after[0][1] - factor * before[0][1]), 0)
            self.assertAlmostEqual(after[0][0] + after[1][1], 1)
            determinant = after[0][0] * after[1][1] - abs(after[0][1]) ** 2
            self.assertGreaterEqual(determinant.real, -1e-12)

    def test_loss_cannot_be_undone_by_ideal_unitaries(self):
        game = engine.create_game(5)
        engine.act(game, "H")
        engine.act(game, "WAIT")
        purity = engine.view(game)["purity"]
        for action in ["Z", "H", "Z", "H"]:
            engine.act(game, action)
            self.assertAlmostEqual(engine.view(game)["purity"], purity)
        self.assertLessEqual(engine.fidelity(game), .6 + 1e-12)

    def test_protection_must_precede_noise(self):
        game = engine.create_game(4)
        engine.act(game, "WAIT")
        self.assertFalse(engine.act(game, "ISOLATE"))
        self.assertFalse(game["won"])
        self.assertTrue(game["failed"])
        self.assertEqual(len(game["history"]), 1)

    def test_cannot_bypass_coherent_noise_requirement(self):
        game = engine.create_game(5)
        self.assertFalse(engine.act(game, "WAIT"))
        for action in ["H", "Z", "H"]:
            engine.act(game, action)
        self.assertAlmostEqual(engine.fidelity(game), 1)
        self.assertFalse(game["won"])

    def test_post_win_and_invalid_actions_do_not_mutate_the_model(self):
        game = engine.create_game(0)
        self.assertFalse(engine.act(game, "WAIT"))
        engine.act(game, "X")
        before = json.dumps(game, sort_keys=True)
        self.assertFalse(engine.act(game, "X"))
        self.assertEqual(json.dumps(game, sort_keys=True), before)

    def test_pure_zero_has_basis_coherence_zero_but_purity_one(self):
        state = engine.view(engine.create_game(0))
        self.assertEqual(state["coherence"], 0)
        self.assertEqual(state["purity"], 1)


if __name__ == "__main__":
    unittest.main()
