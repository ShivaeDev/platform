import { expect } from "@effect/vitest";
import { serviceParameters } from "#rules/effect/serviceParameters.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { ruleCases } from "#test/ruleCases.ts";
import { repositoryLinks } from "#test/ruleStory.ts";
import { packageRoot } from "#testing/adapters/tree.ts";

const repository = ruleCases.repository(
	effectResolves(),
	repositoryLinks("node_modules/@types/react", `${packageRoot}/../react/node_modules/@types/react`),
);

for (const render of [
	"export function Provider({ connection }: Props): ReactNode { return createElement(RegistryContext.Provider, { value: connection.registry }); }",
	"export const Provider = ({ connection }: Props) => <RegistryContext.Provider value={connection.registry} />;",
	"export const Provider = ({ connection }: Props) => connection.active ? <RegistryContext.Provider value={connection.registry} /> : null;",
]) {
	ruleCases.it(
		"service parameters accepts module-level React connection props beside an Effect body that takes the registry or the props",
		[
			repository.has({
				content: `import { createContext, createElement, type ReactNode } from "react";
import { Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
const RegistryContext = createContext<AtomRegistry.AtomRegistry | undefined>(undefined);
export interface Props {
 readonly connection: { readonly registry: AtomRegistry.AtomRegistry; readonly wiring: string; readonly active?: object };
 readonly connect: (registry: AtomRegistry.AtomRegistry) => unknown;
}
${render}
export const inspect = Effect.fn(function* (registry: AtomRegistry.AtomRegistry) { return registry; });
export const Pretender = Effect.fn(function* (props: Props) { return props.connection; });`,
				path: "src/provider.tsx",
			}),
		],
		function* ({ check }) {
			expect(yield* check(serviceParameters)).toStrictEqual([
				expect.objectContaining({ message: expect.stringContaining("Parameter registry carries a service.") }),
				expect.objectContaining({ message: expect.stringContaining("Parameter props carries a service.") }),
			]);
		},
	);
}
