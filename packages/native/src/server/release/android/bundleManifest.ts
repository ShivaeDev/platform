import { Option } from "effect";

interface Field {
	readonly content: Uint8Array;
	readonly number: number;
}

interface Element {
	readonly attributes: ReadonlyMap<string, string>;
	readonly children: readonly Element[];
	readonly name: string;
}

const VARINT = 0;
const FIXED_64 = 1;
const LENGTH_DELIMITED = 2;
const FIXED_32 = 5;

function readVarint(message: Uint8Array, start: number): { readonly next: number; readonly value: number } {
	let value = 0;
	let next = start;
	for (let scale = 1; next < message.length; scale *= 128) {
		const byte = message[next] ?? 0;
		next += 1;
		value += (byte & 127) * scale;
		if (byte < 128) {
			break;
		}
	}
	return { next, value };
}

function sizeOf(wireType: number, message: Uint8Array, start: number): { readonly next: number; readonly size: number } {
	if (wireType === LENGTH_DELIMITED) {
		const { next, value } = readVarint(message, start);
		return { next, size: value };
	}
	if (wireType === VARINT) {
		return { next: start, size: readVarint(message, start).next - start };
	}
	const fixed = new Map([
		[FIXED_32, 4],
		[FIXED_64, 8],
	]);
	return { next: start, size: fixed.get(wireType) ?? message.length };
}

// The fields of a protobuf message, each with its raw content.
function fieldsOf(message: Uint8Array): readonly Field[] {
	const fields: Field[] = [];
	for (let position = 0; position < message.length; ) {
		const tag = readVarint(message, position);
		const { next, size } = sizeOf(tag.value % 8, message, tag.next);
		fields.push({ content: message.subarray(next, next + size), number: Math.floor(tag.value / 8) });
		position = next + size;
	}
	return fields;
}

function textOf(fields: readonly Field[], number: number): string {
	return new TextDecoder().decode(fields.find((field) => field.number === number)?.content);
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
	readonly debuggable: boolean;
	readonly id: string;
	readonly permissions: readonly string[];
	readonly version: string;
}

export function bundleManifest(content: Uint8Array): Option.Option<BundleManifest> {
	const [manifest] = elementsOf([{ content, number: 1 }]);
	if (manifest?.name !== "manifest") {
		return Option.none();
	}
	const { attributes, children } = manifest;
	return Option.some({
		build: attributes.get("versionCode") ?? "",
		debuggable: children.some((child) => child.name === "application" && child.attributes.get("debuggable") === "true"),
		id: attributes.get("package") ?? "",
		permissions: children.filter(({ name }) => name.startsWith("uses-permission")).map((child) => child.attributes.get("name") ?? ""),
		version: attributes.get("versionName") ?? "",
	});
}
