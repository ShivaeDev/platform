// Marginalia, modules/assistant/client/{Composer,Recording,useVoice}.ts(x). Somebody says something in place of typing it, and sends it at once or
// reads it over first.
import { Effect } from "effect";
import type { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { MicIcon } from "@shivaedev/icon/MicIcon.ts";
import { Button } from "#Button.ts";
import { Dialog } from "#Dialog.ts";
import { IconButton } from "#IconButton.ts";
import { Recording } from "#Recording.ts";
import { api } from "#test/uses/api.ts";

interface Speaking<M> {
	readonly onDraft: (text: string) => M;
	readonly onSend: (text: string) => M;
}

export function SpeakToAssistant<M>(h: Html.H<M>, { onDraft, onSend }: Speaking<M>) {
	return Dialog(h, "Say it", { button: IconButton(h, "Speak", { icon: MicIcon }) }, (close, closeAnd) =>
		Recording(h, (recorded) => {
			const transcribes = send(() => Effect.map(recorded, (said) => send(api.assistant.transcribe, said)));
			return [
				Button(h, "Delete", { variant: "ghost" }).on("click", close),
				Button(h, "Add to draft", { onDone: ({ text }) => closeAnd(onDraft(text)), runs: transcribes, variant: "outline" }),
				Button(h, "Send", { onDone: ({ text }) => closeAnd(onSend(text)), runs: transcribes }),
			];
		}),
	);
}
