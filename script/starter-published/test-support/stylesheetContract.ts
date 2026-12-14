import { join } from "node:path";
import { FileSystem } from "effect";
import { writeJson } from "#package-check/io.ts";
import { app } from "#starter-published/test-support/app.ts";

export const stylesheetContract = app.trait(
	"source",
	"the packed contract exports theme.css and gone.css but contains only theme.css",
	function* ({ root }) {
		const fs = yield* FileSystem.FileSystem;
		const source = join(root, "source");
		yield* writeJson(join(source, "package.json"), {
			exports: {
				"./gone.css": "./gone.css",
				"./operation.ts": { import: "./operation.js", types: "./operation.d.ts" },
				"./theme.css": "./theme.css",
			},
			name: "@shivaedev/contract",
			type: "module",
			version: "0.1.0",
		});
		yield* fs.writeFileString(join(source, "operation.d.ts"), "export declare const query: number;\n");
		yield* fs.writeFileString(join(source, "operation.js"), "export const query = 42;\n");
		yield* fs.writeFileString(join(source, "theme.css"), ":root { --accent: teal; }\n");
	},
);
