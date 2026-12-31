const BYTES_PER_SECOND = 16_000;
const HEADER = 44;

// A silent recording of 16-bit PCM, or one that says it holds something else.
export function wav({ format = 1, seconds }: { readonly format?: number; readonly seconds: number }) {
	const length = seconds * BYTES_PER_SECOND;
	const file = Buffer.alloc(HEADER + length);
	file.write("RIFF", 0, "latin1");
	file.writeUInt32LE(HEADER - 8 + length, 4);
	file.write("WAVEfmt ", 8, "latin1");
	file.writeUInt32LE(16, 16);
	file.writeUInt16LE(format, 20);
	file.writeUInt16LE(1, 22);
	file.writeUInt32LE(BYTES_PER_SECOND / 2, 24);
	file.writeUInt32LE(BYTES_PER_SECOND, 28);
	file.writeUInt16LE(2, 32);
	file.writeUInt16LE(16, 34);
	file.write("data", 36, "latin1");
	file.writeUInt32LE(length, 40);
	return file;
}
