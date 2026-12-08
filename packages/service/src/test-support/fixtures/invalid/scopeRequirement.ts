import { Effect, Scope } from "effect";
import { defineService } from "#defineService.ts";

const requirements = [Scope.Scope] as const;

defineService({
	id: "@shivaedev/service/invalid/ScopeRequirement",
	initialize: Effect.void,
	methods: () => ({
		scoped: Effect.fn("InvalidScope.scoped")(function* (): Effect.fn.Return<void, never, Scope.Scope> {
			yield* Scope.Scope;
		}),
	}),
	requires: requirements,
});
