import { type Context, Effect, Fiber, type Scope } from "effect";
import type { FakeHttpHold } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { passes } from "@shivaedev/test-story/server/watchedClock.ts";
import { GitHub } from "#github/service.ts";
import { answered } from "#test/answered.ts";
import type { FakeRepository } from "#test/fakeRepository.ts";
import { PullRequest } from "#test/fixtures.ts";

type Run = <A, E>(effect: Effect.Effect<A, E, Context.Service.Identifier<typeof GitHub>>) => Effect.Effect<A, E>;

export function stallVerbs({ server }: FakeRepository, run: Run, failures: unknown[], tell: (line: string) => void) {
	let pending: Fiber.Fiber<unknown> | undefined;
	let silence: FakeHttpHold | undefined;
	return {
		githubGoesSilent: () =>
			Effect.gen(function* () {
				tell("GitHub receives the next pull request read and never answers it");
				silence = yield* server.hold("pull", { once: true });
			}),
		githubStallsBody: () =>
			Effect.gen(function* () {
				tell("GitHub sends the headers of pull request 1 and never sends its body");
				silence = yield* server.stall("pull", { params: { number: "1" } });
			}),
		requestTimeoutPasses: () =>
			Effect.gen(function* () {
				if (pending === undefined || silence === undefined) {
					return yield* Effect.die("Silence GitHub and start a read before its timeout passes");
				}
				yield* silence.waiting;
				tell("thirty seconds pass without an answer");
				return yield* passes("30 seconds", Fiber.join(pending));
			}),
		startReadingPull: (): Effect.Effect<void, never, Scope.Scope> =>
			Effect.gen(function* () {
				tell("the client starts reading pull request 1");
				pending = yield* answered(
					run(
						Effect.flatMap(GitHub, (service) => service.read("/repos/acme/widgets/pulls/1")).pipe(
							Effect.flatMap((response) => response.decode(PullRequest)),
						),
					),
					failures,
				).pipe(Effect.forkScoped);
			}),
	};
}
