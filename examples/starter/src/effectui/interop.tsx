import { Effect, Layer, Queue, Schema, Stream } from "effect";
import { Mount, UiSchema } from "effect/ui";
import { BrowserHost, Html } from "effect/ui/html";
import { type ComponentType, StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import "#client/main.css";

// React inside Effect UI: one mount for any React component.
function reactMount<P extends object, E>(name: string, args: Schema.Codec<P>, Widget: ComponentType<P & { readonly emit: (event: E) => void }>) {
	return Mount.makeStream(name, { args: Schema.Struct({ props: args }) }, (node: HTMLElement, { props }, changes) =>
		Stream.callback<E>(
			Effect.fnUntraced(function* (queue) {
				const root = yield* Effect.acquireRelease(
					Effect.sync(() => createRoot(node)),
					(open) => Effect.sync(() => queueMicrotask(() => open.unmount())),
				);
				const draw = (next: P) => root.render(<Widget {...next} emit={(event) => Queue.offerUnsafe(queue, event)} />);
				draw(props);
				yield* Stream.runForEach(changes, (next) => Effect.sync(() => draw(next.props))).pipe(Effect.forkScoped);
			}),
		),
	);
}

function Bars({ emit, values }: { readonly emit: (index: number) => void; readonly values: readonly number[] }) {
	const [clicks, setClicks] = useState(0);
	return (
		<div data-testid="react-bars">
			{values.map((value, index) => (
				<button
					key={index}
					style={{ height: value * 10 }}
					type="button"
					onClick={() => {
						setClicks(clicks + 1);
						emit(index);
					}}
				>
					{value}
				</button>
			))}
			<span data-testid="react-state">{clicks} clicks kept in React</span>
		</div>
	);
}
const AttachBars = reactMount<{ readonly values: readonly number[] }, number>(
	"AttachBars",
	Schema.Struct({ values: Schema.Array(Schema.Number) }),
	Bars,
);

const Message = UiSchema.TaggedEnum({ ClickedAdd: {}, PickedBar: { index: Schema.Number } });
const Events = UiSchema.TaggedEnum({ PickedBar: { index: Schema.Number } });
const Panel = Html.component({
	events: Events,
	message: Message,
	model: Schema.Struct({ picked: Schema.NullOr(Schema.Number), values: Schema.Array(Schema.Number) }),
	name: "Panel",
	props: Schema.Struct({ heading: Schema.String }),
}).make({
	init: () => ({ picked: null, values: [3, 5] }),
	update: {
		ClickedAdd: ($) => $.evolve({ values: (all) => [...all, all.length + 4] }),
		PickedBar: ($, { index }) => $.evolve({ picked: index }).emit(Events.PickedBar({ index })),
	},
	view: (h, { picked, values }) =>
		h.section(
			h.h2(h.props.heading),
			h.div.onMount(AttachBars({ props: { values } }).pipe(Mount.map((index) => Message.PickedBar({ index })))),
			h.button.attr("data-testid", "add").on("click", Message.ClickedAdd()).children("Add a bar"),
			h.p.attr("data-testid", "picked").children(picked === null ? "Nothing picked" : `Picked ${picked}`),
		),
});

// Effect UI inside React: a custom element, with properties in and events out.
declare module "react" {
	namespace JSX {
		interface IntrinsicElements {
			"notes-panel": { readonly heading: string; readonly onpickedbar?: (event: CustomEvent<{ readonly index: number }>) => void };
		}
	}
}
function ReactPage() {
	const [heading, setHeading] = useState("From React");
	const [heard, setHeard] = useState("Nothing heard");
	const [open, setOpen] = useState(true);
	return (
		<main>
			<button data-testid="rename" type="button" onClick={() => setHeading("Renamed by React")}>
				Rename
			</button>
			<button data-testid="remove" type="button" onClick={() => setOpen(!open)}>
				Toggle
			</button>
			<p data-testid="heard">{heard}</p>
			{open && <notes-panel heading={heading} onpickedbar={(event) => setHeard(`React heard ${event.detail.index}`)} />}
		</main>
	);
}

Effect.runFork(Layer.launch(BrowserHost.defineElement("notes-panel", Panel, { props: { heading: "" } })));
const root = document.querySelector("#root");
if (root !== null) {
	createRoot(root).render(
		<StrictMode>
			<ReactPage />
		</StrictMode>,
	);
}
