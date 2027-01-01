import type { Effect } from "effect";
import type { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "#Button.ts";
import type { Recorded } from "#Recorded.ts";
import { says } from "#test/saidPage.ts";

// A button that tells the page what the recording above it heard.
export function keepsHeard(h: Html.H<ReturnType<typeof says>>, name: string, recorded: Effect.Effect<Recorded>) {
	const keep = { name, run: (_: undefined) => recorded };
	return Button(h, name, { onDone: ({ audio }: Recorded) => says(`${name}: ${new TextDecoder().decode(audio)}`), runs: send(keep, undefined) });
}
