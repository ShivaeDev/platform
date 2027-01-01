import type { Recorded } from "#Recorded.ts";
import { stopTracks } from "#stopTracks.ts";

const TYPES = ["audio/webm", "audio/mp4", "audio/ogg"] as const satisfies readonly Recorded["mediaType"][];

// Enough for every word. Browsers take twice that, and then two minutes are more than a server accepts.
const SPEECH = 64_000;

function meterOn(stream: MediaStream) {
	const context = new AudioContext();
	const analyser = context.createAnalyser();
	analyser.fftSize = 1024;
	context.createMediaStreamSource(stream).connect(analyser);
	const samples = new Float32Array(analyser.fftSize);
	return {
		close: () => void (context.state === "closed" ? undefined : context.close()),
		// From silence at -55 dB to full at -5 dB, so quiet and loud speech both show. It begins asleep, and a call puts it to sleep again.
		level: () => {
			if (context.state !== "running") {
				context.resume().catch(() => undefined);
			}
			analyser.getFloatTimeDomainData(samples);
			const power = samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length;
			return Math.min(1, Math.max(0, (10 * Math.log10(power + 1e-10) + 55) / 50));
		},
	};
}

export function recorderOn(stream: MediaStream) {
	const mediaType = TYPES.find((type) => MediaRecorder.isTypeSupported(type)) ?? "audio/webm";
	const recorder = new MediaRecorder(stream, { audioBitsPerSecond: SPEECH, mimeType: mediaType });
	const meter = meterOn(stream);
	const chunks: Blob[] = [];
	let finished = false;
	recorder.addEventListener("dataavailable", ({ data }) => chunks.push(data));
	const stopped = new Promise<void>((resolve) => {
		recorder.addEventListener("stop", () => resolve());
	});
	function finish() {
		finished = true;
		if (recorder.state !== "inactive") {
			recorder.stop();
		}
		meter.close();
		stopTracks(stream);
	}
	recorder.start();
	return {
		finish,
		level: () => (recorder.state === "recording" ? meter.level() : undefined),
		stop: async (): Promise<Recorded> => {
			finish();
			await stopped;
			return { audio: new Uint8Array(await new Blob(chunks).arrayBuffer()), mediaType };
		},
		wasCut: () => !finished && recorder.state === "inactive",
	};
}
