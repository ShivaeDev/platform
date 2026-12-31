import { Effect } from "effect";
import { isCallExpression, isIdentifier, isPropertyAccessExpression } from "typescript/ast";
import { defineRule, type SourceFile } from "#rule.ts";
import { applicationSources } from "#rules/stories/applicationSources.ts";
import { nodesWhere, syntaxFindings, unwrapped } from "#rules/stories/syntax.ts";

const MESSAGE =
	'Adds a route that says nowhere who may call it, so it is open to everybody. Write httpRoute(method, path, who, handler) from @shivaedev/identity/server/httpRoute.ts, where who is "signedIn", a permission, or "anybody" for a route without a check. It takes the same handler, hides every param from the log without redactedParams and answers the shared errors, so remove what the route did for that itself. For the signed calls of a service such as Stripe or GitHub, take webhookRoute from @shivaedev/webhooks.';

const ADDS = /^(?:add|addAll|use)$/u;

function addsRoutes({ text }: SourceFile) {
	return text.includes("HttpRouter.");
}

export const openRoutes = defineRule({
	check: (inputs) =>
		Effect.flatMap(applicationSources(inputs, addsRoutes), (sources) =>
			syntaxFindings(
				sources,
				(source) =>
					nodesWhere(source, isCallExpression).filter(({ expression }) => {
						const callee = unwrapped(expression);
						return (
							isPropertyAccessExpression(callee)
							&& ADDS.test(callee.name.text)
							&& isIdentifier(callee.expression)
							&& callee.expression.text === "HttpRouter"
						);
					}),
				MESSAGE,
			),
		),
	description: "An application adds its own routes with httpRoute, which says who may call each one. Tests are left alone.",
	id: "boundaries/open-routes",
});
