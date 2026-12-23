import { createContext, createElement, type ReactNode } from "react";

export const SubjectContext = createContext<string | undefined>(undefined);

export interface ActingForProps {
	readonly children?: ReactNode;
	readonly subject: string;
}

export function ActingFor({ children, subject }: ActingForProps): ReactNode {
	// Another account starts everything below afresh, so a form never saves for one person what was typed for another.
	return createElement(SubjectContext.Provider, { key: subject, value: subject }, children);
}
