import { Schema } from "effect";

export const FEATURE_SENTENCES = {
	bell: "Reminds me on Fridays.",
	chart: "With a chart.",
	live: "Updates live.",
	login: "With log-in.",
	phone: "On my phone.",
} as const;
export const DEFAULT_WISH = "keeps my shopping list";
const FIRST_STEP = 'Start with "pnpm create @shivaedev/app my-app" and read its AGENTS.md.';

export type Feature = keyof typeof FEATURE_SENTENCES;
export const Feature = Schema.Literals(["phone", "login", "live", "bell", "chart"]);

// The app that a visitor asks for on this page. `wish` is what they type after "Build me an app with Platform. It …", and `features` are the features
// they switch on with buttons. Together they make the prompt that the visitor copies for their coding agent.
export const AppOrder = Schema.Struct({ features: Schema.Array(Feature), wish: Schema.String });
type Order = typeof AppOrder.Type;

export function cleanWish({ wish }: Pick<Order, "wish">) {
	const withSingleSpaces = wish.replaceAll(/\s+/gu, " ").trim();
	return withSingleSpaces.replace(/[\s.!?]+$/u, "") || DEFAULT_WISH;
}

export function isOwnWish(order: Pick<Order, "wish">) {
	return cleanWish(order) !== DEFAULT_WISH;
}

export function promptFor(order: Order) {
	const featureSentences = order.features.map((feature) => FEATURE_SENTENCES[feature]);
	return ["Build me an app with Platform.", `It ${cleanWish(order)}.`, ...featureSentences, FIRST_STEP].join(" ");
}

const LEADING_PERSON = /^(?:me|us|you|people|everybody)(?: to)?(?: |$)/iu;
const LEADING_ARTICLE = /^(?:my|the|a|an|our|your) (?=\S)/iu;

// A wish starts with a verb, and the rest of it names the app: one that "tracks my gym workouts" is called "Gym workouts".
export function appName(order: Pick<Order, "wish">) {
	const wish = cleanWish(order);
	const [, ...wordsAfterVerb] = wish.split(" ");
	const name = wordsAfterVerb.join(" ").replace(LEADING_PERSON, "").replace(LEADING_ARTICLE, "") || wish;
	return `${name.charAt(0).toUpperCase()}${name.slice(1)}`;
}
