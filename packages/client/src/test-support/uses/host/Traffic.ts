import { Cause, Deferred, Effect } from "effect";

function clearEach(...kept: readonly { readonly clear: () => void }[]) {
	for (const each of kept) {
		each.clear();
	}
}

// What the fake host was asked and what gets in the way of its answers.
export class Traffic {
	readonly #asked: { readonly input: unknown; readonly name: string; readonly person: string | undefined }[] = [];
	readonly #broken = new Map<string, unknown>();
	readonly #held = new Map<string, Deferred.Deferred<void>>();
	readonly #late = new Map<string, Deferred.Deferred<void>>();
	readonly #unanswered = new Set<string>();

	clear() {
		this.#asked.length = 0;
		clearEach(this.#broken, this.#held, this.#late, this.#unanswered);
	}
	reaches<A>(name: string, input: unknown, answer: () => A, person?: string) {
		return Effect.suspend(() => {
			this.#asked.push({ input, name, person });
			const about = `${name} ${person === undefined ? JSON.stringify(input) : `for ${person}`}`;
			const waits = this.#held.get(about) ?? this.#held.get(name) ?? this.#late.get(name);
			this.#late.delete(name);
			return Effect.promise(() => Promise.resolve()).pipe(
				Effect.andThen(waits === undefined ? Effect.void : Deferred.await(waits)),
				Effect.flatMap(() => {
					const why = this.#broken.get(about) ?? this.#broken.get(name);
					if (why === undefined) {
						return Effect.sync(answer);
					}
					return Cause.isCause(why) ? Effect.failCause(why) : Effect.fail(why);
				}),
			);
		});
	}
	answers(name: string) {
		const waits = this.#held.get(`answer ${name}`);
		return waits === undefined ? Effect.void : Deferred.await(waits);
	}
	loses(name: string) {
		return this.#unanswered.delete(name);
	}

	readonly verbs = {
		// The change is on the screen before the command has its answer, which waits for `letsGo`.
		answersLate: (name: string) => this.verbs.holds(`answer ${name}`),
		askedAbout: (name: string) => Effect.sync(() => [...new Set(this.#asked.filter((each) => each.name === name).map(({ person }) => person))]),
		breaks: (name: string, error: unknown) => Effect.sync(() => this.#broken.set(name, error)),
		delaysNext: (name: string) =>
			Effect.map(Deferred.make<void>(), (waits) => {
				this.#late.set(name, waits);
				return Deferred.succeed(waits, undefined);
			}),
		got: (name: string) => Effect.sync(() => this.#asked.filter((each) => each.name === name).map(({ input }) => input)),
		holds: (name: string) => Effect.map(Deferred.make<void>(), (waits) => this.#held.set(name, waits)),
		letsGo: (name: string) =>
			Effect.suspend(() => {
				const waits = this.#held.get(name);
				this.#held.delete(name);
				return waits === undefined ? Effect.die(new Error(`The server does not hold ${name}`)) : Deferred.succeed(waits, undefined);
			}),
		losesNextAnswer: (name: string) => Effect.sync(() => this.#unanswered.add(name)),
		works: (name: string) => Effect.sync(() => this.#broken.delete(name)),
	};
}
