import { type ComponentType, createContext, createElement } from "react";
import type { AdminShellProps } from "#client/adminApp.ts";
import type { AdminScreenRoute, BesideError } from "#client/screenPage.ts";

export const BesideErrorsContext = createContext<readonly BesideError[]>([]);

export function shellKnowing(screens: readonly AdminScreenRoute[], shell: ComponentType<AdminShellProps>) {
	const value = screens.flatMap(({ besideError }) => besideError ?? []);
	return (props: AdminShellProps) => createElement(BesideErrorsContext.Provider, { value }, createElement(shell, props));
}
