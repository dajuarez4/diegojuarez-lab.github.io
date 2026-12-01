"""Play the same Quantum Lock engine in a terminal: python3 play.py."""
from engine import LEVELS, ACTION_LABELS, create_game, act, view


def main():
    print("QUANTUM LOCK · Molecular Qubit Lab\nSix puzzles. Every lock has a solution.\n")
    for index, level in enumerate(LEVELS):
        game = create_game(index)
        print(f"\nLevel {index + 1}: {level['title']}\n{level['goal']}\nTarget: {level['target_name']}")
        while not game["won"]:
            state = view(game)
            print(f"\n{state['label']} | P(0)={state['p0']:.2f}, P(1)={state['p1']:.2f}, coherence={state['coherence']:.2f}")
            print(f"Moves left: {state['remaining']} | Available: {', '.join(state['available'])}")
            command = input("Operation, HINT, RETRY or QUIT: ").strip().upper()
            if command == "QUIT":
                return
            if command == "HINT":
                print(level["hint"])
            elif command == "RETRY":
                game = create_game(index)
            elif not act(game, command):
                print("That operation is unavailable. Try a listed operation or RETRY.")
            else:
                print(game["message"])
        print(f"Level cleared: {view(game)['stars']} stars!")
    print("\nALL LOCKS OPENED. You prepared, controlled and protected a model molecular qubit!")


if __name__ == "__main__":
    main()
