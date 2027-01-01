import type { Html } from "effect/ui/html";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import type { SendWithItsInput } from "@shivaedev/kit/pressing/Pressing.ts";
import type { Drawings } from "#agent/drawings.ts";
import { drawn } from "#Drawn.ts";
import { markdown } from "#markdown.ts";
import type { Call, SaidPart } from "#Said.ts";
import { Spot } from "#Spot.ts";
import { ToolCall } from "#ToolCall.ts";

interface Tools {
	readonly drawings: Drawings;
	readonly page: ReadonlySet<string>;
	readonly stops: (id: string) => SendWithItsInput<unknown, never>;
}

// Draws one part of an answer. A word arrives many times a second, so only what it changes is drawn again.
export function partOf<M>(h: Html.H<M>, { drawings, page, stops }: Tools) {
	// A drawing expects what the toolkit declares, so a call that does not fit it is shown as it came.
	function look(call: Call) {
		const drawing = drawings.get(call.name);
		const draw = call.state === "done" ? drawing?.done : drawing?.running;
		return draw !== undefined && "fits" in call && call.fits ? draw(trusted<never>(call)) : ToolCall(h, call);
	}
	function stopOf({ id, name, state, title }: Call) {
		return (
			state === "running"
			&& page.has(name)
			&& Button(h, "Stop", { runs: stops(id), size: "sm", variant: "outline" }).attr("aria-label", `Stop ${title}`)
		);
	}
	function callIn(_own: Html.H<M>, call: Call, place: number) {
		return Spot(
			h,
			`${place} ${call.state}`,
			() => h.div.class("chat-drawing").children(drawn<M>(look(call)), stopOf(call)),
			() => Spot(h, `${place} as it came`, () => ToolCall(h, call)),
		);
	}
	return (part: SaidPart, place: number) => {
		switch (part._tag) {
			case "Text":
				return h.lazy(markdown, part.text);
			case "Thought":
				return h.details.class("chat-thought").children(h.summary("Thinking"), h.p(part.text));
			default:
				return h.lazy(callIn, part.call, place);
		}
	};
}
