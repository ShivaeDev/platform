const SIZE = { height: { ideal: 1080 }, width: { ideal: 1920 } } satisfies MediaTrackConstraints;
const ANDROID_BACK_LENS = /^camera2 (?<id>\d+), facing back$/u;

interface Lens extends MediaTrackCapabilities {
	readonly focusMode?: readonly string[];
	readonly zoom?: { readonly max: number; readonly min: number };
}

export function stopCamera(stream: MediaStream) {
	for (const track of stream.getTracks()) {
		track.stop();
	}
}

function opens(which: MediaTrackConstraints) {
	return navigator.mediaDevices.getUserMedia({ audio: false, video: { ...SIZE, ...which } });
}

async function mainAndroidLens() {
	const lenses = (await navigator.mediaDevices.enumerateDevices()).flatMap(({ deviceId, label }) => {
		const id = ANDROID_BACK_LENS.exec(label)?.groups?.id;
		return id === undefined ? [] : [{ deviceId, id: Number(id) }];
	});
	return lenses.toSorted((left, right) => left.id - right.id)[0]?.deviceId;
}

// Some phones open the lens zoomed in, and without continuous focus a label close to it stays blurred.
async function settles(track: MediaStreamTrack | undefined) {
	const can: Lens = track?.getCapabilities?.() ?? {};
	const wanted: MediaTrackConstraintSet & { focusMode?: string; zoom?: number } = {
		...(can.focusMode?.includes("continuous") ? { focusMode: "continuous" } : {}),
		...(can.zoom ? { zoom: Math.min(Math.max(1, can.zoom.min), can.zoom.max) } : {}),
	};
	await track?.applyConstraints({ advanced: [wanted] }).catch(() => undefined);
}

// An Android app gets whichever lens at the back is listed first, which may be the one for far away. The lowest number is the main one.
export async function backCamera() {
	const first = await opens({ facingMode: { ideal: "environment" } });
	const main = await mainAndroidLens();
	const isMain = main === undefined || first.getVideoTracks()[0]?.getSettings().deviceId === main;
	if (!isMain) {
		stopCamera(first);
	}
	const stream = isMain ? first : await opens({ deviceId: { exact: main } });
	await settles(stream.getVideoTracks()[0]);
	return stream;
}
