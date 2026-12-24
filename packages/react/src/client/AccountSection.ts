import { createElement, type ReactNode } from "react";
import { ProfilePanel } from "#client/account/ProfilePanel.tsx";

export interface AccountSectionProps {
	// What a guest sees instead of the rows: the way to an account of their own, if the application has one.
	readonly forGuest?: ReactNode;
}

// The name, the email address and the password of the signed-in person.
export function AccountSection({ forGuest }: AccountSectionProps): ReactNode {
	return createElement(ProfilePanel, { forGuest });
}
