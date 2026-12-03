// Transcrypt'ed from Python, 2026-12-03 01:53:39
import {AssertionError, AttributeError, BaseException, DeprecationWarning, Exception, IndexError, IterableError, KeyError, NotImplementedError, RuntimeWarning, StopIteration, UserWarning, ValueError, Warning, __JsIterator__, __PyIterator__, __Terminal__, __add__, __and__, __call__, __class__, __envir__, __eq__, __floordiv__, __ge__, __get__, __getcm__, __getitem__, __getslice__, __getsm__, __gt__, __i__, __iadd__, __iand__, __idiv__, __ijsmod__, __ilshift__, __imatmul__, __imod__, __imul__, __in__, __init__, __ior__, __ipow__, __irshift__, __isub__, __ixor__, __jsUsePyNext__, __jsmod__, __k__, __kwargtrans__, __le__, __lshift__, __lt__, __matmul__, __mergefields__, __mergekwargtrans__, __mod__, __mul__, __ne__, __neg__, __nest__, __or__, __pow__, __pragma__, __pyUseJsNext__, __rshift__, __setitem__, __setproperty__, __setslice__, __sort__, __specialattrib__, __sub__, __super__, __t__, __terminal__, __truediv__, __withblock__, __xor__, _sort, abs, all, any, assert, bin, bool, bytearray, bytes, callable, chr, delattr, dict, dir, divmod, filter, float, getattr, hasattr, hex, input, int, isinstance, issubclass, len, list, map, max, min, object, oct, ord, pow, print, property, py_TypeError, py_enumerate, py_iter, py_metatype, py_next, py_reversed, py_typeof, range, repr, round, set, setattr, sorted, str, sum, tuple, zip} from './org.transcrypt.__runtime__.js';
var __name__ = '__main__';
export var SPEED = 100.0;
export var ACCELERATION = 1.2;
export var DURATION = 45.0;
export var GRAVITY = 800.0;
export var JUMP_SPEED = 500.0;
export var FINISH = SPEED * DURATION + ((0.5 * ACCELERATION) * DURATION) * DURATION;
export var PLAYER_HALF_WIDTH = 13.0;
export var TRACK = [tuple ([320.0, 'heat']), tuple ([690.0, 'wave']), tuple ([1080.0, 'heat']), tuple ([1460.0, 'tunnel']), tuple ([1850.0, 'wave']), tuple ([2240.0, 'heat']), tuple ([2620.0, 'heat']), tuple ([3010.0, 'tunnel']), tuple ([3400.0, 'wave']), tuple ([3790.0, 'heat']), tuple ([4180.0, 'tunnel']), tuple ([4570.0, 'wave']), tuple ([4970.0, 'heat']), tuple ([5370.0, 'tunnel'])];
export var PICKUPS = [tuple ([850.0, 'cool']), tuple ([1690.0, 'axes']), tuple ([2050.0, 'spin']), tuple ([2470.0, 'axes']), tuple ([3230.0, 'cool']), tuple ([4390.0, 'axes'])];
export var create_game = function () {
	return dict ({'status': 'ready', 'distance': 0.0, 'elapsed': 0.0, 'lives': 3, 'height': 0.0, 'velocity': 0.0, 'duck': 0.0, 'barrier': false, 'cool': 0.0, 'bonus': 0, 'invulnerable': 0.0, 'flash': 0.0, 'message': 'Jump to start.', 'message_time': 0.0, 'cleared': 0, 'obstacles': (function () {
		var __accu0__ = [];
		for (var item of TRACK) {
			__accu0__.append (dict ({'x': item [0], 'kind': item [1], 'resolved': false, 'passed': false}));
		}
		return __accu0__;
	}) (), 'pickups': (function () {
		var __accu0__ = [];
		for (var item of PICKUPS) {
			__accu0__.append (dict ({'x': item [0], 'kind': item [1], 'collected': false}));
		}
		return __accu0__;
	}) ()});
};
export var control = function (game, action) {
	if (action == 'PLAY') {
		var fresh = create_game ();
		for (var key of fresh.py_keys ()) {
			game [key] = fresh [key];
		}
		game ['status'] = 'running';
		return true;
	}
	if (game ['status'] != 'running') {
		return false;
	}
	if (action == 'JUMP' && game ['height'] <= 1e-06) {
		game ['velocity'] = JUMP_SPEED;
		game ['duck'] = 0.0;
	}
	else if (action == 'DUCK') {
		game ['duck'] = 1.4;
	}
	else {
		return false;
	}
	return true;
};
export var overlaps = function (game, obstacle) {
	var half_width = (obstacle ['kind'] == 'wave' ? 26.0 : 18.0);
	if (abs (obstacle ['x'] - game ['distance']) > PLAYER_HALF_WIDTH + half_width) {
		return false;
	}
	var bottom = game ['height'];
	var body_height = (game ['duck'] > 0 && bottom <= 0.001 ? 18.0 : 42.0);
	var low = (obstacle ['kind'] == 'wave' ? 30.0 : 0.0);
	var high = (obstacle ['kind'] == 'wave' ? 65.0 : 30.0);
	return bottom < high && bottom + body_height > low;
};
export var _collect = function (game, pickup) {
	pickup ['collected'] = true;
	game ['bonus'] += 50;
	if (pickup ['kind'] == 'cool') {
		game ['cool'] = 8.0;
		game ['message'] = 'Cooling pickup: heat reduced.';
	}
	else if (pickup ['kind'] == 'axes') {
		game ['barrier'] = true;
		game ['message'] = 'Aligned axes: heat shield ready.';
	}
	else {
		game ['bonus'] += 100;
		game ['message'] = 'Bigger spin: +150 points, no extra shield.';
	}
	game ['message_time'] = 2.3;
};
export var _step = function (game, dt) {
	game ['elapsed'] += dt;
	for (var key of ['cool', 'invulnerable', 'flash', 'message_time', 'duck']) {
		game [key] = max (0.0, game [key] - dt);
	}
	var elapsed = game ['elapsed'];
	game ['distance'] = SPEED * elapsed + ((0.5 * ACCELERATION) * elapsed) * elapsed;
	if (game ['height'] > 0 || game ['velocity'] > 0) {
		game ['height'] += game ['velocity'] * dt - ((0.5 * GRAVITY) * dt) * dt;
		game ['velocity'] -= GRAVITY * dt;
		if (game ['height'] <= 0) {
			game ['height'] = 0.0;
			game ['velocity'] = 0.0;
		}
	}
	for (var pickup of game ['pickups']) {
		if (!(pickup ['collected']) && abs (pickup ['x'] - game ['distance']) < 27) {
			_collect (game, pickup);
		}
	}
	for (var obstacle of game ['obstacles']) {
		if (!(obstacle ['resolved']) && overlaps (game, obstacle)) {
			obstacle ['resolved'] = true;
			if (obstacle ['kind'] == 'heat' && game ['cool'] > 0) {
				game ['message'] = 'Cooling reduced the heat hazard.';
			}
			else if (obstacle ['kind'] == 'heat' && game ['barrier']) {
				game ['barrier'] = false;
				game ['message'] = 'Your anisotropy shield blocked the heat.';
			}
			else if (game ['invulnerable'] <= 0) {
				game ['lives']--;
				game ['invulnerable'] = 1.3;
				game ['flash'] = 0.35;
				if (obstacle ['kind'] == 'tunnel') {
					game ['message'] = 'Tunneling bypasses the shield. Jump!';
				}
				else if (obstacle ['kind'] == 'wave') {
					game ['message'] = 'Vibration wave! Duck underneath.';
				}
				else {
					game ['message'] = 'Heat hit! Jump a little earlier.';
				}
				if (game ['lives'] <= 0) {
					game ['status'] = 'lost';
				}
			}
			game ['message_time'] = 2.0;
			if (game ['status'] == 'lost') {
				return ;
			}
		}
		if (!(obstacle ['passed']) && obstacle ['x'] + 45.0 < game ['distance']) {
			obstacle ['passed'] = true;
			game ['cleared']++;
		}
	}
	if (game ['elapsed'] >= DURATION - 1e-07) {
		game ['elapsed'] = DURATION;
		game ['distance'] = FINISH;
		game ['status'] = 'won';
		game ['message'] = 'Your molecule reached the finish!';
	}
};
export var tick = function (game, dt) {
	if (game ['status'] != 'running' || dt <= 0) {
		return ;
	}
	var remaining = min (0.05, dt);
	while (remaining > 1e-08 && game ['status'] == 'running') {
		var piece = min (1.0 / 120.0, remaining);
		_step (game, piece);
		remaining -= piece;
	}
};
export var view = function (game) {
	var next_kind = '';
	var next_distance = 10000.0;
	for (var obstacle of game ['obstacles']) {
		var dx = obstacle ['x'] - game ['distance'];
		if (!(obstacle ['resolved']) && (-(44) < dx && dx < next_distance)) {
			var next_kind = obstacle ['kind'];
			var next_distance = dx;
		}
	}
	var suggested = '';
	var hint = (game ['status'] == 'lost' ? game ['message'] : 'Jump heat and portals. Duck the waves.');
	if (game ['status'] == 'running') {
		if (next_distance < 95 && next_distance > -(12)) {
			var suggested = (next_kind == 'wave' ? 'DUCK' : 'JUMP');
			var hint = (next_kind == 'wave' ? 'DUCK the wave!' : (next_kind == 'tunnel' ? 'JUMP the portal!' : 'JUMP the heat!'));
		}
		else if (game ['message_time'] > 0) {
			var hint = game ['message'];
		}
		else if (next_distance < 250) {
			var hint = (next_kind == 'wave' ? 'Wave ahead: duck.' : (next_kind == 'tunnel' ? 'Portal ahead: jump.' : 'Heat ahead: jump.'));
		}
	}
	return dict ({'status': game ['status'], 'distance': game ['distance'], 'progress': game ['distance'] / FINISH, 'elapsed': game ['elapsed'], 'remaining': max (0, int ((DURATION - game ['elapsed']) + 0.99999)), 'lives': game ['lives'], 'height': game ['height'], 'ducking': game ['duck'] > 0 && game ['height'] < 0.001, 'shielding': game ['barrier'], 'cooling': game ['cool'] > 0, 'invulnerable': game ['invulnerable'], 'flash': game ['flash'], 'score': (int (game ['distance'] / 10) + game ['bonus']) + 20 * game ['cleared'], 'hint': hint, 'suggested': suggested, 'next_kind': next_kind, 'next_distance': next_distance, 'cleared': game ['cleared'], 'obstacles': (function () {
		var __accu0__ = [];
		for (var item of game ['obstacles']) {
			__accu0__.append (dict ({'x': item ['x'], 'kind': item ['kind'], 'resolved': item ['resolved']}));
		}
		return __accu0__;
	}) (), 'pickups': (function () {
		var __accu0__ = [];
		for (var item of game ['pickups']) {
			__accu0__.append (dict ({'x': item ['x'], 'kind': item ['kind'], 'collected': item ['collected']}));
		}
		return __accu0__;
	}) ()});
};

//# sourceMappingURL=engine.map