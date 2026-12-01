// Transcrypt'ed from Python, 2026-12-01 09:42:02
import {AssertionError, AttributeError, BaseException, DeprecationWarning, Exception, IndexError, IterableError, KeyError, NotImplementedError, RuntimeWarning, StopIteration, UserWarning, ValueError, Warning, __JsIterator__, __PyIterator__, __Terminal__, __add__, __and__, __call__, __class__, __envir__, __eq__, __floordiv__, __ge__, __get__, __getcm__, __getitem__, __getslice__, __getsm__, __gt__, __i__, __iadd__, __iand__, __idiv__, __ijsmod__, __ilshift__, __imatmul__, __imod__, __imul__, __in__, __init__, __ior__, __ipow__, __irshift__, __isub__, __ixor__, __jsUsePyNext__, __jsmod__, __k__, __kwargtrans__, __le__, __lshift__, __lt__, __matmul__, __mergefields__, __mergekwargtrans__, __mod__, __mul__, __ne__, __neg__, __nest__, __or__, __pow__, __pragma__, __pyUseJsNext__, __rshift__, __setitem__, __setproperty__, __setslice__, __sort__, __specialattrib__, __sub__, __super__, __t__, __terminal__, __truediv__, __withblock__, __xor__, _sort, abs, all, any, assert, bin, bool, bytearray, bytes, callable, chr, delattr, dict, dir, divmod, filter, float, getattr, hasattr, hex, input, int, isinstance, issubclass, len, list, map, max, min, object, oct, ord, pow, print, property, py_TypeError, py_enumerate, py_iter, py_metatype, py_next, py_reversed, py_typeof, range, repr, round, set, setattr, sorted, str, sum, tuple, zip} from './org.transcrypt.__runtime__.js';
var __name__ = '__main__';
export var LEVELS = [dict ({'title': 'Turn the key', 'topic': 'Bit flip', 'target_name': '|1⟩', 'initial': [0.0, 0.0, 1.0], 'target': [0.0, 0.0, -(1.0)], 'actions': ['X'], 'budget': 1, 'optimal': 1, 'wait_required': false, 'superposed_wait': false, 'goal': 'Move the qubit from zero to one with a single pulse.', 'hint': 'The X operation exchanges |0⟩ and |1⟩. Tap Flip once.', 'lesson': 'A controlled operation changes the selected spin state. A magnetic moment alone does not give you that control.'}), dict ({'title': 'Find the balance', 'topic': 'Superposition', 'target_name': '|+⟩', 'initial': [0.0, 0.0, 1.0], 'target': [1.0, 0.0, 0.0], 'actions': ['H'], 'budget': 1, 'optimal': 1, 'wait_required': false, 'superposed_wait': false, 'goal': 'Create equal populations with a shared, well-defined phase.', 'hint': 'H prepares |+⟩ from |0⟩: equal probabilities and a definite relative phase.', 'lesson': 'A superposition has both populations and phase. Fifty-fifty probabilities alone do not establish coherence.'}), dict ({'title': 'The invisible change', 'topic': 'Relative phase', 'target_name': '|−⟩', 'initial': [1.0, 0.0, 0.0], 'target': [-(1.0), 0.0, 0.0], 'actions': ['H', 'Z'], 'budget': 2, 'optimal': 1, 'wait_required': false, 'superposed_wait': false, 'goal': 'Change plus into minus without changing the two populations.', 'hint': 'Z changes the relative phase by half a turn. The populations stay at fifty-fifty.', 'lesson': '|+⟩ and |−⟩ have the same probabilities in the zero/one basis, but different relative phases.'}), dict ({'title': 'Open the phase lock', 'topic': 'Interference', 'target_name': '|1⟩', 'initial': [0.0, 0.0, 1.0], 'target': [0.0, 0.0, -(1.0)], 'actions': ['H', 'Z'], 'budget': 5, 'optimal': 3, 'wait_required': false, 'superposed_wait': false, 'goal': 'Reach one using only superposition and phase operations.', 'hint': 'Try H, then Z, then H. The last H converts a phase difference into a different population.', 'lesson': 'Interference makes relative phase observable. H, Z, H has the same action as X on this qubit.'}), dict ({'title': 'Keep the clocks together', 'topic': 'Coherence', 'target_name': '|+⟩', 'initial': [1.0, 0.0, 0.0], 'target': [1.0, 0.0, 0.0], 'actions': ['ISOLATE', 'WAIT'], 'budget': 2, 'optimal': 2, 'wait_required': true, 'superposed_wait': true, 'goal': 'Keep the plus state through one encounter with environmental noise.', 'hint': 'Isolate before you wait. Protection reduces future phase loss; it does not repair phase information already lost.', 'lesson': 'Dephasing can reduce coherence while leaving both populations unchanged. Here, isolation preserves 96% of the initial transverse coherence.'}), dict ({'title': 'The molecular quantum lock', 'topic': 'Final challenge', 'target_name': '|1⟩', 'initial': [0.0, 0.0, 1.0], 'target': [0.0, 0.0, -(1.0)], 'actions': ['H', 'Z', 'ISOLATE', 'WAIT'], 'budget': 8, 'optimal': 5, 'wait_required': true, 'superposed_wait': true, 'goal': 'Prepare a superposition, protect it through noise, then use its phase to finish in one.', 'hint': 'One solution is H, Z, Isolate, Wait, H. Your state must be coherent when it enters the noise step.', 'lesson': 'Chemistry can provide a useful pair of states. Preparation, phase control, protection and readout make quantum information useful.'})];
export var ACTION_LABELS = dict ({'X': 'Flip', 'H': 'Superpose', 'Z': 'Change phase', 'ISOLATE': 'Isolate', 'WAIT': 'Wait'});
export var THRESHOLD = 0.95;
export var create_game = function (level) {
	if (typeof level == 'undefined' || (level != null && level.hasOwnProperty ("__kwargtrans__"))) {;
		var level = 0;
	};
	if (level < 0 || level >= len (LEVELS)) {
		var __except0__ = ValueError ('Choose a level from zero to five.');
		__except0__.__cause__ = null;
		throw __except0__;
	}
	return dict ({'level': level, 'r': list (LEVELS [level] ['initial']), 'history': [], 'isolated': false, 'waited': false, 'won': false, 'failed': false, 'message': 'Choose an operation to begin.'});
};
export var coherence = function (game) {
	var r = game ['r'];
	return Math.pow (r [0] * r [0] + r [1] * r [1], 0.5);
};
export var fidelity = function (game) {
	var r = game ['r'];
	var target = LEVELS [game ['level']] ['target'];
	return max (0.0, min (1.0, (((1.0 + r [0] * target [0]) + r [1] * target [1]) + r [2] * target [2]) / 2.0));
};
export var allowed = function (game, action) {
	var level = LEVELS [game ['level']];
	if (game ['won'] || game ['failed'] || !__in__ (action, level ['actions'])) {
		return false;
	}
	if (action == 'ISOLATE' && (game ['isolated'] || game ['waited'])) {
		return false;
	}
	if (action == 'WAIT') {
		if (game ['waited']) {
			return false;
		}
		if (level ['superposed_wait'] && coherence (game) < 0.9) {
			return false;
		}
	}
	return true;
};
export var act = function (game, action) {
	if (!(allowed (game, action))) {
		return false;
	}
	var __left0__ = game ['r'];
	var x = __left0__ [0];
	var y = __left0__ [1];
	var z = __left0__ [2];
	if (action == 'X') {
		game ['r'] = [x, -(y), -(z)];
		game ['message'] = 'X exchanged the zero and one populations.';
	}
	else if (action == 'H') {
		game ['r'] = [z, -(y), x];
		game ['message'] = 'H exchanged the roles of population difference and phase coherence.';
	}
	else if (action == 'Z') {
		game ['r'] = [-(x), -(y), z];
		game ['message'] = 'Z changed the relative phase. The populations did not change.';
	}
	else if (action == 'ISOLATE') {
		game ['isolated'] = true;
		game ['message'] = 'Isolation is ready. It reduces phase loss during the next noise step.';
	}
	else if (action == 'WAIT') {
		var factor = (game ['isolated'] ? 0.96 : 0.2);
		game ['r'] = [factor * x, factor * y, z];
		game ['waited'] = true;
		game ['message'] = 'Noise preserved the populations and reduced transverse coherence.';
	}
	game ['history'].append (action);
	var level = LEVELS [game ['level']];
	var requirements = !(level ['wait_required']) || game ['waited'];
	game ['won'] = requirements && fidelity (game) >= THRESHOLD - 1e-10;
	var has_action = false;
	for (var candidate of level ['actions']) {
		if (allowed (game, candidate)) {
			var has_action = true;
		}
	}
	game ['failed'] = !(game ['won']) && (len (game ['history']) >= level ['budget'] || !(has_action));
	if (game ['won']) {
		game ['message'] = 'Lock opened! ' + level ['lesson'];
	}
	else if (game ['failed']) {
		game ['message'] = 'The lock is still closed. Retry the level; the hint shows a winning route.';
	}
	return true;
};
export var view = function (game) {
	var level = LEVELS [game ['level']];
	var __left0__ = game ['r'];
	var x = __left0__ [0];
	var y = __left0__ [1];
	var z = __left0__ [2];
	var purity = (((1.0 + x * x) + y * y) + z * z) / 2.0;
	var label = 'Mixed state';
	if (purity > 1.0 - 1e-08) {
		if (z > 1.0 - 1e-08) {
			var label = '|0⟩';
		}
		else if (z < -(1.0) + 1e-08) {
			var label = '|1⟩';
		}
		else if (x > 1.0 - 1e-08) {
			var label = '|+⟩';
		}
		else if (x < -(1.0) + 1e-08) {
			var label = '|−⟩';
		}
		else {
			var label = 'Pure state';
		}
	}
	var stars = 0;
	if (game ['won']) {
		var stars = (len (game ['history']) <= level ['optimal'] ? 3 : (len (game ['history']) <= level ['optimal'] + 1 ? 2 : 1));
	}
	return dict ({'level': game ['level'], 'definition': level, 'r': list (game ['r']), 'p0': (1.0 + z) / 2.0, 'p1': (1.0 - z) / 2.0, 'coherence': coherence (game), 'purity': purity, 'fidelity': fidelity (game), 'label': label, 'stars': stars, 'won': game ['won'], 'failed': game ['failed'], 'moves': len (game ['history']), 'remaining': level ['budget'] - len (game ['history']), 'history': list (game ['history']), 'isolated': game ['isolated'], 'waited': game ['waited'], 'message': game ['message'], 'available': (function () {
		var __accu0__ = [];
		for (var action of level ['actions']) {
			if (allowed (game, action)) {
				__accu0__.append (action);
			}
		}
		return __accu0__;
	}) (), 'density': [[[(1.0 + z) / 2.0, 0.0], [x / 2.0, -(y) / 2.0]], [[x / 2.0, y / 2.0], [(1.0 - z) / 2.0, 0.0]]]});
};

//# sourceMappingURL=engine.map