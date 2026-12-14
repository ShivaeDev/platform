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

// The manifest the way aapt2 puts it into an app bundle.
export function manifestBytes({ build, debuggable, id, permissions, version }: BundleManifest): Buffer {
	return element("manifest", [
		attribute("versionCode", build),
		attribute("versionName", version),
		attribute("package", id),
		...permissions.map((permission) => field(5, element("uses-permission", [attribute("name", permission)]))),
		field(5, element("application", debuggable ? [attribute("debuggable", "true")] : [])),
	]);
}
