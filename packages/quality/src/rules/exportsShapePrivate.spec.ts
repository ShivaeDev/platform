import { expect } from "@effect/vitest";
import { manifestsExportsShape } from "#rules/manifestsExportsShape.ts";
import { exportsPackage, SOURCE_EXPORTS } from "#test/exportsPackage.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { exportsShapeMessage, exportsWorkspace, FILE_PATH_EXPORTS, LIBRARY_MANIFEST } from "#testing/packageExports.ts";

for (const file of ["package.json", LIBRARY_MANIFEST]) {
	for (const [name, exports] of [
		["source-only", SOURCE_EXPORTS],
		["extension-preserving source", { "./*": "./src/*" }],
		["source/types/dist", FILE_PATH_EXPORTS],
	] as const) {
		ruleStory.it(
			`manifests/exports-shape accepts private ${name} exports in ${file}`,
			[repositoryHas(exportsWorkspace, exportsPackage({ exports, private: true }, file))],
			function* ({ check }) {
				const findings = yield* check(manifestsExportsShape);

				expect(findings).toStrictEqual([]);
			},
		);
	}

	for (const fields of [{}, { private: false }]) {
		ruleStory.it(
			`manifests/exports-shape rejects published source-only exports with private ${JSON.stringify(fields)} in ${file}`,
			[repositoryHas(exportsWorkspace, exportsPackage(fields, file))],
			function* ({ check }) {
				const findings = yield* check(manifestsExportsShape);

				expect(findings).toStrictEqual([
					{ file, message: exportsShapeMessage('Export "./*.ts" does not preserve the module\'s file path.'), subject: "./*.ts" },
				]);
			},
		);
	}
}

const INVALID_PRIVATE_EXPORTS = [
	["a flattened source target", { "./*.ts": "./src/server/*.ts" }, "./*.ts", "does not preserve the module's file path"],
	["a module alias", { ...SOURCE_EXPORTS, "./server.ts": "./src/server/module.ts" }, "./server.ts", "does not preserve the module's file path"],
	["a second wildcard", { ...SOURCE_EXPORTS, "./server/*.ts": "./src/server/*.ts" }, "exports", "exactly one non-null wildcard"],
] as const;

for (const [name, exports, subject, reason] of INVALID_PRIVATE_EXPORTS) {
	ruleStory.it(
		`manifests/exports-shape rejects private ${name} and explains both accepted shapes`,
		[repositoryHas(exportsWorkspace, exportsPackage({ exports, private: true }, LIBRARY_MANIFEST))],
		function* ({ check }) {
			const findings = yield* check(manifestsExportsShape);

			expect(findings).toStrictEqual([{ file: LIBRARY_MANIFEST, message: expect.stringContaining(reason), subject }]);
			expect(findings[0]?.message).toContain('source "./src/*.ts", types "./dist/*.d.ts" and default "./dist/*.js"');
			expect(findings[0]?.message).toContain(
				'For a private package, mapping "./*.ts" directly to "./src/*.ts", or "./*" to "./src/*" to preserve both .ts and .tsx extensions, is also accepted.',
			);
		},
	);
}
