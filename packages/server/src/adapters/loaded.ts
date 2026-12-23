import { Effect } from "effect";

// Nobody handles a rejection here on purpose: Node then prints it itself, and only Node names the file and the line of a mistake in the app's code.
export function loaded<A>(module: () => Promise<A>) {
	return Effect.callback<A>((resume) => {
		void module().then((value) => {
			resume(Effect.succeed(value));
		});
	});
}
