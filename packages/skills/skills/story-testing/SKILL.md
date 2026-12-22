---
name: story-testing
description: "Use this skill before you write, review or fix a test, a story or its kit in a Platform app or package, and before you ask for a test or a guard in a review."
metadata:
  author: marvin-bitterlich
  user-invocable: "true"
---

# Story testing

A story is a promise to someone outside the code: when it fails, it tells the next person what a user has lost. Everyone who changes the code later waits for it and reads it, so each story has to be worth that. Write few. Few means none without a purpose, not a low number.

## Name the person first

Before you add a story, name the person and the ordinary action that brings them there. Ask the same before you add the guard, limit, retry or option that the story would prove. Alice saving in two tabs counts. A stranger who posts a huge body to a public page counts. A developer who passes `NaN` does not, nor does our own log collector sending a hostile answer.

If nobody realistic does it, leave out both the code and the story, and do not list the case in the pull request, because a list of skipped cases makes the reader settle them again. Do the same when a reload, a second try by hand or a redeploy puts it right. A name works better than a score for likelihood and severity: a score bends towards the work you already want to do.

Four kinds of harm survive a reload and deserve a story: a person sees or does what they may not, an outsider gains something by hostile input, data is lost, or an error stays hidden. The person is the one who is hurt, not the one who made the mistake. A setting that a developer mistypes needs no story when the mistake refuses everybody, because it shows itself.

An outsider controls less than it seems, so ask two things. Who wrote the input? GitHub's record of a pull request, a PostgreSQL answer and a Railway variable come from services we chose to trust. A file that somebody committed to a fork is a stranger's, even though GitHub delivers it. And what do they gain that ordinary input would not give them? A malformed host name that ends in the same refusal as a well-formed one gains nothing. Whoever already runs scripts in our page, holds the signing key or sits at the developer's own laptop has what the story would protect.

A reviewer owes the same answer. Ask for a test or a guard only when you can write the person and the day into the comment. When a comment asks for one without them and you cannot name them either, decline it in one sentence.

Then name the plausible mistake in this code that the story would catch. Without one, the story cannot fail, or it tests somebody else's promise: Effect, React, PostgreSQL and every package test their own behaviour, and a test helper is proven by the stories that use it.

## Tell each claim once

Most wasted stories are true. They repeat a claim that another story already makes, so look for that story before you write yours, in the other packages too: a story anywhere counts when it runs this code for real. A case earns its own story when it can break while the others still hold. A row in a table is a case as well, and needs a person of its own.

- **Combinations.** Loops nested around `it` run the same code again under another title. Prove each dimension once, if possible inside a story you already have.
- **Limits.** Set a limit far above what any person needs, or leave it out. Tell one story well past it, where a person sees the refusal. Every ordinary story already stays under it, and nobody meets the last byte or millisecond.
- **Tools that report every problem at once.** Give the tool one input with all the problems and check the whole report in one run, as in [`namingPreset.spec.ts`](https://github.com/ShivaeDev/platform/blob/main/packages/quality/src/biome/namingPreset.spec.ts).
- **Shared rules.** The package that owns a refusal, a redaction or a backoff tests its forms. Each place that uses it gets one story that shows it is connected. For access, that story tries every kind of caller that the place could treat differently; when it refuses before it looks at the caller, one is enough.
- **Encodings and transports.** Tell the stories on the one production uses. If people rely on a second one, a single story shows that it works too.
- **One act, many observers.** Act once and check everyone who sees the result.
- **Pure functions.** A calculation with no engine behind it, such as matching an address to a range, gets a plain unit test in the package that owns it, instead of a story in each package that calls it.

A crash is one claim, not a story per kind of crash and per observer. One story tells it, because the package that owns redaction already tests the shapes it handles:

```ts
redaction.it(
	"when a handler dies, everyone who hears of it gets the failure without its secrets",
	[],
	function* ({ crash, defectInServerSpan, defectLogged, defectReported, defectSeenByClient, secretsSeen }) {
		yield* crash("an error defect");

		yield* outcomes([
			["client", () => defectSeenByClient(), [redacted]],
			["error reporter", () => defectReported(), [redacted]],
			["server span", () => defectInServerSpan(), [redacted]],
			["log", () => defectLogged(), [[redacted]]],
			["secrets seen", () => secretsSeen(), { client: [], "error reporter": [], logs: [], "server span": [] }],
		]);
	},
);
```

When you touch a spec that repeats one claim, fold it in the same change. Read its `git log` first: a story that came from a real bug keeps its claim.

## In an app, leave Platform's promises to Platform

Platform's own stories prove these already, so an app does not tell them again:

- the limits on sign-in attempts, the removal of expired sessions, and that the last person who can assign roles keeps that role
- the cache headers of pages, files and calls, and that no other site can frame a page
- the general message that replaces an unexpected error of a call before the browser gets it
- the start that is refused for a wrong setting of the host or of sign-in
- jobs that finish before a stop, and the answer of `/health`

An app tells one short story for each part it connects, through its own screen or address, such as "an error on Alice's page reaches the log under her name". That story breaks when the app forgets the hook, the option or the schedule, which Platform cannot see. A route that the app writes itself, outside its calls, is the app's own promise, with its headers and its errors.

## Stories to copy

The givens are people, there is one act, and the title states every claim. Alice is there to prove that removing Bob does not reach too far ([source](https://github.com/ShivaeDev/platform/blob/main/packages/identity/src/server/better-auth/signInAccess.spec.ts)):

```ts
signInPolicy.it(
	"removing bob from the list refuses his next request and his next sign-in, ends both his sessions, and leaves alice signed in",
	[allowed("alice", "bob"), admittedSession("alice"), admittedSession("bob", ["laptop", "phone"])],
	function* ({ remove, request, signIn, storedSessions }) {
		expect(yield* storedSessions("bob")).toStrictEqual(["laptop", "phone"]);

		yield* remove("bob");

		yield* outcomes([
			["alice's next request", () => request("alice"), "ok"],
			["bob signs in again", () => signIn("bob"), "refused"],
			["bob's next request", () => request("bob"), "unauthorized"],
			["bob's stored sessions", () => storedSessions("bob"), []],
		]);
	},
);
```

A race is two people who act at once on the real database. A race that you can only show by pausing a chosen line of code has no person in it ([source](https://github.com/ShivaeDev/platform/blob/main/packages/sql/src/staleEdits.spec.ts)):

```ts
versions.it(
	"of two people who edit the same version at once, one saves and the other is told",
	[documentSaved("Draft")],
	function* ({ raceEndings, storedDocumentWriter, writersRace }) {
		yield* writersRace();

		yield* outcomes([
			["endings", () => raceEndings(), ["failed with a stale version conflict for 1 at version 0", "saved at version 1"]],
			["stored document", () => storedDocumentWriter(), "the winning writer"],
		]);
	},
);
```

## Make the evidence convince

**The title and the assertions match.** An assertion that the title leaves out is a claim nobody reviewed, and a claim that nothing asserts is false.

**Look from outside.** Assert on the screen, the HTTP answer, the comment on the pull request or the request that another service received. A stored row does not prove that anyone saw it, and a queued job does not prove that it ran. Where nothing outside shows the result, read the row or the log and say so in the readout's name, such as "stored sessions" above. A DOM story proves behaviour, not looks: to claim that something looks right, open the real screen in a browser and say what you saw.

**Givens may be seeded, results may not.** A trait may put rows in the database or mint a session, and its name says what is then true. Whatever the title claims happens through the real engine. Sign in for real in one story per sign-in flow and in the stories about who may sign in. Every other story starts signed in, because an OAuth round trip or a password hash buys nothing there.

**Fake only what is outside.** Your own services and tables run for real. A failure that you can only show by faking them gets no story.

**A story can fail.** Assert the reason of a refusal, so that an unrelated error does not pass for it. Assert the content, not the count. When the claim is a change, assert the state before it as well; without that, "loses every session" may mean that there was none.

**It reads without a key.** Every given is there because the claim needs it. A person has one name everywhere, so `alice` is never also `user` or a generated id. A verb does one thing and names the change, such as `remove("bob")` rather than `setAllowed(["alice"])`. Outcomes are in the words of the domain, such as `"unauthorized"`. A blank line sets the action apart from what comes before and after it.

**It is fast.** Aim for well under a second where the engine allows it. Something heavy, such as a build, an install, a compiler or a generated app, is made once and shared by its stories, or one journey through it checks everything about it. The same goes for a host and its database: a spec file starts them once, and every story begins with people of its own. A story about starting or stopping the host, or about everybody's rows, still gets its own.

Before you write or change a kit, read [kits.md](kits.md): where setup, actions and waits go, and which helper already does each job.
