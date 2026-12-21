import type { BundleManifest } from "#server/release/android/bundleManifest.ts";

function varint(value: number): Buffer {
	return value < 128 ? Buffer.from([value]) : Buffer.concat([Buffer.from([(value % 128) + 128]), varint(Math.floor(value / 128))]);
}

function field(number: number, content: Buffer | string): Buffer {
	const bytes = Buffer.from(content);
	return Buffer.concat([varint(number * 8 + 2), varint(bytes.length), bytes]);
}

function attribute(name: string, value: string): Buffer {
	return field(4, Buffer.concat([field(1, "http://schemas.android.com/apk/res/android"), field(2, name), field(3, value)]));
}

function element(name: string, content: readonly Buffer[]): Buffer {
	// A node also says where in the text it stood, which is a message of plain numbers.
	const position = field(3, Buffer.from([8, 2, 16, 4]));
	return Buffer.concat([field(1, Buffer.concat([field(3, name), ...content])), position]);
}

function child(name: string, content: readonly Buffer[]): Buffer {
	return field(5, element(name, content));
}

// The manifest and the string resources the way aapt2 puts them into an app bundle.
export function manifestBytes({ build, classes, debuggable, id, links, permissions, statements, version }: BundleManifest): Buffer {
	const filters = links.map((data) =>
		child("intent-filter", [
			attribute("autoVerify", "true"),
			...data.map((each) =>
				child(
					"data",
					Object.entries(each).map(([name, value]) => attribute(name, value)),
				),
			),
		]),
	);
	return element("manifest", [
		attribute("versionCode", build),
		attribute("versionName", version),
		attribute("package", id),
		...permissions.map((permission) => child("uses-permission", [attribute("name", permission)])),
		child("application", [
			...(debuggable ? [attribute("debuggable", "true")] : []),
			...classes.map((name) => child("service", [attribute("name", name)])),
			child("activity", [attribute("name", ".MainActivity"), ...filters]),
			...(statements === undefined ? [] : [child("meta-data", [attribute("name", "asset_statements"), attribute("resource", statements)])]),
		]),
	]);
}

export function resourcesBytes(id: string, strings: Readonly<Record<string, string>>): Buffer {
	const entries = Object.entries(strings).map(([name, text]) =>
		field(3, Buffer.concat([field(2, name), field(6, field(2, field(4, field(2, field(1, text)))))])),
	);
	return field(2, Buffer.concat([field(2, id), field(3, Buffer.concat([field(2, "string"), ...entries]))]));
}
