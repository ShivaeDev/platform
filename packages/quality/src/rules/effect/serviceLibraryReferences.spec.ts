import { expect } from "@effect/vitest";
import { serviceParameters } from "#rules/effect/serviceParameters.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";

ruleStory.it(
	"service parameters accepts a plain library type that a library's own Reference holds, in a repository folder named after its package",
	[
		effectResolves(),
		repositoryHas(
			{ content: '{"name":"orders","private":true}', path: "orders/package.json" },
			{ content: '{"name":"limits","types":"index.d.ts"}', path: "orders/node_modules/limits/package.json" },
			{
				content: `import type { Context } from "effect";
export interface Limits { readonly max: number; }
export declare const DefaultLimits: Context.Reference<Limits>;`,
				path: "orders/node_modules/limits/index.d.ts",
			},
			{
				content: `import type { Limits } from "limits";
export function capped(limits: Limits, count: number) { return Math.min(limits.max, count); }`,
				path: "orders/src/capped.ts",
			},
		),
	],
	function* ({ check }) {
		const findings = yield* check(serviceParameters, undefined, "orders");

		expect(findings).toStrictEqual([]);
	},
);
