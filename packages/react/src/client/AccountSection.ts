import { createElement, type ReactNode } from "react";
import { ProfilePanel } from "#client/account/ProfilePanel.tsx";

// The name, the email address and the password of the signed-in person.
export function AccountSection(): ReactNode {
	return createElement(ProfilePanel);
}
