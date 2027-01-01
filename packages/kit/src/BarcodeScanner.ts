import { Effect, Schema, Stream } from "effect";
import { Mount, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { plainButton } from "#plainButton.ts";
import { scanned } from "#scanning/scanned.ts";

export interface BarcodeScannerOptions<M> {
	readonly onFound: (code: string) => M;
}

const Found = UiSchema.TaggedEnum({ Found: { code: Schema.String } });
const Message = UiSchema.TaggedEnum({ AskedAgain: {}, Failed: { why: Schema.String }, Found: { code: Schema.String }, Opened: {} });

const Scans = Mount.makeStream("kit/Scans", {}, (video: HTMLVideoElement) =>
	Stream.unwrap(
		Effect.map(scanned(video), (codes) =>
			Stream.concat(
				Stream.succeed(Message.Opened()),
				Stream.map(codes, (code) => Message.Found({ code })),
			),
		),
	).pipe(Stream.catch(({ message }) => Stream.succeed(Message.Failed({ why: message })))),
);

const Scanner = Html.component({
	events: Found,
	message: Message,
	model: Schema.Struct({ failed: Schema.UndefinedOr(Schema.String), isOpen: Schema.Boolean, tries: Schema.Number }),
	name: "BarcodeScanner",
	props: Schema.Struct({ words: Schema.String }),
	restore: false,
}).make({
	init: () => ({ failed: undefined, isOpen: false, tries: 0 }),
	update: {
		AskedAgain: ($) => $.evolve({ failed: undefined, isOpen: false, tries: $.model.tries + 1 }),
		Failed: ($, { why }) => $.evolve({ failed: why }),
		Found: ($, found) => $.emit(found),
		Opened: ($) => $.evolve({ isOpen: true }),
	},
	view: (h, { failed, isOpen, tries }) =>
		h.div.class("kit-scanner").children(
			failed === undefined
				? [
						h.div.class("kit-scanner-view").children(h.video.key(`${tries}`).attrs({ "aria-label": "Camera", playsinline: "" }).onMount(Scans())),
						h.p
							.class("kit-hint")
							.attr("role", "status")
							.children(isOpen ? h.props.words : "Opening the scanner…"),
					]
				: [h.p.class("kit-error").attr("role", "alert").children(failed), plainButton(h).on("click", Message.AskedAgain()).children("Try again")],
		),
});

// Looks for the barcode of a product for as long as it is on the page, and closes the camera when it leaves.
export function BarcodeScanner<M>(h: Html.H<M>, words: string, { onFound }: BarcodeScannerOptions<M>): View.Content<M> {
	return Scanner(h, { onEmit: { Found: ({ code }) => onFound(code) }, props: { words } });
}
