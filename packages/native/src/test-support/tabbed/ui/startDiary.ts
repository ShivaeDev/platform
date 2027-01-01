import { Layer } from "effect";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { openApp } from "@shivaedev/client/ui/openApp.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { tabBar } from "#client/parts/tabBar.ts";
import { startNative } from "#client/startNative.ts";
import { Notes } from "#test/shell/notes.ts";
import { tabbedApp } from "#test/tabbed/app.ts";
import { DiaryRoute, diaryPages } from "#test/tabbed/ui/pages.ts";

// The diary's phone entry: its tab bar is the one of kit, and nothing else names the phone's.
export function startDiary() {
	const { client } = connect({ notes: Notes });
	return Layer.build(
		Layer.unwrap(
			startNative(tabbedApp, ({ credential }) => openApp(sessionApp(DiaryRoute, { auth: makeAuth({ credential }), client, pages: diaryPages })), {
				tabBar,
			}),
		),
	);
}
