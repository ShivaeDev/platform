import { DateTime, Effect, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { PEARS_READY, PLACEHOLDER, STORY_START } from "#test/fixture.ts";
import { push } from "#test/push.ts";
import { providers } from "#test/traits.ts";

const START = DateTime.toEpochMillis(STORY_START) / 1000;
const PLUMS = { chip: "Harvest", title: "Pick the plums" };
const Change = Schema.Struct({ aps: Schema.Struct({ "content-state": Schema.Struct({ s: Schema.String }) }) });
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
			["the next reminder, which ends the one before it", () => counts(), { asked: 4, notifications: 3 }],
		]);
	},
);

push.it(
	"a quiet reminder, and one that alice silenced, start to stand on an iPhone without a sound",
	[providers],
	function* ({ appleStanding, deliver, register, silences, tellsOfFrost, tellsOfHarvest }) {
		yield* register("alice", "alice's iPhone");
		yield* silences("alice", "harvest");
		yield* tellsOfFrost("alice", "lemon tree");
		yield* tellsOfHarvest("alice", "plums");
		yield* deliver();

		const starts = (yield* appleStanding()).filter(({ asks }) => asks.startsWith("POST /3/device/"));
		expect(starts.map(({ body }) => body)).toMatchObject([{ aps: { alert: PLACEHOLDER } }, { aps: { alert: PLACEHOLDER } }]);
		expect(JSON.stringify(starts)).not.toContain('"sound"');
	},
);

push.it(
	"what stands changes in place on both phones, also when it changes before it stands, and nothing comes back once the app took it back",
	[],
	function* ({ deliver, pearsAre, received, register, showing, startsDryer, withdrawsPears }) {
		yield* register("alice", "alice's Android", { platform: "android" });
		yield* register("alice", "alice's iPhone");
		function sees() {
			return Effect.all([showing("alice's Android"), showing("alice's iPhone")]);
		}
		function pears(progress: number) {
			return { body: `${progress * 100} % dry`, countdown: PEARS_READY, progress, title: "Pears in the dryer" };
		}
		yield* startsDryer("alice");
		yield* pearsAre("alice", 0.25);
		yield* deliver();
		const early = yield* sees();
		yield* pearsAre("alice", 0.75);
		yield* deliver();
		const later = yield* sees();
		yield* withdrawsPears("alice");
		yield* pearsAre("alice", 1);
		yield* deliver();

		yield* outcomes([
			["changed before it stood", early, [[pears(0.25)], [pears(0.25)]]],
			["changed while it stands", later, [[pears(0.75)], [pears(0.75)]]],
			["taken back", () => sees(), [[], []]],
			["notifications that rang on the iPhone", () => Effect.map(received("alice's iPhone"), ({ length }) => length), 1],
		]);
	},
);

push.it(
	"Apple gets a change on the channel of what stands, sealed, and Google one without a placeholder",
	[providers],
	function* ({ appleStanding, deliver, googleRequests, open, pearsAre, register, startsDryer }) {
		yield* register("alice", "alice's Android", { platform: "android" });
		yield* register("alice", "alice's iPhone");
		yield* startsDryer("alice");
		yield* deliver();
		yield* pearsAre("alice", 0.5);
		yield* deliver();

		const changed = (yield* appleStanding()).at(-1);
		const state = Schema.decodeUnknownSync(Change)(changed?.body).aps["content-state"];
		yield* outcomes([
			["asks", changed?.asks, "POST /4/broadcasts/apps/com.example.notes"],
			["event", changed?.body, { aps: { event: "update", timestamp: START } }],
			["what the iPhone opens", () => open("alice's iPhone", state.s), { g: 0.5, k: "pears" }],
			[
				"Google",
				() => Effect.map(googleRequests("alice's Android"), (requests) => requests.at(-1)?.message),
				{ android: { priority: "normal" }, data: { u: expect.any(String) } },
			],
		]);
	},
);
