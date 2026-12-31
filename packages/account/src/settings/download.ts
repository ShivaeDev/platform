import { Effect, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { hostOrigin } from "@shivaedev/client/hostOrigin.ts";
import { sends } from "@shivaedev/client/ui/sends.ts";
import { SettingsRow } from "@shivaedev/kit/SettingsRow.ts";
import { downloadsFrom } from "#adapters/pageAddress.ts";
import type { AccountClient } from "#Profile.ts";

const Message = UiSchema.TaggedEnum({ Ended: {}, Pressed: {} });

// The host answers the address with a file, so the page stays. The file is as large as what the person saved, and only the browser can write
// it to the disk while it arrives.
export function downloadRow({ copyLink }: AccountClient) {
	const downloads = sends(
		{ name: copyLink.name, run: () => Effect.flatMap(copyLink.run(), (path) => downloadsFrom(new URL(path, hostOrigin()))) },
		{ onFailure: () => Message.Ended(), onSuccess: () => Message.Ended() },
	);
	return Html.component({ message: Message, model: Schema.Struct({ gathering: Schema.Boolean }), name: "DownloadRow" }).make({
		init: () => ({ gathering: false }),
		update: {
			Ended: ($) => $.set({ gathering: false }),
			Pressed: ($) => ($.model.gathering ? $.model : $.set({ gathering: true }).run(downloads(undefined))),
		},
		view: (h, { gathering }) =>
			SettingsRow(h, {
				detail: gathering ? "Gathering your data…" : "Everything that is yours, as one file",
				label: "Download my data",
			})
				.attr("aria-disabled", gathering ? "true" : undefined)
				.on("click", Message.Pressed()),
	});
}
