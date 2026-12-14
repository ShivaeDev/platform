import { crc32, deflateSync } from "node:zlib";

export interface Picture {
	// With an alpha channel the square is drawn on a transparent ground, without one on a dark ground.
	readonly alpha: boolean;
	readonly size?: number;
}

function chunk(type: string, data: Buffer): Buffer {
	const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
	const framed = Buffer.alloc(body.length + 8);
	framed.writeUInt32BE(data.length, 0);
	body.copy(framed, 4);
	framed.writeUInt32BE(crc32(body), body.length + 4);
	return framed;
}

// A green square in the middle 60% of a square picture.
export function png({ alpha, size = 1024 }: Picture): Buffer {
	const ground = alpha ? [0, 0, 0, 0] : [13, 17, 23];
	const square = alpha ? [74, 222, 128, 255] : [74, 222, 128];
	const pixels = Array.from({ length: size }, (_, position) => position >= size * 0.2 && position < size * 0.8);
	const outer = Buffer.from([0, ...pixels.flatMap(() => ground)]);
	const inner = Buffer.from([0, ...pixels.flatMap((inside) => (inside ? square : ground))]);
	const header = Buffer.alloc(13);
	header.writeUInt32BE(size, 0);
	header.writeUInt32BE(size, 4);
	header.set([8, alpha ? 6 : 2], 8);
	return Buffer.concat([
		Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
		chunk("IHDR", header),
		chunk("IDAT", deflateSync(Buffer.concat(pixels.map((inside) => (inside ? inner : outer))))),
		chunk("IEND", Buffer.alloc(0)),
	]);
}
