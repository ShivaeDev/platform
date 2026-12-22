import { expect, it } from "vitest";
import { dependencyEntry } from "#package-check/browserDependencies.ts";
import type { Package } from "#package-check/model.ts";

function workspacePackage(name: string, manifest: Partial<Package["manifest"]> = {}): Package {
	return { directory: `packages/${name}`, manifest: { name: `@shivaedev/${name}`, version: "0.0.0", ...manifest }, tarball: `${name}.tgz` };
}

it("a browser entry may import only what a package it installs with declares for browsers", () => {
	const errors = workspacePackage("errors");
	const quality = workspacePackage("quality");
	const owner = workspacePackage("platform", {
		dependencies: { "@shivaedev/errors": "workspace:*", "better-auth": "1.0.0" },
		devDependencies: { "@shivaedev/quality": "workspace:*" },
	});
	const declared = { "errors": ["./taxonomy.ts"], "quality": ["./rule.ts"] };
	const specifiers = ["@shivaedev/errors/taxonomy.ts", "@shivaedev/errors/redact.ts", "@shivaedev/quality/rule.ts", "better-auth/client"];
	expect(specifiers.map((specifier) => dependencyEntry(owner, [errors, quality, owner], declared, specifier))).toStrictEqual([
		errors,
		undefined,
		undefined,
		undefined,
	]);
});
