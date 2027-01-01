import { expect } from "vitest";
import { importsManifest } from "#rules/imports/manifest.ts";
import { repositoryLinks, repositoryShows, ruleStory } from "#test/ruleStory.ts";

const SHOP = {
	"apps/web/node_modules/@shivaedev/kit/package.json":
		'{ "name": "@shivaedev/kit", "companions": { "./BarcodeScanner.ts": ["zxing-wasm"], "./Editor.ts": ["react"] } }',
	"apps/web/node_modules/@shivaedev/platform/package.json":
		'{ "name": "@shivaedev/platform", "dependencies": { "@shivaedev/admin": "2.0.0", "@shivaedev/kit": "1.0.0" } }',
	"apps/web/node_modules/@shivaedev/test-story/package.json":
		'{ "name": "@shivaedev/test-story", "dependencies": { "@shivaedev/test-sql": "1.0.0" } }',
	"apps/web/package.json":
		'{ "name": "@shop/web", "private": true, "dependencies": { "@shivaedev/platform": "1.0.0" }, "devDependencies": { "@shivaedev/test-story": "1.0.0", "@shop/ui": "workspace:*", "react": "19.0.0" }, "imports": { "#auth": "better-auth" } }',
	"apps/web/src/pages.spec.ts": `import { story } from "@shivaedev/test-sql/story.ts";
import { Button } from "@shop/ui/Button.ts";

export const pages = [story, Button];
`,
	"apps/web/src/pages.ts": `import { users } from "@shivaedev/admin/users.ts";
import { BarcodeScanner } from "@shivaedev/kit/BarcodeScanner.ts"; // reported: Needs "zxing-wasm" beside it: pnpm add zxing-wasm
import { Editor } from "@shivaedev/kit/Editor.ts";
import { story } from "@shivaedev/test-sql/story.ts"; // reported
import { useState } from "react";
import { Button } from "@shop/ui/Button.ts"; // reported
import { signIn } from "#auth";
import { save } from "#save.ts";

export const pages = [users, BarcodeScanner, Editor, story, useState, Button, signIn, save];
`,
	"node_modules/@shivaedev/platform/package.json": '{ "name": "@shivaedev/platform", "dependencies": { "@shivaedev/sql": "1.0.0" } }',
	"node_modules/@shivaedev/test-story/package.json": '{ "name": "@shivaedev/test-story", "dependencies": { "@shivaedev/test-sql": "1.0.0" } }',
	"node_modules/better-auth/index.js": "export const signIn = 1;\n",
	"node_modules/better-auth/package.json": '{ "name": "better-auth", "exports": "./index.js" }',
	"package.json":
		'{ "name": "shop", "private": true, "workspaces": ["./apps/*", "packages/*/", "!./packages/archive/"], "devDependencies": { "@shivaedev/quality": "1.0.0" } }',
	"packages/archive/package.json": '{ "name": "@shop/archive" }',
	"packages/archive/src/old.ts": `import { Effect } from "effect"; // reported: Imports package "effect" without declaring it in package.json.

export const old = Effect;
`,
	"packages/jobs/package.json": '{ "name": "@shop/jobs", "private": true }',
	"packages/jobs/src/nightly.spec.ts": `import { story } from "@shivaedev/test-sql/story.ts"; // reported: Imports package "@shivaedev/test-sql" without declaring it in packages/jobs/package.json. Add it to dependencies, peerDependencies or optionalDependencies, or remove the import. An application can instead add "@shivaedev/test-story" to devDependencies, which brings it. devDependencies are enough for this import.

export const nightly = story;
`,
	"packages/jobs/src/nightly.ts": `import { repository } from "@shivaedev/sql/repository.ts"; // reported: Imports package "@shivaedev/sql" without declaring it in packages/jobs/package.json. Add it to dependencies, peerDependencies or optionalDependencies, or remove the import. An application can instead add "@shivaedev/platform" to dependencies, which brings it. devDependencies are only available to tests, test support and tooling.
import { story } from "@shivaedev/test-sql/story.ts"; // reported: Imports package "@shivaedev/test-sql" without declaring it in packages/jobs/package.json. Add it to dependencies, peerDependencies or optionalDependencies, or remove the import. devDependencies are only

export const nightly = [repository, story];
`,
	"packages/mail/package.json": '{ "name": "@shop/mail", "private": true, "devDependencies": { "@shivaedev/test-story": "1.0.0" } }',
	"packages/mail/src/letters.spec.ts": `import { story } from "@shivaedev/test-sql/story.ts"; // reported: Imports package "@shivaedev/test-sql" without declaring it in packages/mail/package.json. Add it to dependencies, peerDependencies or optionalDependencies, or remove the import. devDependencies are enough for this import.

export const letters = story;
`,
	"packages/ui/package.json":
		'{ "name": "@shop/ui", "exports": { "./*": "./src/*" }, "dependencies": { "@types/json-schema": "7.0.0", "clsx": "2.0.0" }, "peerDependencies": { "react": "19.0.0" }, "devDependencies": { "@shivaedev/test-story": "1.0.0", "@types/geojson": "7946.0.0", "@types/mapbox__point-geometry": "0.1.4", "sharp": "1.0.0" } }',
	"packages/ui/script/icons.ts": `import sharp from "sharp";
import { optimize } from "svgo"; // reported: Imports package "svgo" without declaring it in packages/ui/package.json. Add it to dependencies, peerDependencies or optionalDependencies, or remove the import. devDependencies are enough for this import.

export const icons = [sharp, optimize];
`,
	"packages/ui/src/Button.ts": `import { join } from "path";
import { readFile } from "node:fs/promises";
import type { Point } from "geojson";
import type { JSONSchema7 } from "json-schema";
import type { PointGeometry } from "@mapbox/point-geometry";
import { useState } from "react";
import { clsx } from "clsx/lite";
import sharp from "sharp"; // reported: Imports package "sharp" without declaring it in packages/ui/package.json. Add it to dependencies, peerDependencies or optionalDependencies, or remove the import. devDependencies are only available to tests, test support and tooling.
import { stock } from "@radix-ui/react-slot/stock.ts"; // reported: Imports package "@radix-ui/react-slot" without
import { table } from "@shivaedev/sql/table.ts"; // reported: Imports package "@shivaedev/sql" without declaring it in packages/ui/package.json. Add it to dependencies, peerDependencies or optionalDependencies, or remove the import. devDependencies are only available
import { sizes } from "./sizes.ts";
import { addSaveHook } from "host-shell";
import { Button as Own } from "@shop/ui/Button.ts";

export const Button = [join, readFile, useState, clsx, sharp, stock, table, sizes, addSaveHook, Own] satisfies readonly (JSONSchema7 | Point | PointGeometry)[];
`,
	"packages/ui/src/sizes.spec.ts": `import { story } from "@shivaedev/test-sql/story.ts"; // reported: Imports package "@shivaedev/test-sql" without declaring it in packages/ui/package.json. Add it to dependencies, peerDependencies or optionalDependencies, or remove the import. devDependencies are enough for this import.

export const checked = story;
`,
	"packages/ui/src/sizes.ts": "export const sizes = [];\n",
	"packages/ui/src/types.d.ts": `declare module "host-shell" {
	export const addSaveHook: () => void;
}
`,
	"quality.config.ts": `import { defineConfig } from "@shivaedev/quality/config.ts";
import { workspaces } from "manypkg"; // reported: Imports package "manypkg" without declaring it in package.json.

export default defineConfig(workspaces);
`,
};

ruleStory.it(
	"a package imports only what its own package.json brings along",
	[
		repositoryShows(SHOP),
		repositoryLinks("apps/web/node_modules/@shop/ui", "../../../../packages/ui"),
		repositoryLinks("packages/ui/node_modules/@shop/ui", "../../../../packages/ui"),
	],
	function* ({ check, marked }) {
		yield* check(importsManifest);

		expect(yield* marked()).toStrictEqual(SHOP);
	},
);
