import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { adaHasTasksOpen, adminStory, openTasks } from "#test/adminStory.ts";

const tasks = ["call the plumber"];
const team = ["Ada", "Audrey", "Bob", "Otto"];
const NO = "forbidden";
const SIGN_IN = "unauthorized";

adminStory.it(
	"Ada gets the data of every admin page, Otto only the tasks and Audrey only the users, while Bob is refused everything and the visitor is told to sign in",
	[openTasks("call the plumber")],
	function* ({ closesTask, everyone, followsTasks, readsTasks, readsUsers }) {
		yield* outcomes([
			["reading tasks", () => everyone(readsTasks), { Ada: tasks, Audrey: NO, Bob: NO, Otto: tasks, "the visitor": SIGN_IN }],
			["following tasks", () => everyone(followsTasks), { Ada: tasks, Audrey: NO, Bob: NO, Otto: tasks, "the visitor": SIGN_IN }],
			["reading users", () => everyone(readsUsers), { Ada: team, Audrey: team, Bob: NO, Otto: NO, "the visitor": SIGN_IN }],
			[
				"closing a task",
				() => everyone((who) => closesTask(who, "call the plumber")),
				{ Ada: "closed", Audrey: NO, Bob: NO, Otto: "closed", "the visitor": SIGN_IN },
			],
		]);
	},
);

adminStory.it(
	"Otto, who may read tasks of his own, is refused the handover page, which needs the permission for the tasks of any person, and Ada reads it",
	[],
	function* ({ readsHandover, readsTasks }) {
		yield* outcomes([
			["Otto reads the tasks", () => readsTasks("Otto"), []],
			["Otto reads the note", () => readsHandover("Otto"), NO],
			["Ada reads the note", () => readsHandover("Ada"), "the spare key is in the safe"],
		]);
	},
);

adminStory.it(
	"when Otto closes a task, it disappears from the page Ada has open, although the browser's contract names no keys",
	[openTasks("call the plumber", "renew the certificate"), adaHasTasksOpen],
	function* ({ closesTask, tasksOnAdasPage, untilAdasPageRefreshes }) {
		expect(yield* tasksOnAdasPage()).toStrictEqual(["call the plumber", "renew the certificate"]);

		yield* closesTask("Otto", "call the plumber");
		yield* untilAdasPageRefreshes();

		expect(yield* tasksOnAdasPage()).toStrictEqual(["renew the certificate"]);
	},
);

adminStory.it(
	"an app that registers a page twice, or one whose module asks for no permission, does not start, and the failure names it",
	[],
	function* ({ servesItsOwnUsersPage, starts }) {
		yield* outcomes([
			["the same page twice", () => starts("with the tasks page twice"), "Error: Duplicate admin RPC tag: admin.tasks.open"],
			[
				"a page that the host serves itself",
				servesItsOwnUsersPage,
				"Error: Duplicate admin RPC tag: admin.users.list. The host serves this page itself, so take its module out of the app's registrations",
			],
			[
				"a page without a permission",
				() => starts("with a page that needs no permission"),
				"Error: Admin module admin.unguarded checks no permission on some of its operations",
			],
		]);
	},
);
