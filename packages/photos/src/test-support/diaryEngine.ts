import { Effect } from "effect";
import { photoPicker } from "@shivaedev/test-kits/photos/picker.ts";
import { samplePhoto } from "@shivaedev/test-kits/photos/sample.ts";
import { domFetch } from "@shivaedev/test-story/server/domFetch.ts";
import { deviceFiles } from "#test/adapters/deviceFiles.ts";
import { installConnection } from "#test/adapters/installConnection.ts";
import { TEAM } from "#test/appAuth.ts";
import type { Page } from "#test/openPage.ts";
import { startHost } from "#test/startHost.ts";
import { sentByUses } from "#test/ui/standIn.ts";

export const diaryEngine = Effect.fnUntraced(function* (visitors: boolean) {
	const host = yield* startHost(visitors);
	const people = yield* Effect.all({
		ada: host.signedIn("ada", { role: TEAM.ada }),
		bob: host.signedIn("bob", { role: TEAM.bob }),
		carol: host.signedIn("carol", { role: TEAM.carol }),
	});
	const guest = yield* host.visitor();
	const picker = yield* photoPicker;
	sentByUses();
	const fetch = yield* domFetch(host.baseUrl);
	const { connection } = yield* Effect.acquireRelease(Effect.sync(installConnection), ({ restore }) => Effect.sync(restore));
	yield* deviceFiles;
	const screen: { page?: Page } = {};
	return { connection, guest, host, people, picker, screen, transport: fetch.pending };
});
export type Engine = Effect.Success<ReturnType<typeof diaryEngine>>;

export interface Choosing {
	readonly button?: string;
	readonly group?: string;
}

export function pageOf({ screen: { page } }: Engine) {
	if (page === undefined) {
		throw new Error("No page is open");
	}
	return page;
}

export const chooses = Effect.fnUntraced(function* (engine: Engine, count: number, { button = "Add photos", group }: Choosing = {}) {
	const photos = Array.from({ length: count }, () => samplePhoto);
	yield* engine.picker.gives(photos);
	const page = group === undefined ? pageOf(engine) : pageOf(engine).within({ name: group, role: "group" });
	yield* page.click({ name: button, role: "button" });
});
