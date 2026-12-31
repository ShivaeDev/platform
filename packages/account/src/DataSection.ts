import { List } from "@shivaedev/kit/List.ts";
import { DeletionRow, type DeletionWarning } from "#settings/DeletionRow.ts";
import { DownloadRow } from "#settings/DownloadRow.ts";
import { type Known, type ProfileView, profileView } from "#settings/profileView.ts";

// What the person can take along, and the way out.
export const DataSection: ProfileView<DeletionWarning> = profileView({
	name: "DataSection",
	view: (h, { props }: Known<DeletionWarning>) => List(h, "Your data").children(DownloadRow(h, {}), DeletionRow(h, { props })),
});
