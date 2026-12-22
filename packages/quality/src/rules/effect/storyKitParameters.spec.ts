import { expect } from "@effect/vitest";
import { serviceParameters } from "#rules/effect/serviceParameters.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { ruleCases } from "#test/ruleCases.ts";
import { repositoryHas } from "#test/ruleStory.ts";
import { serviceKitDataFiles, serviceKitFiles, serviceKitResolves } from "#test/serviceKitFiles.ts";

const repository = ruleCases.repository(effectResolves());

ruleCases.it(
	"service parameters accepts story-kit engine callbacks beside a rejected runtime helper",
	[repository.case(serviceKitResolves(), repositoryHas(...serviceKitFiles))],
	function* ({ check }) {
		expect(yield* check(serviceParameters)).toStrictEqual([
			expect.objectContaining({ file: "src/application-story.ts", message: expect.stringContaining("Parameter store carries a service.") }),
			expect.objectContaining({ file: "src/application-story.ts", message: expect.stringContaining("Parameter store carries a service.") }),
		]);
	},
);

ruleCases.it("service parameters accepts plain data also used as kit state", [repository.has(...serviceKitDataFiles)], function* ({ check }) {
	expect(yield* check(serviceParameters)).toStrictEqual([]);
});
