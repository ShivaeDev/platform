import { Effect, Fiber } from "effect";

// False where the browser refuses: on a page without HTTPS, or when the person did not allow it. Safari forgets the press while a text is being
// made, so it gets the promise of it at once.
export function copyText<E>(text: Fiber.Fiber<string, E>) {
	return Effect.isSuccess(
		Effect.tryPromise(() => {
			const made = Effect.runPromise(Fiber.join(text));
			// Who made the text tells of its failure.
			made.catch(() => undefined);
			return navigator.clipboard.write([new ClipboardItem({ "text/plain": made })]);
		}),
	);
}
