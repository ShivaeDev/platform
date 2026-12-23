import { authEmailQueue } from "@shivaedev/email/server/authEmailQueue.ts";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { AppAccess } from "#AppAccess.ts";
import { User } from "#roles/User.ts";

export const AppAuth = defineAuth({
	defaultRole: User.name,
	options: {
		emailAndPassword: { enabled: true },
		user: { changeEmail: { enabled: true } },
	},
	roles: AppAccess,
});

export const AuthEmails = authEmailQueue({
	paths: {
		AccountAlreadyExists: "/sign-in",
		ApproveEmailChange: "/api/auth/verify-email",
		ConfirmAccount: "/api/auth/verify-email",
		ConfirmNewAddress: "/api/auth/verify-email",
		ResetPassword: "/reset-password",
	},
});

export const authEmailsRegistration = AuthEmails.registration satisfies AppModule;
