// Marginalia, modules/foods/client/{ScanStep,CameraView,BarcodeLookup}.tsx. Somebody scans what they eat, and may scan again when nobody knows it.
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { ScanBarcodeIcon } from "@shivaedev/icon/ScanBarcodeIcon.ts";
import { BarcodeScanner } from "#BarcodeScanner.ts";
import { Button } from "#Button.ts";
import { Dialog } from "#Dialog.ts";

const Message = UiSchema.TaggedEnum({ Again: {}, Scanned: { code: Schema.String } });

export const ScanFood = Html.component({ message: Message, model: Schema.NullOr(Schema.String), name: "ScanFood" }).make({
	init: () => null,
	update: { Again: () => null, Scanned: (_, { code }) => code },
	view: (h, code) =>
		Dialog(h, "Scan barcode", { button: Button(h, "Scan", { icon: ScanBarcodeIcon }) }, () =>
			code === null
				? BarcodeScanner(h, "Point the camera at the barcode on the package.", { onFound: (found) => Message.Scanned({ code: found }) })
				: [h.output(`Nobody has added ${code} yet.`), Button(h, "Scan again").on("click", Message.Again())],
		),
});
