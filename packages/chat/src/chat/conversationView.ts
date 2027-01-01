import type { AtomRegistry } from "effect/reactivity";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { ArrowDownIcon } from "@shivaedev/icon/ArrowDownIcon.ts";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import type { SendWithItsInput } from "@shivaedev/kit/pressing/Pressing.ts";
import { ChatLog } from "#ChatLog.ts";
import type { ChatOptions } from "#chat/Options.ts";
import { rows } from "#chat/rows.ts";
import { writingBox } from "#composer/writingBox.ts";
import { drawn } from "#Drawn.ts";
import { keepsFocus } from "#reading/keepsFocus.ts";
import { readsAloud } from "#reading/readsAloud.ts";

// Only an agent can be stopped. `stops` does it, and `stopped` says that it was.
interface Stopping<R> {
	readonly stopped: boolean;
	readonly stops: SendWithItsInput<unknown, R>;
}

export function conversationView<T extends { readonly id: string }, M, A, Runs, Draws, Above, Beside, Empty, Failure, Stops>(
	h: Html.H<M>,
	name: string,
	messages: readonly T[],
	options: ChatOptions<T, M, A, Runs, Above, Beside, Empty, Failure>,
	draw: (message: T) => Draws,
	stopping: Stopping<Stops> | undefined,
): View.Content<M, AtomRegistry.AtomRegistry | Runs | Stops | View.Requirements<Above | Beside | Draws | Empty | Failure>> {
	const { earlier, empty, failure, key, mine, runs, working } = options;
	const keys = messages.map(({ id }) => id);
	const latest = messages.findLast(mine)?.id;
	const busy = Boolean(working);
	const isStopped = stopping?.stopped === true;
	const hasFailed = Boolean(failure);
	const rowAt = rows(h, messages, { ...options, draw, name });

	const older = earlier !== undefined && earlier !== false && Button(h, "Show earlier messages", { variant: "ghost" }).on("click", earlier);
	const nothing = messages.length === 0 && !busy && h.div.class("chat-empty").children(drawn<M>(empty));
	const status = h.p
		.class("chat-working")
		.attrs({ "aria-busy": busy ? "true" : undefined, role: "status" })
		.children(busy ? working : isStopped && "Stopped");
	const trouble = hasFailed && h.div.class("chat-failure").attr("role", "alert").children(drawn<M>(failure));
	const field = runs !== false && writingBox(h, `Write to ${name}`, { ...options, runs }, { arrived: keys, busy, stops: stopping?.stops });
	const aloud = h.p
		.class("kit-hidden")
		.attr("aria-live", "polite")
		.onMount(readsAloud({ ids: keys, mine: latest ?? null, name, quiet: isStopped, waits: busy || hasFailed }));

	return trusted(
		ChatLog(h, {
			key,
			props: { keys, mine: latest },
			view: (log) => {
				const items = log.items.map((index) => {
					const row = rowAt(index);
					return row !== undefined && log.item({ element: h.li, index }).class(row.look).key(row.id).children(row.children);
				});
				const list = log.list(h.ol.class("chat-messages").attr("aria-live", "off")).children(items);
				const down = log.latest(h.button.class("chat-latest").attrs({ "aria-label": "Jump to the latest", type: "button" }));
				const scroll = log.viewport(h.div.class("chat-scroll")).children(older, nothing, list, status, trouble);
				return h.section
					.class(stopping === undefined ? "chat" : "chat chat-agent")
					.attr("aria-label", name)
					.onMount(keepsFocus())
					.children(h.div.class("chat-view").children(scroll, log.away && down.children(ArrowDownIcon(h))), field, aloud);
			},
		}),
	);
}
