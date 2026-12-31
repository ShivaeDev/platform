import { Settings } from "@shivaedev/kit/Settings.ts";
import { SettingsGroup } from "@shivaedev/kit/SettingsGroup.ts";
import { DeletionRow, type DeletionWarning } from "#settings/DeletionRow.ts";
import { DownloadRow } from "#settings/DownloadRow.ts";
import { type Known, type ProfileView, profileView } from "#settings/profileView.ts";

// What the person can take along, and the way out.
export const DataSection: ProfileView<DeletionWarning> = profileView({
	name: "DataSection",
	view: (h, { props }: Known<DeletionWarning>) =>
		Settings(h, { title: "Your data" }).children(SettingsGroup(h).children(DownloadRow(h, {})), SettingsGroup(h).children(DeletionRow(h, { props }))),
});
