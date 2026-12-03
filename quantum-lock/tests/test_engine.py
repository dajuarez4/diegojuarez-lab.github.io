"""Gameplay regression checks for the simplified, two-control runner."""
import importlib.util
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("runner_engine", ROOT / "engine.py")
e = importlib.util.module_from_spec(spec)
spec.loader.exec_module(e)


def running():
    game = e.create_game()
    e.control(game, "PLAY")
    return game


def hazard(kind, barrier=False, cooling=False):
    game = running()
    game["barrier"] = barrier
    game["cool"] = 5 if cooling else 0
    game["pickups"] = []
    game["obstacles"] = [{"x": 1, "kind": kind, "resolved": False, "passed": False}]
    return game


def route(dt):
    game = running()
    for _ in range(10000):
        state = e.view(game)
        if state["status"] != "running":
            break
        if 0 < state["next_distance"] < 85:
            if state["next_kind"] == "wave" and not state["ducking"]:
                e.control(game, "DUCK")
            elif state["next_kind"] != "wave" and state["height"] == 0:
                e.control(game, "JUMP")
        e.tick(game, dt)
    return game


class RunnerTests(unittest.TestCase):
    def test_idle_and_invalid_time_do_not_move(self):
        game = e.create_game()
        e.tick(game, 999)
        self.assertEqual(game["distance"], 0)
        e.control(game, "PLAY")
        e.tick(game, -5)
        self.assertEqual(game["distance"], 0)
        e.tick(game, 999)
        self.assertLess(game["distance"], 6)

    def test_jump_and_duck_avoid_different_obstacles(self):
        for kind in ["heat", "tunnel"]:
            game = hazard(kind)
            self.assertTrue(e.overlaps(game, game["obstacles"][0]))
            game["height"] = 40
            self.assertFalse(e.overlaps(game, game["obstacles"][0]))
        game = hazard("wave")
        self.assertTrue(e.overlaps(game, game["obstacles"][0]))
        e.control(game, "DUCK")
        self.assertFalse(e.overlaps(game, game["obstacles"][0]))

    def test_barrier_blocks_heat_but_not_tunneling_or_waves(self):
        game = hazard("heat", barrier=True)
        e.tick(game, 1/120)
        self.assertEqual(game["lives"], 3)
        self.assertFalse(game["barrier"])
        for kind in ["tunnel", "wave"]:
            game = hazard(kind, barrier=True)
            e.tick(game, 1/120)
            self.assertEqual(game["lives"], 2)
            self.assertTrue(game["barrier"])

    def test_cooling_reduces_heat_without_slowing_time_or_portals(self):
        game = hazard("heat", cooling=True)
        e.tick(game, .05)
        self.assertEqual(game["lives"], 3)
        self.assertAlmostEqual(game["distance"], e.SPEED*.05 + .5*e.ACCELERATION*.05**2)
        game = hazard("tunnel", cooling=True)
        e.tick(game, .05)
        self.assertEqual(game["lives"], 2)

    def test_pickups_are_automatic_and_spin_bonus_adds_no_shield(self):
        for kind in ["axes", "cool", "spin"]:
            game = running()
            game["obstacles"] = []
            game["pickups"] = [{"x": 1, "kind": kind, "collected": False}]
            e.tick(game, .05)
            self.assertTrue(game["pickups"][0]["collected"])
            self.assertEqual(game["barrier"], kind == "axes")
            self.assertEqual(game["cool"] > 0, kind == "cool")
            self.assertEqual(game["bonus"], 150 if kind == "spin" else 50)
            e.tick(game, .05)
            self.assertEqual(game["bonus"], 150 if kind == "spin" else 50)

    def test_whole_round_is_winnable_at_three_frame_rates(self):
        for dt in [1/120, 1/60, 1/30]:
            with self.subTest(dt=dt):
                game = route(dt)
                self.assertEqual(game["status"], "won")
                self.assertEqual(game["lives"], 3)
                self.assertEqual(game["elapsed"], 45)
                self.assertEqual(game["cleared"], len(e.TRACK))
                self.assertTrue(all(p["collected"] for p in game["pickups"]))

    def test_loss_and_restart_reset_pickups_and_score(self):
        game = running()
        for _ in range(6000):
            e.tick(game, 1/120)
        self.assertEqual(game["status"], "lost")
        self.assertEqual(game["lives"], 0)
        e.control(game, "PLAY")
        self.assertEqual(game["lives"], 3)
        self.assertEqual(e.view(game)["score"], 0)
        self.assertFalse(any(p["collected"] for p in game["pickups"]))
        self.assertFalse(e.control(game, "SHIELD"))
        self.assertFalse(e.control(game, "COOL"))


if __name__ == "__main__":
    unittest.main()
