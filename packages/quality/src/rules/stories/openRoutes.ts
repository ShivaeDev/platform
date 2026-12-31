import { Effect } from "effect";
import { isIdentifier, isPropertyAccessExpression } from "typescript/ast";
import { defineRule, type SourceFile } from "#rule.ts";
import { applicationSources } from "#rules/stories/applicationSources.ts";
import { nodesWhere, syntaxFindings } from "#rules/stories/syntax.ts";

const MESSAGE =
	'Adds a route without saying who may call it. Write httpRoute(method, path, who, handler) from @shivaedev/identity/server/httpRoute.ts, where who is "signedIn", a permission, or "anybody" for no check. It takes the same handler, and for an agent agentRoute(agent) from @shivaedev/http/server/agentRoute.ts. Remove what the route did itself: the session lookup, redactedParams and the answers to shared errors. For the signed calls of a service such as Stripe or GitHub, take webhookRoute from @shivaedev/webhooks.';

// The router itself, an HttpApi, an agent and a folder of files open addresses too.
const OPENS = /^(?:HttpRouter\.(?:HttpRouter|add|addAll|use)|HttpApiBuilder\.layer|AgUiServer\.layerHttp|HttpStaticServer\.layer)$/u;

function addsRoutes({ text }: SourceFile) {
	return /\b(?:AgUiServer|Http(?:Router|ApiBuilder|StaticServer))\./u.test(text);
}

export const openRoutes = defineRule({
	check: (inputs) =>
		Effect.flatMap(applicationSources(inputs, addsRoutes), (sources) =>
			syntaxFindings(
				sources,
				(source) =>
					nodesWhere(source, isPropertyAccessExpression).filter(
						({ expression, name }) => isIdentifier(expression) && OPENS.test(`${expression.text}.${name.text}`),
					),
				MESSAGE,
			),
		),
	description: "An application adds its own routes with httpRoute, which says who may call each one. Tests are left alone.",
	id: "boundaries/open-routes",
});
