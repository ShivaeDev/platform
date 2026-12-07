import { expect } from "@effect/vitest";
import { serviceModel } from "#rules/effect/serviceModel.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { lookupCacheFiles } from "#test/ownedServiceFiles.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { serviceResolves } from "#test/serviceModelFiles.ts";

for (const captured of [false, true]) {
	ruleStory.it(
		`service model ${captured ? "rejects a cache lookup over a service yielded at setup" : "accepts a cache whose lookup yields its services per lookup"}`,
		[effectResolves(), serviceResolves(), repositoryHas(...lookupCacheFiles(captured))],
		function* ({ check }) {
			const findings = yield* check(serviceModel);

			expect(findings).toStrictEqual(
				captured ? [expect.objectContaining({ message: expect.stringContaining("Initializer state carries a dependency.") })] : [],
			);
		},
	);
}
