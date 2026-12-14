import { escapeXml } from "#projects/escapeXml.ts";

export type PlistValue = PlistDict | boolean | string | readonly PlistValue[];

export interface PlistDict {
	readonly [key: string]: PlistValue;
}

function isList(value: PlistValue): value is readonly PlistValue[] {
	return Array.isArray(value);
}

function rendered(value: PlistValue, indent: string): string {
	const inner = `${indent}\t`;
	if (typeof value === "boolean") {
		return `${indent}${value ? "<true/>" : "<false/>"}`;
	}
	if (typeof value === "string") {
		return `${indent}<string>${escapeXml(value)}</string>`;
	}
	if (isList(value)) {
		return value.length === 0
			? `${indent}<array/>`
			: [`${indent}<array>`, ...value.map((item) => rendered(item, inner)), `${indent}</array>`].join("\n");
	}
	const entries = Object.entries(value).map(([key, item]) => `${inner}<key>${escapeXml(key)}</key>\n${rendered(item, inner)}`);
	return [`${indent}<dict>`, ...entries, `${indent}</dict>`].join("\n");
}

export function plist(root: PlistDict): string {
	return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
${rendered(root, "")}
</plist>
`;
}
