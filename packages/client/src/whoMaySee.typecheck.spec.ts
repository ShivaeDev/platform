import { Effect, identity, Schema } from "effect";
import type { Permission } from "@shivaedev/access/permission.ts";
import { clientContract } from "@shivaedev/contract/clientContract.ts";
import { Forbidden } from "@shivaedev/errors/taxonomy.ts";
import { AuthenticatedUser, MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";
import { delegatedSubject, selfSubject } from "@shivaedev/identity/subject.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { connect } from "#ui/connect.ts";
import { Permitted } from "#ui/Permitted.ts";
import { page } from "#ui/page.ts";
import { part } from "#ui/part.ts";
import { send } from "#ui/send.ts";

const wire = { list: { rejections: {}, success: Schema.Array(Schema.String) }, save: { rejections: {}, success: Schema.Void } } as const;
const shape = { commands: ["save"], payloads: { save: { id: Schema.String } }, queries: ["list"], wire } as const;
const ReadAudit = { name: "audit", strength: "any" } as const satisfies Permission;
const coach = delegatedSubject({ deny: () => new Forbidden({ message: "" }), refusal: Forbidden, service: "x/Coach" });
export const { api } = connect({
	admin: clientContract({ ...shape, middleware: permissionMiddleware(ReadAudit), name: "admin" }),
	body: clientContract({ ...shape, name: "body", subject: coach }),
	mine: clientContract({ ...shape, middleware: AuthenticatedUser, name: "mine" }),
	open: clientContract({ ...shape, middleware: MaybeAuthenticated, name: "open" }),
	self: clientContract({ ...shape, name: "self", subject: selfSubject }),
});

const SelfPart = part("SelfPart", { queries: () => ({ list: api.self.list.query() }), view: (h, { list }) => h.p(list.join()) });
const MinePart = part("MinePart", { queries: () => ({ list: api.mine.list.query() }), view: (h, { list }) => h.p(list.join()) });
const AdminPart = part("AdminPart", { queries: () => ({ list: api.admin.list.query() }), view: (h, { list }) => h.p(list.join()) });
const SomePart = part("SomePart", { view: (h) => AdminPart(h), who: ReadAudit });
const StartsPart = part("StartsPart", { starts: () => send(api.mine.save, { id: "" }), view: () => null });
function own({ id }: { readonly id: string }) {
	return Effect.asVoid(api.mine.save.run({ id }));
}

const at = { title: "t", who: "anybody" } as const;
page("/ok", { ...at, queries: () => ({ list: api.open.list.query() }), view: (h, { list }) => h.p(list.join()) });
// @ts-expect-error It needs somebody who is signed in, or with the permission.
page("/1", { ...at, queries: () => ({ list: api.mine.list.query() }), view: (h, { list }) => h.p(list.join()) });
// @ts-expect-error It needs somebody who is signed in, or with the permission.
page("/2", { ...at, queries: () => ({ list: api.self.list.query() }), view: (h, { list }) => h.p(list.join()) });
// @ts-expect-error It needs somebody who is signed in, or with the permission.
page("/3", { ...at, queries: () => ({ list: api.body.mine.list.query() }), view: (h, { list }) => h.p(list.join()) });
// @ts-expect-error It needs somebody who is signed in, or with the permission.
page("/4", { ...at, view: (h) => MinePart(h) });
// @ts-expect-error It needs somebody who is signed in, or with the permission.
page("/5", { ...at, view: (h) => SelfPart(h) });
// @ts-expect-error It needs somebody who is signed in, or with the permission.
page("/6", { ...at, view: (h) => StartsPart(h) });
// @ts-expect-error It needs somebody who is signed in, or with the permission.
page("/7", { ...at, starts: () => send(api.mine.save, { id: "" }), view: (h) => h.p("") });
// @ts-expect-error It needs somebody who is signed in, or with the permission.
page("/8", { ...at, view: (h) => Button(h, "x", { runs: send(api.mine.save, { id: "" }) }) });
// @ts-expect-error It needs somebody who is signed in, or with the permission.
page("/9", { ...at, view: (h) => Button(h, "x", { runs: send(api.self.save, { id: "" }) }) });
// @ts-expect-error It needs somebody who is signed in, or with the permission.
page("/10", { ...at, view: (h) => Button(h, "x", { runs: send(own, { id: "" }) }) });
// @ts-expect-error It needs somebody who is signed in, or with the permission.
page("/12", { ...at, queries: () => ({ list: [api.mine.list.query()] }), view: (h) => h.p("") });
// @ts-expect-error It needs somebody who is signed in, or with the permission.
page("/13", { queries: () => ({ list: api.admin.list.query() }), title: "t", view: (h) => h.p(""), who: "signedIn" });
// @ts-expect-error It needs somebody who is signed in, or with the permission.
page("/14", { title: "t", view: (h) => AdminPart(h), who: "signedIn" });
page("/14", { title: "t", view: (h) => SomePart(h), who: "signedIn" });
page("/14", { title: "t", view: (h) => [Permitted(h, { part: AdminPart(h), permission: ReadAudit })], who: "signedIn" });
// A command that needs a permission compiles: `can(session, …)` may stand around it, and the server refuses the rest.
page("/15", { title: "t", view: (h) => Button(h, "x", { runs: send(api.admin.save, { id: "" }) }), who: "signedIn" });
page("/16", { starts: () => send(api.admin.save, { id: "" }), title: "t", view: (h) => h.p(""), who: "signedIn" });
// @ts-expect-error It needs somebody who is signed in, or with the permission.
page("/17", { ...at, queries: () => ({ list: identity<null | ReturnType<typeof api.mine.list.query>>(null) }), view: (h) => h.p("") });
page("/18", { title: "t", view: (h) => AdminPart(h), who: ReadAudit });
// @ts-expect-error It needs somebody who is signed in, or with the permission.
page("/19", { ...at, view: (h, { session }) => h.p(session.user.name) });
// @ts-expect-error It needs somebody who is signed in, or with the permission.
page("/20", { ...at, frame: (h, shown) => h.div(shown, MinePart(h)), view: (h) => h.p("") });
page("/21", { queries: () => ({ list: api.body.of("c").list.query() }), title: "t", view: (h) => h.p(""), who: "signedIn" });
// @ts-expect-error It does not say whose data.
page("/22", { queries: () => ({ list: api.body.list.query() }), title: "t", view: (h) => h.p(""), who: "signedIn" });
// @ts-expect-error It does not say whose data.
export const undo = api.body.save.run({ id: "" });
// @ts-expect-error It does not say whose data.
export const sends = send(api.body.save, { id: "" });
