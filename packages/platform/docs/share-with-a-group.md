# Share with a group

Ada adds milk, and Ben, who stands in the shop, sees it and ticks it off. The list belongs to neither of them. It belongs to their flat, and so it is with a club, a family or a team: whoever is a member sees and changes everything of the group, and nobody else sees anything.

This guide builds the flat. Read [add a feature](./add-a-feature.md) first, because the pieces are the same.

Decide one thing before you start, because the tables follow from it: can somebody be in several groups at once? Here everybody lives in one flat. [The last section](#when-somebody-is-in-several-groups) says what changes otherwise.

## 1. The group and its members

`src/modules/flat/model.ts`:

```ts
import { Schema } from "effect";
import { collection } from "@shivaedev/changes/keys.ts";

export const FlatName = Schema.Struct({ name: Schema.Trim.check(Schema.isNonEmpty({ message: "Give your flat a name" }), Schema.isMaxLength(60)) });
export const InviteCode = Schema.Struct({ code: Schema.String });
export const Flatmate = Schema.Struct({ userId: Schema.String });

export const flats = collection("flats", Schema.Number);
export const flatMembers = collection("flat_members", Schema.String, { flatId: Schema.Number });
```

The migration makes the person the key of a membership, so that nobody lives in two flats:

```ts
yield* sql`create table flats (
	id serial primary key,
	name text not null,
	invite_code text not null unique
)`;
yield* sql`create table flat_members (
	user_id text primary key references ${sql(userReference.table)} (${sql(userReference.column)}) on delete cascade,
	flat_id integer not null references flats (id) on delete cascade,
	joined_at timestamptz not null
)`;
yield* sql`create index flat_members_flat_idx on flat_members (flat_id)`;
```

`owner` marks the person whose membership this is. It is in the copy of their data and goes with their account, and `groupLosesIt` says that the flat can do without it then. `sharedWith` marks the group, and `bucket` tells a change in this flat from one in another:

```ts
class StoredMember extends Model.Class<StoredMember>("StoredFlatMember")({
	flatId: sharedWith(bucket(Schema.Int)),
	joinedAt: Schema.DateTimeUtcFromDate,
	userId: owner(Schema.String, { groupLosesIt: true }),
}) {}

export const MembersRepository = defineRepository(StoredMember, { idColumn: "userId", table: flatMembers });
```

## 2. One place that knows the group of whoever asks

Everything else asks this file, `src/modules/flat/server/own.ts`. The browser never says which flat it means, so nobody can name somebody else's.

```ts
export const findOwnFlat = Effect.fn("Flat.findOwnFlat")(function* () {
	const members = yield* MembersRepository;
	const { id } = yield* SessionUser;
	const member = yield* members.findById(id).pipe(Effect.catchNoSuchElement);
	return Option.map(member, ({ flatId }) => flatId);
});

const ownFlat = Effect.fn("Flat.ownFlat")(function* () {
	return yield* Option.match(yield* findOwnFlat(), {
		onNone: () => Effect.fail(new NotFound({ message: "You are not in a flat yet" })),
		onSome: Effect.succeed,
	});
});
```

A query uses `findOwnFlat` and answers with nothing for somebody who is new.

A command decides by what it reads, such as who is a member, and another one may change exactly that at the same moment. So whatever changes something in a flat waits for its turn, and then looks again:

```ts
export function waitForFlat(flatId: number) {
	return advisoryXactLock(`flat:${flatId}`);
}

export const ownFlatToChange = Effect.fn("Flat.ownFlatToChange")(function* () {
	yield* waitForFlat(yield* ownFlat());
	return yield* ownFlat();
});
```

**Every command takes its flat from `ownFlatToChange`, inside `transact()`.** `transact()` alone does not do this: when the last two leave in the same second, each still sees the other, and the flat stays for ever with nobody in it. [`advisoryXactLock`](../../sql/README.md#save-several-things-together) lets go when the transaction ends, and other flats do not wait.

## 3. What the group shares

A thing to buy belongs to the flat, so mark the flat with `sharedWith`. Every list then names the flat, and one thing is found, changed and deleted by its id together with the flat. Code that leaves the flat out does not compile:

```ts
import { bucket } from "@shivaedev/changes/buckets.ts";

class StoredItem extends Model.Class<StoredItem>("StoredShoppingItem")({
	addedBy: Schema.NullOr(Schema.String),
	flatId: sharedWith(bucket(Schema.Int)),
	id: Model.Field({ json: Schema.Int, select: Schema.Int, update: Schema.Int }),
	name: ItemName.fields.name,
}) {}

export const ShoppingRepository = defineRepository(StoredItem, { table: items });
```

This table has no `owner`. That mark is for a row that goes when one person deletes their account:

- On `addedBy`, it would take Ada's milk off Ben's list together with her account. She only wrote it, so leave `addedBy` unmarked and nullable, with `on delete set null` in the migration.
- On a `createdBy` of the flat itself, it would take the whole flat along, with everybody's things.
- On `flatId`, it would look for a person with the flat's id, and the things would be in nobody's copy.

```ts
yield* shopping.findMany({ orderBy: { direction: "asc", field: "id" }, where: { flatId } });
yield* shopping.update({ flatId, id, name }, { columns: ["name"] });
yield* shopping.delete({ flatId, id });
```

The compiler sees that you name a flat, not whose it is. Take `flatId` from chapter 2, also for an `insert`, and never from the payload:

```ts
export const Add = command("add", {
	payload: ItemName,
	*run({ name }) {
		const shopping = yield* ShoppingRepository;
		const { id: addedBy } = yield* SessionUser;
		yield* ownFlatToChange().pipe(
			Effect.flatMap((flatId) => shopping.insert({ addedBy, flatId, name })),
			transact(),
		);
	},
});
```

**Every flatmate may change every row, unless you check.** Where only one of them may, such as whoever borrowed the drill, read the row and compare before you write. When their account is gone, `borrowerId` is null, and somebody else has to be able to bring the drill back:

```ts
const { borrowerId } = yield* loans.findById({ flatId, id });
if (borrowerId !== null && borrowerId !== userId) {
	return yield* new Forbidden({ message: "Somebody else has it" });
}
```

Name the `columns` in each `update`. Without them it writes the whole row back as it was read, and takes away what a flatmate changed in another column meanwhile.

To show who added something, ask `UserDirectory` for [the names](../../identity/README.md#point-your-tables-at-a-person).

## 4. Start, invite, join

Whoever starts the flat is its first member, in the same transaction:

```ts
export const Start = command("start", {
	payload: FlatName,
	*run({ name }) {
		const flats = yield* FlatRepository;
		const members = yield* MembersRepository;
		const { id: userId } = yield* SessionUser;
		yield* Effect.gen(function* () {
			const { id: flatId } = yield* flats.insert({ inviteCode: yield* inviteCode, name });
			yield* members.insert({ flatId, joinedAt: yield* DateTime.now, userId });
		}).pipe(transact());
	},
});
```

`inviteCode` is [a code that nobody can guess](../../server/README.md#make-a-code-that-nobody-can-guess). Joining looks the flat up by that code and never by its id. `invitedFlat(code)` is a `findOne` that fails with `NotFound`. It runs once more after the wait, because the code may just have changed:

```ts
export const Join = command("join", {
	payload: InviteCode,
	*run({ code }) {
		const members = yield* MembersRepository;
		const { id: userId } = yield* SessionUser;
		yield* Effect.gen(function* () {
			yield* waitForFlat((yield* invitedFlat(code)).id);
			const { id: flatId } = yield* invitedFlat(code);
			const own = yield* findOwnFlat();
			if (Option.isNone(own)) {
				yield* members.insert({ flatId, joinedAt: yield* DateTime.now, userId });
			} else if (own.value !== flatId) {
				yield* new PreconditionFailed({ message: "You already live in another flat. Leave it first." });
			}
		}).pipe(transact());
	},
});
```

The link leads to a page of its own. `who: "invited"` sends a visitor to sign up and brings them back:

```ts
export const JoinPage = page("/join/:code", {
	missing: { message: "Ask your flatmates for the new link.", title: "This invitation no longer works" },
	queries: ({ params }) => ({ invitation: api.flat.invitation.query({ code: params.code }) }),
	title: "You are invited",
	view: (h, { goTo, invitation: { name }, params }) =>
		h.main(
			h.h1(`Join ${name}`),
			Button(h, "Join", { onDone: goTo(AppRoute.ShoppingPage.href(), { instead: true }), runs: send(api.flat.join, { code: params.code }) }),
		),
	who: "invited",
});
```

The `invitation` query shows a stranger with the link what they join, so let it answer with little more than the name.

The link that somebody sends starts with `hostOrigin()` from `@shivaedev/client/hostOrigin.ts`, as in `` `${hostOrigin()}${AppRoute.JoinPage.href({ params: { code } })}` ``. In a phone app the page's own address is the phone.

## 5. Leave and remove

Removing somebody also changes the code, or the old link would let them back in. When the last one leaves, the flat goes too, because nobody could reach or delete its things any more:

```ts
export const depart = Effect.fn("Flat.depart")(function* (flatId: number, userId: string) {
	const flats = yield* FlatRepository;
	const members = yield* MembersRepository;
	yield* members.delete({ flatId, userId });
	if ((yield* members.count({ where: { flatId } })) === 0) {
		return yield* flats.delete(flatId);
	}
	yield* flats.updateVoid({ id: flatId, inviteCode: yield* inviteCode }, { columns: ["inviteCode"] });
});

export const Remove = command("remove", {
	payload: Flatmate,
	*run({ userId }) {
		yield* ownFlatToChange().pipe(
			Effect.flatMap((flatId) => depart(flatId, userId)),
			transact(),
		);
	},
});
```

Deleting an account takes away the membership but never calls `Remove`, so the flat of somebody who lived alone would stay. Call `depart` in a [`beforeAccountDeletion`](../../identity/docs/personal-data.md#hand-over-what-others-still-need) too:

```ts
// src/modules/flat/server/handOver.ts, and beforeAccountDeletion: handOver in the registration
export const handOver = Effect.fn("Flat.handOver")(function* (userId: string) {
	const members = yield* MembersRepository;
	const member = yield* members.findById(userId).pipe(Effect.catchNoSuchElement);
	if (Option.isSome(member)) {
		const { flatId } = member.value;
		yield* waitForFlat(flatId);
		yield* depart(flatId, userId);
	}
});
```

Then ask what else ends when somebody goes:

- **Who decides then?** Here everybody may remove everybody, which suits a flat. A club wants an organiser: add a `role` to the member, and check it in this command. When the last organiser leaves, `depart` gives the role to somebody else, and the command that changes roles refuses to take it from the last one.
- **What do they still have or owe?** A drill that is still at their home stays borrowed, and a debt stays too, because those rows belong to the group like the milk: no `owner`, and a nullable `borrowerId` that becomes null. Show that as "Somebody who left". Only the column is emptied: an address or a phone number that they typed into a row which stays is still there for everybody, so let `depart` empty that field. Let `depart` take back only what nobody waits for, such as a reservation for next week.
- **What do the others lose?** Say it in the dialog before they press, with `asks`: "Ben still owes you 20 €, and that is forgotten" stops more than "This cannot be undone".
- **What does the next one see?** Whoever joins later reads everything that is there. Where that is not meant, compare with `joinedAt`.

## 6. The screens that people forget

- **Somebody without a group** comes to the first page and has nothing to see. Show the form that starts one, and say that an invitation gets them into one that exists.
- **Somebody alone in the group** cannot share anything yet. Put the invitation where they look anyway, not only on a page about the flat.
- **A phone** sends a link best through its own share sheet: [`canShare` and `share`](../../native/README.md#share-a-link) open it, and `CopyButton` from `@shivaedev/kit/CopyButton.ts` is for everything else.

## 7. Prove it

Four stories cover what matters. Ada looks at the screen, and the others act through clients of their own:

1. Ben starts a flat and adds milk. Ada opens his invitation, joins and sees the milk.
2. Cleo lives elsewhere. She does not see the milk, and ticking it by its id is refused as not found.
3. Ada removes Ben. His list is empty, and the old link does not let him back in.
4. Ben deletes his account. Ada still sees everything she saw before, without his name, and only his photos are gone.

When the group does something per day, such as a plan for the week, [a day is a person's](../../identity/docs/account-day.md), and two flatmates who travel have different ones. Give the flat a time zone of its own and [count by that](../../identity/docs/account-day.md#the-day-at-a-place).

## When somebody is in several groups

- The key of a membership is `(flat_id, user_id)`, and `idColumn` names both. **With `idColumn: "userId"` alone, a new role applies in every group of that person.**
- The page's address says which group is open, such as `/flats/:flatId`, and every query and command takes that id.
- An id from the browser proves nothing. In place of `ownFlat()`, each query and each command calls `memberOf` first, and a command calls `waitForFlat(payload.flatId)` before it. `memberOf` gives the id back, so that everything after it uses the one that was checked:

```ts
export const memberOf = Effect.fn("Flat.memberOf")(function* (asked: number) {
	const members = yield* MembersRepository;
	const { id: userId } = yield* SessionUser;
	const [member] = yield* members.findMany({ limit: 1, where: { flatId: asked, userId } });
	return member === undefined ? yield* new Forbidden({ message: "You are not in this flat" }) : member.flatId;
});

const flatId = yield* memberOf(payload.flatId);
```

`memberOf` fails with `Forbidden`, also for a group that does not exist, so that nobody learns which ones do. `Forbidden` takes the list off the screen of somebody who is removed while it is open. After `NotFound` a page keeps showing what it had read before.

`handOver` goes through all of them. It waits for each flat first, so a `depart` that asks what role the person has there reads it after the wait:

```ts
export const handOver = Effect.fn("Flat.handOver")(function* (userId: string) {
	const members = yield* MembersRepository;
	const theirs = yield* members.findMany({ where: { userId } });
	yield* Effect.forEach(theirs, ({ flatId }) => Effect.andThen(waitForFlat(flatId), depart(flatId, userId)), { discard: true });
});
```

Write one story with a stranger who sends the other flat's id, for each command that takes one, `insert` and `delete` included.

A list of what is mine or my household's is two reads, `{ userId }` and `{ householdId: { in: mine } }`, put together by id. A screen then updates for these rows only.
