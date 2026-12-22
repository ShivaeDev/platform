import { pathToFileURL } from "node:url";
import { Effect, Path, Predicate, Schema } from "effect";
import { schemaFieldKeys } from "@shivaedev/errors/schemaFieldScope.ts";
import { byText } from "#byText.ts";

type WireSchema = Schema.Top & { readonly DecodingServices: never; readonly EncodingServices: never };

// A generated schema's services are Effect's own codecs, which need none.
function isWireSchema(value: unknown): value is WireSchema {
	return Schema.isSchema(value);
}

export const exportOf = Effect.fn("BuildStory.exportOf")(function* (root: string, file: string, name: string) {
	const path = yield* Path.Path;
	const imported: unknown = yield* Effect.promise(() => import(pathToFileURL(path.join(root, file)).href));
	return Predicate.hasProperty(imported, name) ? imported[name] : undefined;
});

export const successSchema = Effect.fn("BuildStory.successSchema")(function* (root: string, module: string, operation: string) {
	const wire = yield* exportOf(root, `src/generated/modules/${module}/${module}.ts`, `${module}Wire`);
	const entry = Predicate.hasProperty(wire, operation) ? wire[operation] : undefined;
	const success = Predicate.hasProperty(entry, "success") ? entry.success : undefined;
	return isWireSchema(success) ? success : yield* Effect.die(new Error(`the generated ${module} wire has no success schema for ${operation}`));
});

// The fields of an operation's success that are marked sensitive, so a log or a report leaves them out.
export const marksOf = Effect.fn("BuildStory.marksOf")(function* (root: string, module: string, operation: string) {
	return [...schemaFieldKeys((yield* successSchema(root, module, operation)).ast, [])].toSorted(byText);
});
