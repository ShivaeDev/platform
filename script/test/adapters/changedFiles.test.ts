import { expect } from "vitest";
import { planning } from "#ci/test-support/planning.ts";

planning.it("a changed file selects the tests that open it, and a file that nobody listed is left to Vitest", [], ({ selectedFor }) => {
	expect(selectedFor("examples/starter/src/roles/Admin.ts")).toStrictEqual(["examples/starter", "packages/create-app"]);
	expect(selectedFor("examples/starter/.github/workflows/ci.yml")).toStrictEqual(["examples/starter", "packages/create-app"]);
	expect(selectedFor("packages/native/quality.fences.config.ts")).toStrictEqual([]);
	expect(selectedFor("pnpm-lock.yaml")).toBe("pnpm-lock.yaml");
	expect(selectedFor(".github/workflows/ci.yml")).toBe(".github/workflows/ci.yml");
});
