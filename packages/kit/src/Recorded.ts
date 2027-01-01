import { Schema } from "effect";

// What a microphone heard, as a contract takes it. Each browser writes one of these.
export const Recorded = Schema.Struct({
	audio: Schema.Uint8ArrayFromBase64,
	mediaType: Schema.Literals(["audio/webm", "audio/mp4", "audio/ogg"]),
});
export type Recorded = typeof Recorded.Type;
