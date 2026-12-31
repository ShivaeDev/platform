// Marginalia, talking instead of typing: src/modules/assistant/client/useVoice.ts. Listening is the browser's work and fails in its own way;
// what was heard then goes to the server as a contract's command.
import { Effect } from "effect";
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Textarea } from "@shivaedev/kit/Textarea.ts";
import { api } from "#test/uses/api/api.ts";
import { microphone } from "#test/uses/microphone.ts";

const UNHEARD = { MicrophoneFailed: () => "The recording could not be turned into text. Try again or type it." };

function listen() {
	return microphone.start;
}
function transcribe() {
	return Effect.flatMap(microphone.stop, (audio) => api.assistant.transcribe.run({ audio }));
}

export const VoicePage = page("/voice", {
	state: { listening: false, text: "" },
	title: "Tell it",
	view: (h, { listening, sending, set, text, title }) =>
		h.main(
			h.h1(title),
			Textarea(h, "What did you eat?")
				.value(text)
				.on("input", ({ value }) => set({ text: value })),
			listening
				? Button(h, sending(transcribe) ? "Writing it down…" : "Stop", {
						onDone: ({ text: heard }) => set({ listening: false, text: (typed) => `${typed} ${heard}`.trim() }),
						runs: send(transcribe, {}, { rejections: UNHEARD }),
					})
				: Button(h, "Talk", { onDone: set({ listening: true }), runs: send(listen, {}, { rejections: UNHEARD }) }),
		),
	who: "signedIn",
});
