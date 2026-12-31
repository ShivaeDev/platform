import type { AccountRoutes, accountRoutes } from "#accountRoutes.ts";

// Where each page leads, by a link on it or in the mail that it asks for.
interface LeadsTo {
	readonly ConfirmEmail: never;
	readonly ResetPassword: "SignIn";
	readonly SignIn: never;
	readonly SignUp: "ConfirmEmail" | "ResetPassword" | "SignIn";
}

type Own<TRoutes> = AccountRoutes["_tag"] & keyof TRoutes;
type Ready<K extends AccountRoutes["_tag"]> = (typeof accountRoutes)[K];

type Moved<TRoutes> = {
	[K in Own<TRoutes>]: TRoutes[K] extends Ready<K> ? never : `Take ${K} from accountRoutes, because links and mails lead to ${Ready<K>["path"]}`;
}[Own<TRoutes>];

// One at a time, because the compiler prints a sentence in its first line and hides two of them behind the name of their type.
type First<TPages> = "ConfirmEmail" extends TPages ? "ConfirmEmail" : "ResetPassword" extends TPages ? "ResetPassword" : TPages;
type Lacked<K, TRoutes> = K extends keyof LeadsTo ? Exclude<LeadsTo[K], keyof TRoutes> : never;

type Missing<TRoutes> =
	First<Lacked<Own<TRoutes>, TRoutes>> extends infer TPage extends AccountRoutes["_tag"]
		? `Add ${TPage} from accountRoutes, because ${"SignUp" extends keyof TRoutes ? "SignUp" : "ResetPassword"} leads there`
		: never;

type Unfit<TRoutes> = Missing<TRoutes> | Moved<TRoutes>;

export type FittingRoutes<TRoutes> = string extends keyof TRoutes
	? "Hand accountPages the Route.union of your app first, then the function that draws the pages"
	: [Unfit<TRoutes>] extends [never]
		? unknown
		: Unfit<TRoutes>;
