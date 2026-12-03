"""Two-control Molecule Run. Hazards and pickups are arcade metaphors.

Cooling and anisotropy protect against heat; waves and tunneling still need
an evasive move. A spin bonus gives points, not a barrier. No physical rates
or quantum states are calculated by these rules.
"""
SPEED = 100.0
ACCELERATION = 1.2
DURATION = 45.0
GRAVITY = 800.0
JUMP_SPEED = 500.0
FINISH = SPEED * DURATION + 0.5 * ACCELERATION * DURATION * DURATION
PLAYER_HALF_WIDTH = 13.0
TRACK = [(320.0, "heat"), (690.0, "wave"), (1080.0, "heat"),
         (1460.0, "tunnel"), (1850.0, "wave"), (2240.0, "heat"),
         (2620.0, "heat"), (3010.0, "tunnel"), (3400.0, "wave"),
         (3790.0, "heat"), (4180.0, "tunnel"), (4570.0, "wave"),
         (4970.0, "heat"), (5370.0, "tunnel")]
PICKUPS = [(850.0, "cool"), (1690.0, "axes"), (2050.0, "spin"),
           (2470.0, "axes"), (3230.0, "cool"), (4390.0, "axes")]


def create_game():
    return {
        "status": "ready", "distance": 0.0, "elapsed": 0.0, "lives": 3,
        "height": 0.0, "velocity": 0.0, "duck": 0.0,
        "barrier": False, "cool": 0.0, "bonus": 0,
        "invulnerable": 0.0, "flash": 0.0, "message": "Jump to start.",
        "message_time": 0.0, "cleared": 0,
        "obstacles": [{"x": item[0], "kind": item[1], "resolved": False,
                       "passed": False} for item in TRACK],
        "pickups": [{"x": item[0], "kind": item[1], "collected": False} for item in PICKUPS],
    }


def control(game, action):
    if action == "PLAY":
        fresh = create_game()
        for key in fresh.keys():
            game[key] = fresh[key]
        game["status"] = "running"
        return True
    if game["status"] != "running":
        return False
    if action == "JUMP" and game["height"] <= 0.000001:
        game["velocity"] = JUMP_SPEED
        game["duck"] = 0.0
    elif action == "DUCK":
        game["duck"] = 1.4
    else:
        return False
    return True


def overlaps(game, obstacle):
    half_width = 26.0 if obstacle["kind"] == "wave" else 18.0
    if abs(obstacle["x"] - game["distance"]) > PLAYER_HALF_WIDTH + half_width:
        return False
    bottom = game["height"]
    body_height = 18.0 if game["duck"] > 0 and bottom <= 0.001 else 42.0
    low = 30.0 if obstacle["kind"] == "wave" else 0.0
    high = 65.0 if obstacle["kind"] == "wave" else 30.0
    return bottom < high and bottom + body_height > low


def _collect(game, pickup):
    pickup["collected"] = True
    game["bonus"] += 50
    if pickup["kind"] == "cool":
        game["cool"] = 8.0
        game["message"] = "Cooling pickup: heat reduced."
    elif pickup["kind"] == "axes":
        game["barrier"] = True
        game["message"] = "Aligned axes: heat shield ready."
    else:
        game["bonus"] += 100
        game["message"] = "Bigger spin: +150 points, no extra shield."
    game["message_time"] = 2.3


def _step(game, dt):
    game["elapsed"] += dt
    for key in ["cool", "invulnerable", "flash", "message_time", "duck"]:
        game[key] = max(0.0, game[key] - dt)
    elapsed = game["elapsed"]
    game["distance"] = SPEED * elapsed + 0.5 * ACCELERATION * elapsed * elapsed
    if game["height"] > 0 or game["velocity"] > 0:
        game["height"] += game["velocity"] * dt - 0.5 * GRAVITY * dt * dt
        game["velocity"] -= GRAVITY * dt
        if game["height"] <= 0:
            game["height"] = 0.0
            game["velocity"] = 0.0
    for pickup in game["pickups"]:
        if not pickup["collected"] and abs(pickup["x"] - game["distance"]) < 27:
            _collect(game, pickup)
    for obstacle in game["obstacles"]:
        if not obstacle["resolved"] and overlaps(game, obstacle):
            obstacle["resolved"] = True
            if obstacle["kind"] == "heat" and game["cool"] > 0:
                game["message"] = "Cooling reduced the heat hazard."
            elif obstacle["kind"] == "heat" and game["barrier"]:
                game["barrier"] = False
                game["message"] = "Your anisotropy shield blocked the heat."
            elif game["invulnerable"] <= 0:
                game["lives"] -= 1
                game["invulnerable"] = 1.3
                game["flash"] = 0.35
                if obstacle["kind"] == "tunnel":
                    game["message"] = "Tunneling bypasses the shield. Jump!"
                elif obstacle["kind"] == "wave":
                    game["message"] = "Vibration wave! Duck underneath."
                else:
                    game["message"] = "Heat hit! Jump a little earlier."
                if game["lives"] <= 0:
                    game["status"] = "lost"
            game["message_time"] = 2.0
            if game["status"] == "lost":
                return
        if not obstacle["passed"] and obstacle["x"] + 45.0 < game["distance"]:
            obstacle["passed"] = True
            game["cleared"] += 1
    if game["elapsed"] >= DURATION - 0.0000001:
        game["elapsed"] = DURATION
        game["distance"] = FINISH
        game["status"] = "won"
        game["message"] = "Your molecule reached the finish!"


def tick(game, dt):
    """Bounded steps prevent skipped collisions and tab-switch time jumps."""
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
        if not obstacle["resolved"] and -44 < dx < next_distance:
            next_kind = obstacle["kind"]
            next_distance = dx
    suggested = ""
    hint = game["message"] if game["status"] == "lost" else "Jump heat and portals. Duck the waves."
    if game["status"] == "running":
        if next_distance < 95 and next_distance > -12:
            suggested = "DUCK" if next_kind == "wave" else "JUMP"
            hint = "DUCK the wave!" if next_kind == "wave" else "JUMP the portal!" if next_kind == "tunnel" else "JUMP the heat!"
        elif game["message_time"] > 0:
            hint = game["message"]
        elif next_distance < 250:
            hint = "Wave ahead: duck." if next_kind == "wave" else "Portal ahead: jump." if next_kind == "tunnel" else "Heat ahead: jump."
    return {
        "status": game["status"], "distance": game["distance"], "progress": game["distance"] / FINISH,
        "elapsed": game["elapsed"], "remaining": max(0, int(DURATION - game["elapsed"] + 0.99999)),
        "lives": game["lives"], "height": game["height"],
        "ducking": game["duck"] > 0 and game["height"] < 0.001,
        "shielding": game["barrier"], "cooling": game["cool"] > 0,
        "invulnerable": game["invulnerable"], "flash": game["flash"],
        "score": int(game["distance"] / 10) + game["bonus"] + 20 * game["cleared"],
        "hint": hint, "suggested": suggested, "next_kind": next_kind,
        "next_distance": next_distance, "cleared": game["cleared"],
        "obstacles": [{"x": item["x"], "kind": item["kind"], "resolved": item["resolved"]} for item in game["obstacles"]],
        "pickups": [{"x": item["x"], "kind": item["kind"], "collected": item["collected"]} for item in game["pickups"]],
    }
