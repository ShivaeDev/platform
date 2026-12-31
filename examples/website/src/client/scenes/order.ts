import { Schema } from "effect";

export const ADDS = {
	bell: "Reminds me on Fridays.",
	chart: "With a chart.",
	live: "Updates live.",
	login: "With log-in.",
	phone: "On my phone.",
} as const;
export const WISH = "keeps my shopping list";
const START = 'Start with "pnpm create @shivaedev/app my-app" and read its AGENTS.md.';

export type Add = keyof typeof ADDS;
export const Add = Schema.Literals(["phone", "login", "live", "bell", "chart"]);

// The one prompt of the page: the first scene fills it, the second names the flower after it, and the last one hands it over.
export const Order = Schema.Struct({ adds: Schema.Array(Add), wish: Schema.String });
type Order = typeof Order.Type;

export function wished({ wish }: Pick<Order, "wish">) {
	return (
		wish
			.replaceAll(/\s+/gu, " ")
			.trim()
			.replace(/[\s.!?]+$/u, "") || WISH
	);
}

export function isOwn(order: Pick<Order, "wish">) {
	return wished(order) !== WISH;
}

export function promptOf(order: Order) {
	return ["Build me an app with Platform.", `It ${wished(order)}.`, ...order.adds.map((add) => ADDS[add]), START].join(" ");
}

const FOR_WHOM = /^(?:me|us|you|people|everybody)(?: to)?(?: |$)/iu;
const WHOSE = /^(?:my|the|a|an|our|your) (?=\S)/iu;

// "tracks my gym workouts" is an app called "Gym workouts".
export function appName(order: Pick<Order, "wish">) {
	const wish = wished(order);
	const [, ...rest] = wish.split(" ");
	const what = rest.join(" ").replace(FOR_WHOM, "").replace(WHOSE, "") || wish;
	return `${what.charAt(0).toUpperCase()}${what.slice(1)}`;
}
