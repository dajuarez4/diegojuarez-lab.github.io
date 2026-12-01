"""Runner physics, forgiving controls, collision bounds and winning routes."""
import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("runner_engine", ROOT / "engine.py")
e = importlib.util.module_from_spec(spec)
spec.loader.exec_module(e)


def run_route(cooled=False, dt=1/120):
    game = e.create_game()
    e.control(game, "PLAY")
    for _ in range(10000):
        state = e.view(game)
        if state["status"] != "running":
            return game
        if cooled and game["cool_cd"] <= 0:
            e.control(game, "COOL")
        if 0 < state["next_distance"] < 75:
            if state["next_kind"] == "heat" and state["height"] == 0:
                e.control(game, "JUMP")
            elif state["next_kind"] == "wave" and not state["ducking"]:
                e.control(game, "DUCK")
        e.tick(game, dt)
    return game


class RunnerTests(unittest.TestCase):
    def test_idle_does_not_advance(self):
        game = e.create_game()
        e.tick(game, 1)
        self.assertEqual(game["distance"], 0)
        self.assertFalse(e.control(game, "JUMP"))

    def test_jump_matches_ballistic_apex(self):
        game = e.create_game();e.control(game, "PLAY");e.control(game, "JUMP")
        for _ in range(75):e.tick(game, 1/120)
        self.assertAlmostEqual(game["height"], e.JUMP_SPEED**2/(2*e.GRAVITY), places=8)
        self.assertFalse(e.control(game, "JUMP"))
        for _ in range(80):e.tick(game, 1/120)
        self.assertEqual(game["height"], 0)

    def test_heat_and_wave_have_different_avoidance(self):
        game = e.create_game();game["distance"] = 330
        self.assertTrue(e.overlaps(game, game["obstacles"][0]))
        game["height"] = 25
        self.assertFalse(e.overlaps(game, game["obstacles"][0]))
        game["height"] = 0;game["distance"] = 660
        self.assertTrue(e.overlaps(game, game["obstacles"][1]))
        game["duck"] = 1
        self.assertFalse(e.overlaps(game, game["obstacles"][1]))

    def test_only_one_hit_per_obstacle(self):
        game = e.create_game();e.control(game, "PLAY");game["distance"] = 330
        for _ in range(70):e.tick(game, 1/120)
        self.assertEqual(game["lives"], 2)

    def test_shield_saves_one_bump(self):
        game = e.create_game();e.control(game, "PLAY");e.control(game, "SHIELD")
        game["distance"] = 330;e.tick(game, 1/120)
        self.assertEqual(game["lives"], 3)
        self.assertEqual(game["shield"], 0)
        self.assertFalse(e.control(game, "SHIELD"))

    def test_cool_slows_progress_and_recharges(self):
        game = e.create_game();e.control(game, "PLAY");game["obstacles"] = []
        e.control(game, "COOL");e.tick(game, .05)
        self.assertAlmostEqual(game["distance"], e.SPEED*.05*.55)
        self.assertFalse(e.control(game, "COOL"))
        for _ in range(970):e.tick(game, 1/120)
        self.assertTrue(e.control(game, "COOL"))

    def test_perfect_run_wins_at_multiple_frame_rates(self):
        for dt in [1/120, 1/60, 1/30]:
            with self.subTest(dt=dt):
                game = run_route(dt=dt)
                self.assertEqual(game["status"], "won")
                self.assertEqual(game["lives"], 3)
                self.assertLess(game["elapsed"], 24.1)

    def test_cooling_is_also_winnable(self):
        game = run_route(cooled=True)
        self.assertEqual(game["status"], "won")
        self.assertEqual(game["lives"], 3)
        self.assertGreater(game["elapsed"], 24)
        self.assertLess(game["elapsed"], 40)

    def test_no_controls_loses_and_again_is_fresh(self):
        game = e.create_game();e.control(game, "PLAY")
        for _ in range(1500):e.tick(game, 1/120)
        self.assertEqual(game["status"], "lost")
        e.control(game, "PLAY")
        self.assertEqual(game["lives"], 3)
        self.assertEqual(game["distance"], 0)
        self.assertFalse(any(x["resolved"] for x in game["obstacles"]))

    def test_new_games_do_not_share_mutable_obstacles(self):
        a,b = e.create_game(),e.create_game()
        a["obstacles"][0]["resolved"] = True
        self.assertFalse(b["obstacles"][0]["resolved"])

    def test_won_run_stays_won(self):
        game = run_route();before = json.dumps(game, sort_keys=True)
        self.assertFalse(e.control(game, "JUMP"));e.tick(game, .05)
        self.assertEqual(before, json.dumps(game, sort_keys=True))

    def test_large_or_negative_time_cannot_skip_the_track(self):
        game=e.create_game();e.control(game,"PLAY");e.tick(game,9999)
        self.assertAlmostEqual(game["distance"],e.SPEED*.05)
        e.tick(game,-99)
        self.assertAlmostEqual(game["distance"],e.SPEED*.05)


if __name__ == "__main__":
    unittest.main()
