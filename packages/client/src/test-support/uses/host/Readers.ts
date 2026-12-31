import { Effect } from "effect";

// The queries that are open on the screens. Each reads again when something has changed.
export class Readers {
	readonly #open = new Set<() => void>();
	readonly #waiting = new Set<() => void>();
	#reading = 0;

	clear() {
		this.#reading = 0;
		this.#waiting.clear();
	}
	opens(again: () => void) {
		this.#open.add(again);
		return () => this.#open.delete(again);
	}
	readonly tell = () => {
		for (const again of Array.from(this.#open)) {
			again();
		}
	};
	counts<A, E>(read: Effect.Effect<A, E>) {
		return Effect.suspend(() => {
			this.#reading += 1;
			return Effect.onExit(read, () =>
				Effect.sync(() => {
					this.#reading -= 1;
					queueMicrotask(() => this.#look());
				}),
			);
		});
	}
	#look() {
		if (this.#reading === 0) {
			for (const resume of Array.from(this.#waiting)) {
				this.#waiting.delete(resume);
				resume();
			}
		}
	}
	// As `reflected` of a real client: once every query on the screen has read again since the command.
	readonly haveRead = Effect.andThen(
		Effect.yieldNow,
		Effect.callback<void>((resume) => {
			this.#waiting.add(() => resume(Effect.void));
			this.#look();
		}),
	);
}
