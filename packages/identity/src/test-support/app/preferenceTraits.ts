import { Effect } from "effect";
import { started } from "#test/app/state.ts";
import { app, configured } from "#test/app/story.ts";

function savedZones(line: string, people: Readonly<Record<string, string>>) {
	return app.trait("accounts", `${line} ${JSON.stringify(people)}`, (state) =>
		Effect.forEach(
			Object.entries(people),
			([name, timezone]) =>
				started(state).preferences.set(state.accounts.get(name)?.user.id ?? name, { locale: "en-US", timezone, units: "imperial" }),
			{ discard: true },
		),
	);
}

export function livesIn(people: Readonly<Record<string, string>>) {
	return savedZones("the saved timezones are", people);
}

export function movedTo(people: Readonly<Record<string, string>>) {
	return savedZones("today these people changed their saved timezones to", people);
}

export function dayStartsAt(time: `${number}:${number}`) {
	const [hours = 0, minutes = 0] = time.split(":").map(Number);
	return configured(`the app starts each day at ${time}`, (settings) => {
		settings.dayStart = hours * 60 + minutes;
	});
}
