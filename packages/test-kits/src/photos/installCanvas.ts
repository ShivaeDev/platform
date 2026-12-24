// The document of a story decodes and draws nothing, so the chosen file comes out of the canvas as it went in. An empty file is one that no
// browser can read.
export function installCanvas() {
	const canvas = HTMLCanvasElement.prototype;
	const { getContext, toBlob } = canvas;
	const { createImageBitmap } = globalThis;
	const decoded = new WeakMap<object, Blob>();
	const drawn = new WeakMap<HTMLCanvasElement, Blob>();
	Object.assign(globalThis, {
		createImageBitmap: (file: Blob) => {
			if (file.size === 0) {
				return Promise.reject(new DOMException("The source image could not be decoded.", "InvalidStateError"));
			}
			const bitmap = { close: () => undefined, height: 4000, width: 3000 };
			decoded.set(bitmap, file);
			return Promise.resolve(bitmap);
		},
	});
	Object.assign(canvas, {
		getContext(this: HTMLCanvasElement) {
			return { drawImage: (bitmap: object) => drawn.set(this, decoded.get(bitmap) ?? new Blob()) };
		},
		toBlob(this: HTMLCanvasElement, done: (made: Blob | null) => void) {
			done(drawn.get(this) ?? null);
		},
	});
	return () => {
		Object.assign(globalThis, { createImageBitmap });
		Object.assign(canvas, { getContext, toBlob });
	};
}
