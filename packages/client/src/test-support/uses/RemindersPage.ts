// Marginalia, settings: src/modules/reminders/client/WeighInTimes.tsx. The times show only once the phone may tell of a weigh-in, so the second
// query waits for what the first says. Picking a time shows it at once (`usePendingCommand`), and back when it could not be saved.
import { page } from "@shivaedev/client/ui/page.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Checkbox } from "@shivaedev/kit/Checkbox.ts";
import { Select } from "@shivaedev/kit/Select.ts";
import { api } from "#test/uses/api/api.ts";

const TIMES: readonly (readonly [at: string | null, words: string])[] = [
	[null, "Waking"],
	["07:00", "07:00"],
	["08:00", "08:00"],
];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday"];

const Times = part("Times", {
	queries: () => ({ plan: api.reminders.weighIn.query() }),
	view: (h, { coming, plan }) => {
		const { sleepArrives } = plan;
		// A day ticked while another one is being saved adds to that one.
		const { at, weekdays } = coming(api.reminders.planWeighIn).at(-1) ?? plan;
		return [
			Select(h, "When", TIMES, {
				hint: at === null && !sleepArrives && "At 08:00 until your sleep arrives by itself.",
				runs: (chosen) => send(api.reminders.planWeighIn, { at: chosen, weekdays }),
				value: at,
			}),
			...DAYS.map((name, index) => {
				const day = index + 1;
				const others = weekdays.filter((each) => each !== day);
				return Checkbox(h, name, {
					disabled: others.length === 0 && "One day has to stay.",
					runs: (on) => send(api.reminders.planWeighIn, { at, weekdays: on ? [...others, day].toSorted((one, other) => one - other) : others }),
				})
					.key(name)
					.checked(weekdays.includes(day));
			}),
		];
	},
});

export const RemindersPage = page("/reminders", {
	queries: () => ({ news: api.phones.news.query() }),
	title: "Reminders",
	view: (h, { news, title }) => h.main(h.h1(title), news.some(({ kind, wanted }) => kind === "weighIn" && wanted) && Times(h)),
	who: "signedIn",
});
