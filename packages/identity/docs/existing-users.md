# Keep the auth tables you have

For an app that already has people and tables of Better Auth, made by Prisma or by hand.

Say what your tables are called. Columns with other names go into `fields` in the same place:

```ts
export const AppAuth = defineAuth({
	options: {
		account: { modelName: "Account" },
		emailAndPassword: { enabled: true },
		session: { modelName: "Session" },
		user: { modelName: "User", fields: { emailVerified: "email_verified" } },
		verification: { modelName: "Verification" },
	},
});
```

People stay signed in, and their passwords work. Your own columns in these tables do no harm.

Then [write a migration](https://github.com/ShivaeDev/platform/tree/main/packages/identity#change-your-auth-options-later). It compares the tables with `AppAuth` and adds only what is missing. It never changes the type of a column: when one is wrong, it stops and says so, and you write that change yourself. Let one tool own these tables from then on.

When the same change brings the first roles, everybody who has none gets the `defaultRole`. Make the first owner with [the `admin` command](https://github.com/ShivaeDev/platform/tree/main/packages/identity#give-people-roles), which keeps their password.

In your migrations, reference the name of your own user table instead of `userReference`.
