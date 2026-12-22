import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { adaHasTasksOpen, adminStory, openTasks } from "#test/adminStory.ts";

const APP = "the app";
const tasks = ["call the plumber"];
const team = ["Ada", "Audrey", "Bob", "Otto"];
const NO = "forbidden";
const SIGN_IN = "unauthorized";

adminStory.it(
	"Ada opens every admin page, Otto only the tasks and Audrey only the users, while Bob is refused everywhere and the visitor is told to sign in",
	[openTasks("call the plumber")],
	function* ({ closesTask, everyone, followsTasks, opens, readsTasks, readsUsers }) {
		yield* outcomes([
			["the index", () => everyone((who) => opens(who, "/admin")), { Ada: APP, Audrey: APP, Bob: NO, Otto: APP, "the visitor": SIGN_IN }],
			["the tasks page", () => everyone((who) => opens(who, "/admin/tasks")), { Ada: APP, Audrey: NO, Bob: NO, Otto: APP, "the visitor": SIGN_IN }],
			["one task", () => everyone((who) => opens(who, "/admin/tasks/7")), { Ada: APP, Audrey: NO, Bob: NO, Otto: APP, "the visitor": SIGN_IN }],
			["the users page", () => everyone((who) => opens(who, "/admin/users")), { Ada: APP, Audrey: APP, Bob: NO, Otto: NO, "the visitor": SIGN_IN }],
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
	"a refused admin page and an unknown admin address are never kept by the browser, and pages outside /admin stay open to everyone",
	[],
	function* ({ opens, opensAndKeeps }) {
		yield* outcomes([
			["Bob's refusal", () => opensAndKeeps("Bob", "/admin/tasks"), { answer: "forbidden", cached: "private, no-store" }],
			["Bob's refused HEAD", () => opensAndKeeps("Bob", "/admin/tasks", "HEAD"), { answer: "forbidden", cached: "private, no-store" }],
			["an unknown address", () => opensAndKeeps("Ada", "/admin/tasks/7/history"), { answer: "not found", cached: "private, no-store" }],
			["the sign-in page", () => opens("the visitor", "/sign-in"), APP],
			["a page whose name starts like /admin", () => opens("the visitor", "/administration"), APP],
		]);
	},
);

adminStory.it(
	"Otto may open the handover page, but its note, which its own rule keeps for the owner, is refused to Otto and shown to Ada",
	[],
	function* ({ opens, readsHandover }) {
		yield* outcomes([
			["Otto opens the page", () => opens("Otto", "/admin/handover"), APP],
			["Otto reads the note", () => readsHandover("Otto"), "read denied"],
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
	"an app that registers a copied page twice does not start, and the failure names what repeats",
	[],
	function* ({ startsWithTheTasksPageTwice }) {
		expect(yield* startsWithTheTasksPageTwice()).toBe("Error: Duplicate admin RPC tag: admin.tasks.open");
	},
);
