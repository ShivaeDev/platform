// Marginalia's settings, a choice that is saved at once, and a clean-up that takes two commands in a row.
import { Effect } from "effect";
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Choices } from "@shivaedev/kit/Choices.ts";
import { api } from "#test/uses/api/api.ts";

const SOUNDS = [
	["off", "Off"],
	["quiet", "Quiet"],
	["loud", "Loud"],
] as const;

function reset() {
	return Effect.andThen(api.sound.set.run({ picked: "off" }), api.testers.syncRoles.run({}));
}

export const SoundPage = page("/sound", {
	queries: () => ({ sound: api.sound.current.query() }),
	title: "Sound",
	view: (h, { sending, sound, title }) =>
		h.main(
			h.h1(title),
			Choices(h, "Timer", SOUNDS, { runs: (picked) => send(api.sound.set, { picked }), value: sound }),
			Button(h, sending(reset) ? "Resetting…" : "Reset", { runs: send(reset, undefined) }),
		),
	who: "signedIn",
});
