// Transcrypt'ed from Python, 2026-12-01 10:09:30
import {AssertionError, AttributeError, BaseException, DeprecationWarning, Exception, IndexError, IterableError, KeyError, NotImplementedError, RuntimeWarning, StopIteration, UserWarning, ValueError, Warning, __JsIterator__, __PyIterator__, __Terminal__, __add__, __and__, __call__, __class__, __envir__, __eq__, __floordiv__, __ge__, __get__, __getcm__, __getitem__, __getslice__, __getsm__, __gt__, __i__, __iadd__, __iand__, __idiv__, __ijsmod__, __ilshift__, __imatmul__, __imod__, __imul__, __in__, __init__, __ior__, __ipow__, __irshift__, __isub__, __ixor__, __jsUsePyNext__, __jsmod__, __k__, __kwargtrans__, __le__, __lshift__, __lt__, __matmul__, __mergefields__, __mergekwargtrans__, __mod__, __mul__, __ne__, __neg__, __nest__, __or__, __pow__, __pragma__, __pyUseJsNext__, __rshift__, __setitem__, __setproperty__, __setslice__, __sort__, __specialattrib__, __sub__, __super__, __t__, __terminal__, __truediv__, __withblock__, __xor__, _sort, abs, all, any, assert, bin, bool, bytearray, bytes, callable, chr, delattr, dict, dir, divmod, filter, float, getattr, hasattr, hex, input, int, isinstance, issubclass, len, list, map, max, min, object, oct, ord, pow, print, property, py_TypeError, py_enumerate, py_iter, py_metatype, py_next, py_reversed, py_typeof, range, repr, round, set, setattr, sorted, str, sum, tuple, zip} from './org.transcrypt.__runtime__.js';
var __name__ = '__main__';
export var SPEED = 110.0;
export var GRAVITY = 800.0;
export var JUMP_SPEED = 500.0;
export var FINISH = 2640.0;
export var PLAYER_HALF_WIDTH = 13.0;
export var TRACK = [tuple ([330.0, 'heat']), tuple ([660.0, 'wave']), tuple ([990.0, 'heat']), tuple ([1320.0, 'wave']), tuple ([1650.0, 'heat']), tuple ([1980.0, 'wave']), tuple ([2310.0, 'heat'])];
export var create_game = function () {
	return dict ({'status': 'ready', 'distance': 0.0, 'elapsed': 0.0, 'lives': 3, 'height': 0.0, 'velocity': 0.0, 'duck': 0.0, 'shield': 0.0, 'shield_cd': 0.0, 'cool': 0.0, 'cool_cd': 0.0, 'invulnerable': 0.0, 'flash': 0.0, 'message': 'Reach the flag to win.', 'message_time': 0.0, 'cleared': 0, 'obstacles': (function () {
		var __accu0__ = [];
		for (var item of TRACK) {
			__accu0__.append (dict ({'x': item [0], 'kind': item [1], 'resolved': false, 'passed': false}));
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
		game ['message'] = "Let's go!";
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
		game ['duck'] = 1.6;
	}
	else if (action == 'SHIELD' && game ['shield_cd'] <= 0) {
		game ['shield'] = 4.5;
		game ['shield_cd'] = 7.0;
		game ['message'] = 'One bump protected!';
		game ['message_time'] = 1.2;
	}
	else if (action == 'COOL' && game ['cool_cd'] <= 0) {
		game ['cool'] = 4.0;
		game ['cool_cd'] = 8.0;
		game ['message'] = 'Slow and steady.';
		game ['message_time'] = 1.4;
	}
	else {
		return false;
	}
	return true;
};
export var overlaps = function (game, obstacle) {
	var dx = abs (obstacle ['x'] - game ['distance']);
	var half_width = (obstacle ['kind'] == 'heat' ? 12.0 : 26.0);
	if (dx > PLAYER_HALF_WIDTH + half_width) {
		return false;
	}
	var bottom = game ['height'];
	var body_height = (game ['duck'] > 0 && bottom <= 0.001 ? 18.0 : 42.0);
	var low = (obstacle ['kind'] == 'heat' ? 0.0 : 30.0);
	var high = (obstacle ['kind'] == 'heat' ? 24.0 : 65.0);
	return bottom < high && bottom + body_height > low;
};
export var _step = function (game, dt) {
	game ['elapsed'] += dt;
	var world_dt = dt * (game ['cool'] > 0 ? 0.55 : 1.0);
	for (var key of ['shield', 'shield_cd', 'cool', 'cool_cd', 'invulnerable', 'flash', 'message_time']) {
		game [key] = max (0.0, game [key] - dt);
	}
	game ['duck'] = max (0.0, game ['duck'] - world_dt);
	game ['distance'] += SPEED * world_dt;
	if (game ['height'] > 0 || game ['velocity'] > 0) {
		game ['height'] += game ['velocity'] * world_dt - ((0.5 * GRAVITY) * world_dt) * world_dt;
		game ['velocity'] -= GRAVITY * world_dt;
		if (game ['height'] <= 0) {
			game ['height'] = 0.0;
			game ['velocity'] = 0.0;
		}
	}
	for (var obstacle of game ['obstacles']) {
		if (!(obstacle ['resolved']) && overlaps (game, obstacle)) {
			obstacle ['resolved'] = true;
			if (game ['shield'] > 0) {
				game ['shield'] = 0.0;
				game ['message'] = 'Shield saved you!';
				game ['message_time'] = 1.2;
			}
			else if (game ['invulnerable'] <= 0) {
				game ['lives']--;
				game ['invulnerable'] = 1.4;
				game ['flash'] = 0.35;
				game ['message'] = 'Still going!';
				game ['message_time'] = 1.0;
				if (game ['lives'] <= 0) {
					game ['status'] = 'lost';
					game ['message'] = "Try again — you've got this.";
					return ;
				}
			}
		}
		if (!(obstacle ['passed']) && obstacle ['x'] + 42.0 < game ['distance']) {
			obstacle ['passed'] = true;
			game ['cleared']++;
		}
	}
	if (game ['distance'] >= FINISH) {
		game ['distance'] = FINISH;
		game ['status'] = 'won';
		game ['message'] = 'Your molecule made it!';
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
		if (!(obstacle ['resolved']) && dx > -(39.0) && dx < next_distance) {
			var next_kind = obstacle ['kind'];
			var next_distance = dx;
		}
	}
	var hint = 'Jump over heat. Duck under waves.';
	var suggested = '';
	if (game ['status'] == 'running') {
		if (game ['message_time'] > 0) {
			var hint = game ['message'];
		}
		else if (next_distance < 90 && next_distance > -(8)) {
			var hint = (next_kind == 'heat' ? 'Tap JUMP!' : 'Tap DUCK!');
		}
		else if (next_distance < 250) {
			var hint = (next_kind == 'heat' ? 'Heat ahead…' : 'A wave is coming…');
		}
		if (next_distance < 90 && next_distance > -(8)) {
			var suggested = (next_kind == 'heat' ? 'JUMP' : 'DUCK');
		}
	}
	return dict ({'status': game ['status'], 'distance': game ['distance'], 'progress': game ['distance'] / FINISH, 'elapsed': game ['elapsed'], 'lives': game ['lives'], 'height': game ['height'], 'ducking': game ['duck'] > 0 && game ['height'] < 0.001, 'shielding': game ['shield'] > 0, 'cooling': game ['cool'] > 0, 'shield_cd': game ['shield_cd'], 'cool_cd': game ['cool_cd'], 'invulnerable': game ['invulnerable'], 'flash': game ['flash'], 'hint': hint, 'suggested': suggested, 'next_kind': next_kind, 'next_distance': next_distance, 'cleared': game ['cleared'], 'obstacles': (function () {
		var __accu0__ = [];
		for (var item of game ['obstacles']) {
			__accu0__.append (dict ({'x': item ['x'], 'kind': item ['kind'], 'resolved': item ['resolved']}));
		}
		return __accu0__;
	}) ()});
};

//# sourceMappingURL=engine.map