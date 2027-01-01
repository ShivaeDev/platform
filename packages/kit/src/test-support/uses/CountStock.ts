// Somebody counts what stands on a shelf, and holds one product after the other before the camera.
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { BarcodeScanner } from "#BarcodeScanner.ts";
import { Button } from "#Button.ts";
import { Dialog } from "#Dialog.ts";

const Message = UiSchema.TaggedEnum({ Scanned: { code: Schema.String } });

export const CountStock = Html.component({ message: Message, model: Schema.Array(Schema.String), name: "CountStock" }).make({
	init: () => [],
	update: { Scanned: ({ model }, { code }) => [...model, code] },
	view: (h, codes) =>
		Dialog(h, "Count stock", { button: Button(h, "Count") }, () => [
			BarcodeScanner(h, "Hold one product after the other.", { onFound: (code) => Message.Scanned({ code }) }),
			h.output(codes.join(", ")),
		]),
});
