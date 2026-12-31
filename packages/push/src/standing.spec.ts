import { DateTime, Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { PLACEHOLDER, STORY_START } from "#test/fixture.ts";
import { push } from "#test/push.ts";
import { providers } from "#test/traits.ts";

const START = DateTime.toEpochMillis(STORY_START) / 1000;
const PLUMS = { chip: "Harvest", title: "Pick the plums" };
const CHANNELS = "/1/apps/com.example.notes/channels";

push.it(
	"on an iPhone a reminder that the app took back in time never shows, and one that nobody takes back goes after eight hours",
	[],
	function* ({ deliver, register, restartsWithoutKnowing, showing, tellsOfHarvest, timePasses, withdrawsHarvest }) {
		yield* register("alice", "alice's iPhone");
		yield* restartsWithoutKnowing("alice", "alice's iPhone");
		yield* tellsOfHarvest("alice", "pears");
		yield* withdrawsHarvest("alice");
		yield* tellsOfHarvest("alice", "plums");
		yield* deliver();
		const morning = yield* showing("alice's iPhone");
		yield* timePasses("7 hours");
		const afternoon = yield* showing("alice's iPhone");
		yield* timePasses("1 hour");

		yield* outcomes([
			["in the morning", morning, [PLUMS]],
			["seven hours later", afternoon, [PLUMS]],
			["eight hours later", () => showing("alice's iPhone"), []],
		]);
	},
);

push.it(
	"Apple keeps a sealed reminder in sight on a channel of its own, ends it there when the app takes it back, and closes the channel when its time is over",
	[providers],
	function* ({ appleRequests, appleStanding, deliver, open, register, tellsOfHarvest, timePasses, withdrawsHarvest }) {
		yield* register("alice", "alice's iPhone");
		yield* tellsOfHarvest("alice", "plums");
		yield* deliver();
		yield* timePasses("1 hour");
		yield* withdrawsHarvest("alice");
		yield* deliver();
		yield* timePasses("7 hours");

		const [opened, started, ended, closed, ...more] = yield* appleStanding();
		yield* outcomes([
			["opens a channel", opened, { asks: `POST ${CHANNELS}`, body: { "message-storage-policy": 1, "push-type": "LiveActivity" } }],
			[
				"starts it",
				started,
				{
					asks: expect.stringMatching(/^POST \/3\/device\/[\da-f]{64}$/u),
					body: {
						aps: {
							alert: { ...PLACEHOLDER, sound: "default" },
							attributes: { b: PLACEHOLDER.body, t: PLACEHOLDER.title },
							"attributes-type": "StandingNotice",
							"content-state": {},
							event: "start",
							"input-push-channel": "channel-1",
							timestamp: START,
						},
					},
					headers: {
						"apns-expiration": `${START + 14 * 3600}`,
						"apns-push-type": "liveactivity",
						"apns-topic": "com.example.notes.push-type.liveactivity",
					},
				},
			],
			["what the phone opens", () => open("alice's iPhone", started?.sealed ?? ""), { h: PLUMS.chip, k: "harvest", t: PLUMS.title }],
			[
				"ends it",
				ended,
				{
					asks: "POST /4/broadcasts/apps/com.example.notes",
					body: { aps: { "content-state": {}, "dismissal-date": START + 3599, event: "end", timestamp: START + 3600 } },
					headers: { "apns-channel-id": "channel-1", "apns-expiration": `${START + 9 * 3600}`, "apns-push-type": "liveactivity" },
				},
			],
			["closes the channel", closed, { asks: `DELETE ${CHANNELS}`, headers: { "apns-channel-id": "channel-1" } }],
			["asks nothing more", more, []],
			["notifications beside it", () => appleRequests("alice's iPhone"), []],
		]);
	},
);

push.it(
	"when Apple keeps nothing in sight, the reminder comes as a notification, and a phone that takes none is asked no more until it says so again",
	[providers],
	function* ({ appleRefusesChannels, appleRequests, appleStanding, appleStartsNothing, deliver, register, tellsOfHarvest }) {
		function counts() {
			return Effect.all({
				asked: Effect.map(appleStanding(), (requests) => requests.length),
				notifications: Effect.map(appleRequests("alice's iPhone"), (requests) => requests.length),
			});
		}
		yield* register("alice", "alice's iPhone");
		yield* appleRefusesChannels("FeatureNotEnabled");
		yield* tellsOfHarvest("alice", "plums");
		yield* deliver();
		const withoutChannel = yield* counts();
		yield* appleStartsNothing("alice's iPhone", 410, "Unregistered");
		yield* tellsOfHarvest("alice", "pears");
		yield* deliver();
		const refused = yield* counts();
		yield* tellsOfHarvest("alice", "figs");
		yield* deliver();

		yield* outcomes([
			["no channel", withoutChannel, { asked: 1, notifications: 1 }],
			["refused by the phone", refused, { asked: 3, notifications: 2 }],
			["the next reminder", () => counts(), { asked: 3, notifications: 3 }],
		]);
	},
);

push.it("a quiet reminder starts to stand on an iPhone without a sound", [providers], function* ({ appleStanding, deliver, register, tellsOfFrost }) {
	yield* register("alice", "alice's iPhone");
	yield* tellsOfFrost("alice", "lemon tree");
	yield* deliver();

	const [, started] = yield* appleStanding();
	expect(started?.body).toHaveProperty("aps.alert", PLACEHOLDER);
});
