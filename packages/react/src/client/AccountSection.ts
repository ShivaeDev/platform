import { createElement, type ReactNode } from "react";
import { AccountPanel } from "#client/account/AccountPanel.tsx";

// The name, the email address and the password of the signed-in person.
export function AccountSection(): ReactNode {
	return createElement(AccountPanel);
}
