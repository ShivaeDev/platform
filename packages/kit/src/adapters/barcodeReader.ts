import { Effect } from "effect";

type Reads = (video: HTMLVideoElement) => Promise<readonly string[]>;

declare global {
	interface Window {
		readonly BarcodeDetector?: {
			new (options: {
				readonly formats: readonly string[];
			}): { detect: (from: HTMLVideoElement) => Promise<readonly { readonly rawValue: string }[]> };
			getSupportedFormats: () => Promise<readonly string[]>;
		};
	}
}

// Only what shops print, so a QR code beside the barcode is not taken for it.
const FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e", "itf"];

async function browsersOwn(): Promise<Reads | undefined> {
	const { BarcodeDetector: Detector } = window;
	const known = (await Detector?.getSupportedFormats()) ?? [];
	if (Detector === undefined || !FORMATS.every((format) => known.includes(format))) {
		return undefined;
	}
	const detector = new Detector({ formats: FORMATS });
	return async (video) => (await detector.detect(video)).map(({ rawValue }) => rawValue);
}

// Safari and most computers have none. This one is a megabyte, so it loads only there and only once somebody scans.
async function loaded(): Promise<Reads> {
	const [{ prepareZXingModule, readBarcodes }, { default: wasm }] = await Promise.all([
		import("zxing-wasm/reader"),
		import("zxing-wasm/reader/zxing_reader.wasm?url"),
	]);
	await prepareZXingModule({ fireImmediately: true, overrides: { locateFile: () => wasm } });
	const canvas = document.createElement("canvas");
	const context = canvas.getContext("2d", { willReadFrequently: true });
	return async (video) => {
		canvas.width = video.videoWidth;
		canvas.height = video.videoHeight;
		context?.drawImage(video, 0, 0);
		const image = context?.getImageData(0, 0, canvas.width, canvas.height);
		const found = image === undefined ? [] : await readBarcodes(image, { formats: ["EAN13", "EAN8", "UPCA", "UPCE", "ITF"], tryHarder: true });
		return found.map(({ text }) => text);
	};
}

export const barcodeReader = Effect.map(
	Effect.tryPromise(async () => (await browsersOwn()) ?? (await loaded())),
	(read) => (video: HTMLVideoElement) => Effect.tryPromise(() => read(video)),
);
