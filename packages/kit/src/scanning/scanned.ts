import { Effect, Schedule, Stream } from "effect";
import { backCamera, stopCamera } from "#adapters/backCamera.ts";
import { barcodeReader } from "#adapters/barcodeReader.ts";
import { CameraFailed } from "#scanning/CameraFailed.ts";
import { retailCode } from "#scanning/retailCode.ts";

function reasonOf(cause: unknown) {
	if (navigator.mediaDevices === undefined) {
		return "The browser opens a camera only on a page with https, or on localhost.";
	}
	const name = cause instanceof DOMException ? cause.name : "";
	if (name === "NotAllowedError") {
		return "The camera is not allowed here. Allow it in the settings of your browser or phone.";
	}
	return name === "NotReadableError" ? "Something else uses the camera, such as a call." : "There is no camera here.";
}

const shows = Effect.fnUntraced(function* (video: HTMLVideoElement) {
	const stream = yield* Effect.acquireRelease(
		Effect.tryPromise({ catch: (cause) => new CameraFailed({ message: reasonOf(cause) }), try: backCamera }),
		(opened) => Effect.sync(() => stopCamera(opened)),
	);
	video.srcObject = stream;
	yield* Effect.ignore(Effect.tryPromise(() => video.play()));
	return stream;
});

const reader = Effect.mapError(barcodeReader, () => new CameraFailed({ message: "The scanner did not load. Check your connection." }));

const taken = new CameraFailed({ message: "The camera stopped, such as for a call." });

// Opens the camera and gives what it reads, each code until another is seen. A code counts when two looks in a row see the same.
export function scanned(video: HTMLVideoElement) {
	return Effect.map(Effect.all([shows(video), reader], { concurrency: "unbounded" }), ([stream, read]) => {
		let before: string | undefined;
		let told: string | undefined;
		// A look that fails, such as at a picture that is not there yet, is followed by the next one.
		const look = read(video).pipe(
			Effect.orElseSucceed((): readonly string[] => []),
			Effect.map((seen) => {
				const code = seen.flatMap((each) => retailCode(each) ?? [])[0];
				const isNew = code !== undefined && code === before && code !== told;
				before = code;
				told = isNew ? code : told;
				return isNew ? [code] : [];
			}),
		);
		const looks = Effect.suspend(() => (stream.active ? look : Effect.fail(taken)));
		return Stream.fromEffectSchedule(looks, Schedule.spaced("250 millis")).pipe(Stream.flattenIterable);
	});
}
