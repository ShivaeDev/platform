import { Option } from "effect";
import type { LinkData } from "#projects/Part.ts";
import { type Field, fieldsOf, textOf } from "#server/release/android/fieldsOf.ts";

interface Element {
	readonly attributes: ReadonlyMap<string, string>;
	readonly children: readonly Element[];
	readonly name: string;
}

// The numbers are those of XmlNode, XmlElement and XmlAttribute in aapt2's Resources.proto, the format a bundle keeps its manifest in.
function elementsOf(nodes: readonly Field[]): readonly Element[] {
	return nodes
		.flatMap(({ content }) => fieldsOf(content).filter(({ number }) => number === 1))
		.map(({ content }) => {
			const element = fieldsOf(content);
			const attributes = element.filter(({ number }) => number === 4).map((attribute) => fieldsOf(attribute.content));
			return {
				attributes: new Map(attributes.map((attribute) => [textOf(attribute, 2), textOf(attribute, 3)])),
				children: elementsOf(element.filter(({ number }) => number === 5)),
				name: textOf(element, 3),
			};
		});
}

export interface BundleManifest {
	readonly build: string;
	// The services and receivers, by the names of their classes.
	readonly classes: readonly string[];
	readonly debuggable: boolean;
	readonly id: string;
	readonly links: readonly (readonly LinkData[])[];
	readonly permissions: readonly string[];
	readonly statements?: string;
	readonly version: string;
}

function descendants(element: Element): readonly Element[] {
	return element.children.flatMap((child) => [child, ...descendants(child)]);
}

export function bundleManifest(content: Uint8Array): Option.Option<BundleManifest> {
	const [manifest] = elementsOf([{ content, number: 1 }]);
	if (manifest?.name !== "manifest") {
		return Option.none();
	}
	const { attributes, children } = manifest;
	const all = descendants(manifest);
	const statements = all.find((each) => each.name === "meta-data" && each.attributes.get("name") === "asset_statements");
	return Option.some({
		build: attributes.get("versionCode") ?? "",
		classes: all.filter(({ name }) => name === "service" || name === "receiver").map((each) => each.attributes.get("name") ?? ""),
		debuggable: children.some((child) => child.name === "application" && child.attributes.get("debuggable") === "true"),
		id: attributes.get("package") ?? "",
		links: all
			.filter((each) => each.name === "intent-filter" && each.attributes.get("autoVerify") === "true")
			.map((filter) => filter.children.filter(({ name }) => name === "data").map((data) => Object.fromEntries(data.attributes))),
		permissions: children.filter(({ name }) => name.startsWith("uses-permission")).map((child) => child.attributes.get("name") ?? ""),
		...(statements === undefined ? {} : { statements: statements.attributes.get("resource") ?? "" }),
		version: attributes.get("versionName") ?? "",
	});
}
