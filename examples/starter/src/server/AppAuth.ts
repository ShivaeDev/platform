import { authEmailQueue } from "@shivaedev/email/server/authEmailQueue.ts";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { AppAccess } from "#AppAccess.ts";
import { User } from "#roles/User.ts";

export const AppAuth = defineAuth({
	defaultRole: User.name,
	options: {
		emailAndPassword: { enabled: true },
		emailVerification: { sendOnSignUp: true },
		user: { changeEmail: { enabled: true } },
	},
	providers: ["google"],
	roles: AppAccess,
});

export const AuthEmails = authEmailQueue();

export const authEmailsRegistration = AuthEmails.registration satisfies AppModule;
