import { Effect, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { hostOrigin } from "@shivaedev/client/hostOrigin.ts";
import { sends } from "@shivaedev/client/ui/sends.ts";
import { SettingsRow } from "@shivaedev/kit/SettingsRow.ts";
import { account } from "#account.ts";
import { downloadsFrom } from "#pageAddress.ts";
import { profileView } from "#settings/profileView.ts";

const Message = UiSchema.TaggedEnum({ Ended: {}, Pressed: {} });

// The host answers the address with a file, so the page stays. The file is as large as what the person saved, and only the browser can write
// it to the disk while it arrives.
const downloads = sends(
	{
		name: "identity.account.copyLink",
		run: Effect.fnUntraced(function* (_: undefined) {
			const { copyLink } = yield* account;
			yield* downloadsFrom(new URL(yield* copyLink.run(), hostOrigin()));
		}),
	},
	{ onFailure: () => Message.Ended(), onSuccess: () => Message.Ended() },
);

const Setting = Html.component({ message: Message, model: Schema.Struct({ gathering: Schema.Boolean }), name: "DownloadSetting" }).make({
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

export const DownloadRow = profileView({ name: "DownloadRow", view: (h) => Setting(h, {}) });
