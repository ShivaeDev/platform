import { Schema } from "effect";
import { db } from "#test/uses/db.ts";
import { host } from "#test/uses/host/host.ts";
import { own } from "#test/uses/host/own.ts";
import type { GeocoderDown } from "#test/uses/host/refusals.ts";
import { Bottle, LoggedSet, WeighInPlan } from "#test/uses/records.ts";

const { command, query } = host;

export const health = {
	assistant: {
		conversations: query("assistant.conversations", ({ limit }: { readonly limit: number }) => db.chats.slice(0, limit)),
		transcribe: command("assistant.transcribe", { audio: Schema.String }, () => ({ text: "Two eggs and toast" })),
	},
	body: { days: query("body.days", ({ span }: { readonly span: number }) => ({ kilos: 70 + span })) },
	food: { days: query("food.days", ({ span }: { readonly span: number }) => ({ kcal: 2000 + span })) },
	messages: {
		history: query("messages.history", ({ limit }: { readonly limit: number }) => db.messages.slice(0, limit)),
	},
	phones: { news: query("phones.news", (_: undefined) => [{ kind: "weighIn", wanted: db.wantsWeighIn }]) },
	places: {
		setTown: command("places.setTown", { town: Schema.String }, () => null, own<GeocoderDown>()),
		towns: query("places.towns", ({ words }: { readonly words: string }) =>
			["Bremen", "Bremerhaven", "Berlin"].filter((town) => town.toLowerCase().startsWith(words.toLowerCase())),
		),
	},
	reminders: {
		planWeighIn: command("reminders.planWeighIn", WeighInPlan.fields, (plan) => {
			db.weighIn = { ...db.weighIn, ...plan };
			return null;
		}),
		weighIn: query("reminders.weighIn", (_: undefined) => db.weighIn),
	},
	verdicts: {
		history: query("verdicts.history", (_: undefined) => ({ photo: db.eveningPhoto })),
		setEveningPhoto: command("verdicts.setEveningPhoto", { photoId: Schema.NullOr(Schema.String) }, ({ photoId }) => {
			db.eveningPhoto = photoId;
			return null;
		}),
	},
	water: {
		bottles: query("water.bottles", (_: undefined) => db.bottles),
		changeBottle: command("water.changeBottle", Bottle.fields, (bottle) => {
			db.bottles = db.bottles.map((each) => (each.id === bottle.id ? bottle : each));
			return bottle;
		}),
	},
	workouts: {
		logSet: command("workouts.logSet", LoggedSet.fields, (set) => {
			db.logged = [...db.logged, set];
			return set;
		}),
	},
};
