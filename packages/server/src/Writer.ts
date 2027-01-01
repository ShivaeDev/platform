const VARINT = 0;
const FIXED64 = 1;
const LENGTH = 2;
const FIXED32 = 5;

function hexBytes(hex: string): Uint8Array {
	const bytes = new Uint8Array(hex.length >> 1);
	for (let index = 0; index < bytes.length; index++) {
		bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
	}
	return bytes;
}

// Writes the protobuf wire format.
export class Writer {
	readonly chunks: number[] = [];

	finish(): Uint8Array {
		return Uint8Array.from(this.chunks);
	}

	varint(value: bigint) {
		let rest = BigInt.asUintN(64, value);
		while (rest >= 0x80n) {
			this.chunks.push(Number.parseInt((rest & 0x7fn).toString(), 10) | 0x80);
			rest >>= 7n;
		}
		this.chunks.push(Number(rest));
	}

	lengthDelimited(field: number, value: Uint8Array) {
		this.varint(BigInt((field << 3) | LENGTH));
		this.varint(BigInt(value.length));
		for (const byte of value) {
			this.chunks.push(byte);
		}
	}

	fixed64(field: number, value: string | number) {
		this.varint(BigInt((field << 3) | FIXED64));
		let rest = BigInt.asUintN(64, BigInt(value));
		for (let index = 0; index < 8; index++) {
			this.chunks.push(Number.parseInt((rest & 0xffn).toString(), 10));
			rest >>= 8n;
		}
	}

	fixed32(field: number, value: number | undefined) {
		if (value !== undefined) {
			this.varint(BigInt((field << 3) | FIXED32));
			let rest = value >>> 0;
			for (let index = 0; index < 4; index++) {
				this.chunks.push(rest & 0xff);
				rest >>>= 8;
			}
		}
	}

	double(field: number, value: number) {
		this.varint(BigInt((field << 3) | FIXED64));
		const view = new DataView(new ArrayBuffer(8));
		view.setFloat64(0, value, true);
		for (let index = 0; index < 8; index++) {
			this.chunks.push(view.getUint8(index));
		}
	}

	int(field: number, value: number | undefined) {
		if (value !== undefined && value !== 0) {
			this.varint(BigInt((field << 3) | VARINT));
			this.varint(BigInt(value));
		}
	}

	int64(field: number, value: string | number) {
		this.varint(BigInt((field << 3) | VARINT));
		this.varint(BigInt(value));
	}

	bool(field: number, value: boolean) {
		this.varint(BigInt((field << 3) | VARINT));
		this.varint(value ? 1n : 0n);
	}

	text(field: number, value: string | undefined) {
		if (value !== undefined && value !== "") {
			this.lengthDelimited(field, new TextEncoder().encode(value));
		}
	}

	id(field: number, hex: string | undefined) {
		if (hex !== undefined && hex !== "") {
			this.lengthDelimited(field, hexBytes(hex));
		}
	}

	bytes(field: number, value: Uint8Array) {
		this.lengthDelimited(field, value);
	}

	message(field: number, write: (writer: Writer) => void) {
		const inner = new Writer();
		write(inner);
		this.lengthDelimited(field, inner.finish());
	}
}
