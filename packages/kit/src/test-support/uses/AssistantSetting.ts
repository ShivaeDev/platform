// Marginalia, assistant/client/Section.tsx. A switch that saves at once, and asks first when it goes on. The apps have about ten.
import type { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { List } from "#List.ts";
import { Switch } from "#Switch.ts";
import { api } from "#test/uses/api.ts";

export function AssistantSetting<M>(h: Html.H<M>, { allowed }: { readonly allowed: boolean }) {
	return List(h, "Assistant").children(
		Switch(h, "AI assistant", {
			asks: !allowed && {
				confirm: "Allow it",
				description: "What you ask and what it needs to answer goes to Anthropic.",
				destructive: false,
				title: "Use the assistant?",
			},
			hint: "When off, nothing goes to it from you or from a coach asking about you.",
			runs: (on) => send(on ? api.assistant.allow : api.assistant.disallow, {}),
		}).checked(allowed),
	);
}
