import { Effect, FileSystem, Path, Schema } from "effect";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";

const Lucide = Schema.Struct({
	__iconData: Schema.Struct({
		node: Schema.Array(Schema.Tuple([Schema.String, Schema.Record(Schema.String, Schema.String)])),
		size: Schema.Literal(24),
	}),
});
const COMPONENT = /const (?<name>\w+) = createLucideIcon/u;
// A Mac cannot keep `LetterSIcon.ts` beside `LettersIcon.ts`.
const SAME_FILE = "LetterS";

export const generate = defineScript(import.meta, {
	run: () =>
		Effect.gen(function* () {
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			const icons = yield* path.fromFileUrl(new URL("../esm/icons", import.meta.resolve("lucide-react")));
			const target = path.join(import.meta.dirname, "../src");
			const old = new Set((yield* fs.readDirectory(target)).filter((file) => file.endsWith("Icon.ts")));
			const modules = yield* Effect.forEach(
				(yield* fs.readDirectory(icons)).filter((file) => file.endsWith(".mjs")),
				(file) => moduleOf(path.join(icons, file)),
				{ concurrency: 32 },
			);
			const made = new Map(modules.filter((module) => module !== undefined).map(({ code, name }) => [`${name}.ts`, code]));
			yield* Effect.forEach(
				[...old].filter((file) => !made.has(file)),
				(file) => fs.remove(path.join(target, file)),
				{ concurrency: 32, discard: true },
			);
			// Another lint or test may be reading the icons, so a file that stays the same is not written again.
			yield* Effect.forEach(
				made,
				Effect.fnUntraced(function* ([file, code]) {
					const module = path.join(target, file);
					if (!old.has(file) || (yield* fs.readFileString(module)) !== code) {
						yield* fs.writeFileString(module, code);
					}
				}),
				{ concurrency: 32, discard: true },
			);
		}),
});

const moduleOf = Effect.fn("Icon.moduleOf")(function* (file: string) {
	const fs = yield* FileSystem.FileSystem;
	const component = COMPONENT.exec(yield* fs.readFileString(file))?.groups?.name;
	if (component === undefined || component === SAME_FILE) {
		return;
	}
	const { node } = (yield* Schema.decodeUnknownEffect(Lucide)(yield* Effect.promise(() => import(file)))).__iconData;
	const shapes = node.map(([tag, { key: _, ...attributes }]) => [tag, attributes]);
	const name = `${component}Icon`;
	return { code: `import { icon } from "./icon.ts";\n\nexport const ${name} = /* @__PURE__ */ icon(${JSON.stringify(shapes)});\n`, name };
});
