"""Molecule Run: an easy runner, authored in Python for static browser hosting.

Heat, waves, shielding and cooling are game metaphors, not molecular dynamics.
"""
SPEED = 110.0
GRAVITY = 800.0
JUMP_SPEED = 500.0
FINISH = 2640.0
PLAYER_HALF_WIDTH = 13.0
TRACK = [(330.0, "heat"), (660.0, "wave"), (990.0, "heat"),
         (1320.0, "wave"), (1650.0, "heat"), (1980.0, "wave"), (2310.0, "heat")]


def create_game():
    return {
        "status": "ready", "distance": 0.0, "elapsed": 0.0, "lives": 3,
        "height": 0.0, "velocity": 0.0, "duck": 0.0,
        "shield": 0.0, "shield_cd": 0.0, "cool": 0.0, "cool_cd": 0.0,
        "invulnerable": 0.0, "flash": 0.0, "message": "Reach the flag to win.",
        "message_time": 0.0, "cleared": 0,
        "obstacles": [{"x": item[0], "kind": item[1], "resolved": False, "passed": False} for item in TRACK],
    }


def control(game, action):
    if action == "PLAY":
        fresh = create_game()
        for key in fresh.keys():
            game[key] = fresh[key]
        game["status"] = "running"
        game["message"] = "Let's go!"
        return True
    if game["status"] != "running":
        return False
    if action == "JUMP" and game["height"] <= 0.000001:
        game["velocity"] = JUMP_SPEED
        game["duck"] = 0.0
    elif action == "DUCK":
        game["duck"] = 1.6
    elif action == "SHIELD" and game["shield_cd"] <= 0:
        game["shield"] = 4.5
        game["shield_cd"] = 7.0
        game["message"] = "One bump protected!"
        game["message_time"] = 1.2
    elif action == "COOL" and game["cool_cd"] <= 0:
        game["cool"] = 4.0
        game["cool_cd"] = 8.0
        game["message"] = "Slow and steady."
        game["message_time"] = 1.4
    else:
        return False
    return True


def overlaps(game, obstacle):
    dx = abs(obstacle["x"] - game["distance"])
    half_width = 12.0 if obstacle["kind"] == "heat" else 26.0
    if dx > PLAYER_HALF_WIDTH + half_width:
        return False
    bottom = game["height"]
    body_height = 18.0 if game["duck"] > 0 and bottom <= 0.001 else 42.0
    low = 0.0 if obstacle["kind"] == "heat" else 30.0
    high = 24.0 if obstacle["kind"] == "heat" else 65.0
    return bottom < high and bottom + body_height > low


def _step(game, dt):
    game["elapsed"] += dt
    world_dt = dt * (0.55 if game["cool"] > 0 else 1.0)
    for key in ["shield", "shield_cd", "cool", "cool_cd", "invulnerable", "flash", "message_time"]:
        game[key] = max(0.0, game[key] - dt)
    game["duck"] = max(0.0, game["duck"] - world_dt)
    game["distance"] += SPEED * world_dt
    if game["height"] > 0 or game["velocity"] > 0:
        game["height"] += game["velocity"] * world_dt - 0.5 * GRAVITY * world_dt * world_dt
        game["velocity"] -= GRAVITY * world_dt
        if game["height"] <= 0:
            game["height"] = 0.0
            game["velocity"] = 0.0
    for obstacle in game["obstacles"]:
        if not obstacle["resolved"] and overlaps(game, obstacle):
            obstacle["resolved"] = True
            if game["shield"] > 0:
                game["shield"] = 0.0
                game["message"] = "Shield saved you!"
                game["message_time"] = 1.2
            elif game["invulnerable"] <= 0:
                game["lives"] -= 1
                game["invulnerable"] = 1.4
                game["flash"] = 0.35
                game["message"] = "Still going!"
                game["message_time"] = 1.0
                if game["lives"] <= 0:
                    game["status"] = "lost"
                    game["message"] = "Try again — you've got this."
                    return
        if not obstacle["passed"] and obstacle["x"] + 42.0 < game["distance"]:
            obstacle["passed"] = True
            game["cleared"] += 1
    if game["distance"] >= FINISH:
        game["distance"] = FINISH
        game["status"] = "won"
        game["message"] = "Your molecule made it!"


def tick(game, dt):
    """Bounded steps prevent collision tunnelling and tab-switch time jumps."""
    if game["status"] != "running" or dt <= 0:
        return
    remaining = min(0.05, dt)
    while remaining > 0.00000001 and game["status"] == "running":
        piece = min(1.0 / 120.0, remaining)
        _step(game, piece)
        remaining -= piece


def view(game):
    next_kind = ""
    next_distance = 10000.0
    for obstacle in game["obstacles"]:
        dx = obstacle["x"] - game["distance"]
        if not obstacle["resolved"] and dx > -39.0 and dx < next_distance:
            next_kind = obstacle["kind"]
            next_distance = dx
    hint = "Jump over heat. Duck under waves."
    suggested = ""
    if game["status"] == "running":
        if game["message_time"] > 0:
            hint = game["message"]
        elif next_distance < 90 and next_distance > -8:
            hint = "Tap JUMP!" if next_kind == "heat" else "Tap DUCK!"
        elif next_distance < 250:
            hint = "Heat ahead…" if next_kind == "heat" else "A wave is coming…"
        if next_distance < 90 and next_distance > -8:
            suggested = "JUMP" if next_kind == "heat" else "DUCK"
    return {
        "status": game["status"], "distance": game["distance"], "progress": game["distance"] / FINISH,
        "elapsed": game["elapsed"], "lives": game["lives"], "height": game["height"],
        "ducking": game["duck"] > 0 and game["height"] < 0.001,
        "shielding": game["shield"] > 0, "cooling": game["cool"] > 0,
        "shield_cd": game["shield_cd"], "cool_cd": game["cool_cd"],
        "invulnerable": game["invulnerable"], "flash": game["flash"],
        "hint": hint, "suggested": suggested, "next_kind": next_kind,
        "next_distance": next_distance, "cleared": game["cleared"],
        "obstacles": [{"x": item["x"], "kind": item["kind"], "resolved": item["resolved"]} for item in game["obstacles"]],
    }
