import { expect } from "vitest";
import { clubApp } from "#test/club/story.ts";

clubApp.it("an operation reads which tables of the app belong to a person, and not the one that belongs to nobody", [], function* ({ calls }) {
	expect(yield* calls((call) => call("members.owned", {}))).toStrictEqual(["members.user_id"]);
});
