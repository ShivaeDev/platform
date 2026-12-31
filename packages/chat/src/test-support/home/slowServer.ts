import { Effect, Fiber, Scope } from "effect";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";
import { type Line, Post } from "#test/home/DanaPage.ts";

// What becomes of a message: it arrives, it is refused, or it arrives and the answer is lost on its way back.
export type Outcome = "arrives" | "arrives, the answer is lost" | "is refused";

// Takes a message with the same id once, as a server does. A request goes on when its page is gone.
export const slowServer = Effect.gen(function* () {
	const outside = yield* Scope.Scope;
	const lines: Line[] = [];
	const got: string[] = [];
	const waiting: (() => void)[] = [];
	const how: { isSlow: boolean; outcome: Outcome } = { isSlow: false, outcome: "arrives" };
	const takes = Effect.fnUntraced(function* ({ id, photos, text, to }: { id: string; photos: number; text: string; to: string }) {
		got.push(`${text}${photos > 0 ? ` with ${photos} photos` : ""}`);
		if (how.isSlow) {
			yield* Effect.callback<void>((go) => {
				waiting.push(() => go(Effect.void));
			});
		}
		if (how.outcome !== "is refused" && !lines.some((line) => line.id === id)) {
			lines.push({ from: "me", id, text, to });
		}
		return how.outcome === "arrives" ? null : yield* Effect.fail({ message: "It did not arrive" });
	});
	return {
		layer: Post.toLayer((line) => Effect.flatMap(Effect.forkIn(takes(line), outside), Fiber.join)),
		lines,
		verbs: {
			answers: () =>
				Effect.suspend(() => {
					how.isSlow = false;
					for (const go of waiting.splice(0)) {
						go();
					}
					return painted;
				}),
			arrived: () => lines.filter(({ from }) => from === "me").map(({ text }) => text),
			got: () => got,
			sentMessage: (outcome: Outcome) => {
				how.outcome = outcome;
			},
			serverIsSlow: () => {
				how.isSlow = true;
			},
		},
	};
});
