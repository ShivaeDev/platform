import { Effect } from "effect";

const FORMATS = ["ean_13", "ean_8", "itf", "upc_a", "upc_e"];

// The browser's camera and its own reader of barcodes, which happy-dom has not. `sees` is what stands before the camera.
export const fakeCamera = Effect.gen(function* () {
	const now = { allowed: true, open: 0, opened: 0, sees: [""] };
	let stopLast: (() => void) | undefined;
	const devices = {
		enumerateDevices: () => Promise.resolve([]),
		getUserMedia: () => {
			if (!now.allowed) {
				return Promise.reject(new DOMException("Permission denied", "NotAllowedError"));
			}
			now.open += 1;
			now.opened += 1;
			let live = true;
			function stop() {
				now.open -= live ? 1 : 0;
				live = false;
			}
			stopLast = stop;
			const stream = Object.assign(new MediaStream(), { getTracks: () => [{ stop }], getVideoTracks: () => [] });
			return Promise.resolve(Object.defineProperty(stream, "active", { get: () => live }));
		},
	};
	class Detector {
		static getSupportedFormats = () => Promise.resolve(FORMATS);
		detect = () => Promise.resolve(now.sees.map((rawValue) => ({ rawValue })));
	}
	yield* Effect.acquireRelease(
		Effect.sync(() => {
			Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: devices });
			Object.assign(window, { BarcodeDetector: Detector });
		}),
		() =>
			Effect.sync(() => {
				Reflect.deleteProperty(navigator, "mediaDevices");
				Reflect.deleteProperty(window, "BarcodeDetector");
			}),
	);
	return {
		allowsCamera: (yes: boolean) => {
			now.allowed = yes;
		},
		callTakesCamera: () => stopLast?.(),
		cameras: () => ({ open: now.open, opened: now.opened }),
		sees: (...codes: readonly string[]) => {
			now.sees = [...codes];
		},
	};
});
