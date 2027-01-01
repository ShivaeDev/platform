import { Effect } from "effect";
import { hostOrigin } from "@shivaedev/client/hostOrigin.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { ListRow } from "@shivaedev/kit/ListRow.ts";
import { account } from "#account.ts";
import { downloadsFrom } from "#pageAddress.ts";
import { profileView } from "#settings/profileView.ts";

// The host answers the address with a file, so the page stays. The file is as large as what the person saved, and only the browser can write
// it to the disk while it arrives.
const downloads = {
	name: "identity.account.copyLink",
	run: Effect.fnUntraced(function* (_: undefined) {
		const { copyLink } = yield* account;
		yield* downloadsFrom(new URL(yield* copyLink.run(), hostOrigin()));
	}),
};

export const DownloadRow = profileView({
	name: "DownloadRow",
	view: (h) => ListRow(h, "Download my data", { hint: "Everything that goes with your account, as one file", runs: send(downloads, undefined) }),
});
