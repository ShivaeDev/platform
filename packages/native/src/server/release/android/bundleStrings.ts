import { fieldsOf, textOf } from "#server/release/android/fieldsOf.ts";

function inside(content: Uint8Array, ...numbers: readonly number[]): readonly Uint8Array[] {
	const [number, ...rest] = numbers;
	if (number === undefined) {
		return [content];
	}
	return fieldsOf(content)
		.filter((field) => field.number === number)
		.flatMap((field) => inside(field.content, ...rest));
}

// The string resources of a bundle's base/resources.pb, by name, with a value for each configuration. The numbers are those of
// ResourceTable, Package, Type, Entry, ConfigValue, Value, Item and String in aapt2's Resources.proto.
export function bundleStrings(table: Uint8Array): ReadonlyMap<string, readonly string[]> {
	const types = inside(table, 2, 3).filter((type) => textOf(fieldsOf(type), 2) === "string");
	const entries = types.flatMap((type) => inside(type, 3));
	return new Map(entries.map((entry) => [textOf(fieldsOf(entry), 2), inside(entry, 6, 2, 4, 2).map((text) => textOf(fieldsOf(text), 1))]));
}
