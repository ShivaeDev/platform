import { Effect, Schema } from "effect";
import { Command, Router } from "effect/ui";

export class GoTo extends Command.Service<GoTo>()("GoTo", { args: { href: Schema.String } }) {
	static readonly layer = this.toLayer(
		Effect.map(
			Router.Router,
			(router) =>
				({ href }) =>
					router.navigate(href, { replace: true }),
		),
	);
}
