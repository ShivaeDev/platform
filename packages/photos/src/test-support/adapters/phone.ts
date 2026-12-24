import { GRADIENT_BYTES } from "#test/withExif.ts";

const JPEG = { type: "image/jpeg" };

// The document of a story draws nothing, so its canvas gives one photo whatever was drawn on it.
export function installCanvas() {
	const { getContext, toBlob } = HTMLCanvasElement.prototype;
	const { createImageBitmap } = globalThis;
	globalThis.createImageBitmap = () => Promise.resolve({ close: () => undefined, height: 4000, width: 3000 });
	Object.assign(HTMLCanvasElement.prototype, {
		getContext: () => ({ drawImage: () => undefined }),
		toBlob: (done: (made: Blob) => void) => done(new Blob([GRADIENT_BYTES], JPEG)),
	});
	return () => {
		globalThis.createImageBitmap = createImageBitmap;
		Object.assign(HTMLCanvasElement.prototype, { getContext, toBlob });
	};
}

export function pickPhotos(input: HTMLInputElement, count: number) {
	const files = Array.from({ length: count }, (_, at) => new File([GRADIENT_BYTES], `${at}.jpg`, JPEG));
	Object.defineProperty(input, "files", { configurable: true, value: files });
	input.dispatchEvent(new Event("change", { bubbles: true }));
}

// The person's connection: once it is lost, every photo on its way fails until it is back.
export function installConnection(transport: typeof globalThis.fetch) {
	const { fetch } = globalThis;
	const connection = { arrived: 0, askedFor: 0, lostAfter: Number.POSITIVE_INFINITY };
	globalThis.fetch = (input, init) => {
		if (init?.method === "POST" && String(input).endsWith("/_platform/photos")) {
			if (connection.arrived >= connection.lostAfter) {
				return Promise.reject(new TypeError("Failed to fetch"));
			}
			connection.arrived += 1;
		}
		if (String(input).includes("/_platform/photos/")) {
			connection.askedFor += 1;
		}
		return transport(input, init);
	};
	return {
		connection,
		restore: () => {
			globalThis.fetch = fetch;
		},
	};
}
