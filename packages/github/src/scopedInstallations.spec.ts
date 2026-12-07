import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { manyInstallations } from "#test/manyInstallations.ts";

const reviewer = { permissions: { contents: "read", "pull_requests": "write" }, repositories: ["widgets"] } as const;
// Built by reversing entries because literal keys must stay sorted.
const reordered = Object.fromEntries(
	Object.entries({ ...reviewer, permissions: Object.fromEntries(Object.entries(reviewer.permissions).reverse()) }).reverse(),
);

manyInstallations.it(
	"a scoped installation client's requests carry a token narrowed to its permissions and repositories",
	[],
	function* ({ readScope }) {
		expect(yield* readScope(7, reviewer)).toStrictEqual(reviewer);
	},
);

manyInstallations.it(
	"one installation's full-access and scoped clients exchange separate tokens and keep their own scopes",
	[],
	function* ({ readScope, tokenExchanges }) {
		yield* readScope(7);

		yield* readScope(7, reviewer);

		yield* outcomes([
			["full-access token scope", () => readScope(7), {}],
			["scoped token scope", () => readScope(7, reviewer), reviewer],
			[
				"token exchanges",
				() => tokenExchanges(),
				[
					{ installation: 7, status: 201 },
					{ installation: 7, status: 201 },
				],
			],
		]);
	},
);

manyInstallations.it(
	"the same scope written in another order reuses the installation's scoped client and token",
	[],
	function* ({ readScope, tokenExchanges }) {
		yield* readScope(7, reviewer);

		yield* readScope(7, reordered);

		expect(yield* tokenExchanges()).toStrictEqual([{ installation: 7, status: 201 }]);
	},
);

manyInstallations.it(
	"a scoped token exchanged again after its hour-long lifetime keeps its scope",
	[],
	function* ({ readScope, timePasses, tokenExchanges }) {
		yield* readScope(7, reviewer);
		yield* timePasses(25);
		yield* readScope(7, reviewer);
		yield* timePasses(25);
		yield* readScope(7, reviewer);
		yield* timePasses(10);
		expect(yield* tokenExchanges()).toStrictEqual([{ installation: 7, status: 201 }]);

		const renewed = yield* readScope(7, reviewer);

		yield* outcomes([
			["renewed token scope", () => Effect.succeed(renewed), reviewer],
			[
				"token exchanges",
				() => tokenExchanges(),
				[
					{ installation: 7, status: 201 },
					{ installation: 7, status: 201 },
				],
			],
		]);
	},
);
