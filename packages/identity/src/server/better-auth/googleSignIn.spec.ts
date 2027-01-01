import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { sendsEmails, unconfirmed } from "#test/app/emailTraits.ts";
import { googleAnswers, googleKeyReplaced, googleWithoutKeys, signedInYesterday } from "#test/app/googleTraits.ts";
import { NEW_PASSWORD } from "#test/app/signInVerbs.ts";
import { app, passwordMember, signedIn } from "#test/app/story.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";

app.it(
	"Google brings bob to the account that he has, dana to a new one, and nobody into alice's, whose address was never confirmed",
	[googleAnswers, passwordMember("bob"), unconfirmed("alice")],
	function* ({ googleSignIn, storedUsers }) {
		yield* outcomes([
			["bob", () => googleSignIn("bob"), "bob's account"],
			["alice's address", () => googleSignIn("alice"), "account_not_linked"],
			["dana", () => googleSignIn("dana"), "a new account"],
			["everyone stored", () => storedUsers(), ["alice", "bob", "dana"]],
		]);
	},
);

app.it(
	"alice adds Google with another address after she enters her password, signs in with it, and removes it again",
	[googleAnswers, passwordMember("alice")],
	function* ({ addsGoogle, googleSignIn, removesSignIn, waysToSignIn }) {
		yield* outcomes([
			["without her password", () => addsGoogle("alice", "private", ""), "INVALID_PASSWORD"],
			["with a wrong one", () => addsGoogle("alice", "private", "wrong-password"), "INVALID_PASSWORD"],
			["with her password", () => addsGoogle("alice", "private", CURRENT_PASSWORD), "added"],
			["her ways", () => waysToSignIn("alice"), ["password", "GitHub", "Google private@example.test"]],
			["Google with the other address", () => googleSignIn("private"), "alice's account"],
			["she removes it", () => removesSignIn("alice", "Google"), "removed"],
			["her ways after that", () => waysToSignIn("alice"), ["password", "GitHub"]],
			["Google with the other address after that", () => googleSignIn("private"), "a new account"],
		]);
	},
);

app.it(
	"bob, who has no password, adds Google, removes GitHub and keeps Google, his last way in; his Google account cannot join a second account, and nothing joins one that nobody confirmed",
	[googleAnswers, signedIn("bob", "carol"), unconfirmed("alice")],
	function* ({ addsGoogle, removesSignIn, waysToSignIn }) {
		yield* outcomes([
			["his only way", () => removesSignIn("bob", "GitHub"), "failed with precondition failed"],
			["Google", () => addsGoogle("bob", "bob"), "added"],
			["GitHub, once he has Google", () => removesSignIn("bob", "GitHub"), "removed"],
			["Google, now his only way", () => removesSignIn("bob", "Google"), "failed with precondition failed"],
			["his ways", () => waysToSignIn("bob"), ["Google bob@example.test"]],
			["his Google for carol", () => addsGoogle("carol", "bob"), "account_already_linked_to_different_user"],
			["Google for alice", () => addsGoogle("alice", "stranger", CURRENT_PASSWORD), "HTTP 403"],
		]);
	},
);

app.it(
	"on a device where bob signed in yesterday nobody deletes his account or adds a way in, and once he has signed in with Google again he does both",
	[googleAnswers, signedIn("bob"), signedInYesterday("bob")],
	function* ({ addsGoogle, deletesAccountNaming, returnsWithGoogle }) {
		yield* outcomes([
			["a way in for a stranger", () => addsGoogle("bob", "stranger"), "SESSION_NOT_FRESH"],
			[
				"deleting",
				() => deletesAccountNaming("bob", "bob@example.test"),
				"failed with precondition failed: Sign in again before you delete your account.",
			],
		]);

		yield* returnsWithGoogle("bob");

		yield* outcomes([
			["his second Google account", () => addsGoogle("bob", "private"), "added"],
			["deleting", () => deletesAccountNaming("bob", "bob@example.test"), "deleted"],
		]);
	},
);

app.it(
	"an app that nobody gave Google's keys starts, offers everything else, and sends nobody to Google",
	[googleWithoutKeys, sendsEmails()],
	function* ({ googleSignIn, signInOffers }) {
		yield* outcomes([
			[
				"what it offers",
				() => signInOffers(),
				{
					changesEmail: true,
					password: true,
					providers: [
						{ id: "apple", name: "Apple" },
						{ id: "github", name: "GitHub" },
					],
					resetsPassword: true,
				},
			],
			["Google", () => googleSignIn("bob"), "PROVIDER_NOT_FOUND"],
		]);
	},
);

app.it(
	"bob, who came with GitHub, sets a password through the link in his mail and signs in with it",
	[sendsEmails(), signedIn("bob")],
	function* ({ forgotPassword, passwordSignIn, resetsPassword }) {
		yield* outcomes([
			["asking for the link", () => forgotPassword("bob"), "accepted"],
			["the link", () => resetsPassword(NEW_PASSWORD), "accepted"],
			["the new password", () => passwordSignIn("bob", { password: NEW_PASSWORD }), "signed in"],
		]);
	},
);

app.it(
	"once Google refuses the app's secret bob is sent back, and the log has one error that says so, while his wrong password is none",
	[googleAnswers, googleKeyReplaced, passwordMember("bob")],
	function* ({ errors, googleSignIn, passwordSignIn }) {
		yield* outcomes([
			["Google", () => googleSignIn("bob"), "invalid_code"],
			["a wrong password", () => passwordSignIn("bob", { password: "wrong-password" }), "INVALID_EMAIL_OR_PASSWORD"],
			["errors", () => errors(), ["A sign-in provider refused the app or did not answer"]],
		]);
	},
);

app.it(
	"the log and the traces name the provider that bob comes back from, and hide the word in a password link and in an address that nobody knows",
	[googleAnswers, passwordMember("bob")],
	function* ({ diagnosticMentions, gets, googleSignIn, hostStops, linesOf }) {
		yield* googleSignIn("bob");
		yield* gets({}, "/api/auth/reset-password/quietriver?callbackURL=/");
		yield* gets({}, "/api/auth/callback/quietriver");
		yield* gets({}, "/api/auth/quietriver");
		yield* hostStops();
		yield* outcomes([
			[
				"routes",
				() => linesOf("HTTP request"),
				[
					"/api/auth/sign-in/social for undefined",
					"/api/auth/callback/google for undefined",
					"/api/auth/get-session for undefined",
					"/api/auth/reset-password/:token for undefined",
					"/api/auth/callback/:id for undefined",
					"/api/auth/* for undefined",
				],
			],
			["the callback", () => diagnosticMentions("/api/auth/callback/google"), ["logs", "spans"]],
			["the word", () => diagnosticMentions("quietriver"), []],
		]);
	},
);
