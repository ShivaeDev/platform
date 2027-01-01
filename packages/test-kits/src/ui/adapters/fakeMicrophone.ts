import { Effect } from "effect";

interface FakeStream {
	readonly hears: string;
}

const recorders = new Set<FakeRecorder>();

class FakeRecorder extends EventTarget {
	static isTypeSupported(type: string) {
		return type === "audio/webm";
	}
	readonly #stream: FakeStream;
	state = "inactive";
	constructor(stream: FakeStream) {
		super();
		this.#stream = stream;
	}
	start() {
		this.state = "recording";
		recorders.add(this);
	}
	stop() {
		this.state = "inactive";
		recorders.delete(this);
		queueMicrotask(() => {
			this.dispatchEvent(Object.assign(new Event("dataavailable"), { data: new Blob([this.#stream.hears]) }));
			this.dispatchEvent(new Event("stop"));
		});
	}
}

class FakeAudio {
	readonly state = "running";
	close() {
		return Promise.resolve();
	}
	createAnalyser() {
		return { fftSize: 0, getFloatTimeDomainData: (samples: Float32Array) => samples.fill(0.1) };
	}
	createMediaStreamSource() {
		return { connect: () => undefined };
	}
	resume() {
		return Promise.resolve();
	}
}

class RefusedAudio {
	constructor() {
		throw new DOMException("The hardware is busy", "NotSupportedError");
	}
}

// The browser's microphone and screen, which happy-dom has not. `open` counts the microphones that nobody has closed yet, `lit` what keeps the
// screen on.
export const fakeMicrophone = Effect.gen(function* () {
	const now = { allowed: true, answers: Promise.resolve(), lit: 0, open: 0, opened: 0 };
	const devices = {
		getUserMedia: async () => {
			await now.answers;
			if (!now.allowed) {
				throw new DOMException("Permission denied", "NotAllowedError");
			}
			now.open += 1;
			now.opened += 1;
			let live = true;
			function stop() {
				now.open -= live ? 1 : 0;
				live = false;
			}
			return { getTracks: () => [{ stop }], hears: now.opened === 1 ? "two eggs" : "one apple" };
		},
	};
	const wakeLock = {
		request: () => {
			now.lit += 1;
			return Promise.resolve({
				release: () => {
					now.lit -= 1;
					return Promise.resolve();
				},
			});
		},
	};
	const { AudioContext: audio, MediaRecorder: recorder } = globalThis;
	yield* Effect.acquireRelease(
		Effect.sync(() => {
			Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: devices });
			Object.defineProperty(navigator, "wakeLock", { configurable: true, value: wakeLock });
			Object.assign(globalThis, { AudioContext: FakeAudio, MediaRecorder: FakeRecorder });
		}),
		() =>
			Effect.sync(() => {
				Reflect.deleteProperty(navigator, "mediaDevices");
				Reflect.deleteProperty(navigator, "wakeLock");
				recorders.clear();
				Object.assign(globalThis, { AudioContext: audio, MediaRecorder: recorder });
			}),
	);
	return {
		allows: (yes: boolean) => {
			now.allowed = yes;
		},
		asks: () => {
			const answer = Promise.withResolvers<void>();
			now.answers = answer.promise;
			return { allows: answer.resolve };
		},
		cannotRecord: () => Object.assign(globalThis, { AudioContext: RefusedAudio }),
		isUnplugged: () => {
			for (const each of recorders) {
				each.stop();
			}
		},
		microphones: () => ({ open: now.open, opened: now.opened }),
		screenStaysOn: () => now.lit > 0,
	};
});
