export interface Field {
	readonly content: Uint8Array;
	readonly number: number;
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
export function fieldsOf(message: Uint8Array): readonly Field[] {
	const fields: Field[] = [];
	for (let position = 0; position < message.length; ) {
		const tag = readVarint(message, position);
		const { next, size } = sizeOf(tag.value % 8, message, tag.next);
		fields.push({ content: message.subarray(next, next + size), number: Math.floor(tag.value / 8) });
		position = next + size;
	}
	return fields;
}

export function textOf(fields: readonly Field[], number: number): string {
	return new TextDecoder().decode(fields.find((field) => field.number === number)?.content);
}
