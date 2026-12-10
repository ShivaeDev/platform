import { expect } from "vitest";
import { pageHost } from "#test/pageHost.ts";

for (const path of ["/admin/workspaces", "/admin/workspaces/studio", "/admin/workspaces/studio?tab=members", "/admin/workspaces/"]) {
	pageHost.it(`a role holding only workspaces.read loads ${path}`, [], function* ({ openDocument }) {
		expect(yield* openDocument(path, "workspace-reader")).toStrictEqual({ body: `<main>App: ${path}</main>`, status: 200 });
	});
	for (const role of ["viewer", "auditor", undefined] as const) {
		pageHost.it(`${role ?? "a visitor"} is refused the document ${path}`, [], function* ({ openDocument }) {
			expect(yield* openDocument(path, role)).toMatchObject({ body: "", status: role === undefined ? 401 : 403 });
		});
	}
}

for (const [role, answer] of [
	["workspace-reader", "Workspace studio"],
	["viewer", "forbidden"],
	["auditor", "forbidden"],
] as const) {
	pageHost.it(`${role} receives ${answer} from the registered workspace RPC`, [], function* ({ readWorkspace }) {
		expect(yield* readWorkspace(role)).toBe(answer);
	});
}

pageHost.it("an unregistered admin document is not served", [], function* ({ openDocument }) {
	expect(yield* openDocument("/admin/workspaces/studio/settings", "workspace-reader")).toMatchObject({ body: "", status: 404 });
});

for (const path of ["/admin", "/admin/"]) {
	for (const [role, status] of [
		["workspace-reader", 200],
		["auditor", 200],
		["viewer", 403],
		[undefined, 401],
	] as const) {
		pageHost.it(`${role ?? "a visitor"} receives ${status} from ${path}, which any page's permission opens`, [], function* ({ openDocument }) {
			expect(yield* openDocument(path, role)).toMatchObject({ status });
		});
	}
}

pageHost.it("an auditor holding only users.read loads the users document", [], function* ({ openDocument }) {
	expect(yield* openDocument("/admin/users", "auditor")).toMatchObject({ status: 200 });
});

for (const [role, status] of [
	["workspace-reader", 403],
	["auditor", 200],
] as const) {
	pageHost.it(`the exports page uses its own grant for ${role}`, [], function* ({ openDocument }) {
		expect(yield* openDocument("/admin/exports", role)).toMatchObject({ status });
	});
}

for (const path of ["/sign-in", "/administration", "/"]) {
	pageHost.it(`a visitor still loads ${path} outside the admin area`, [], function* ({ openDocument }) {
		expect(yield* openDocument(path)).toStrictEqual({ body: `<main>App: ${path}</main>`, status: 200 });
	});
}

for (const method of ["GET", "HEAD"] as const) {
	pageHost.it(`a ${method} for an admin document the viewer may not open is refused and never cached`, [], function* ({ openDocumentHeaders }) {
		expect(yield* openDocumentHeaders("/admin/workspaces", "viewer", method)).toStrictEqual({ cacheControl: "private, no-store", status: 403 });
	});
}

pageHost.it("an unregistered admin document is never cached", [], function* ({ openDocumentHeaders }) {
	expect(yield* openDocumentHeaders("/admin/missing", "workspace-reader")).toStrictEqual({ cacheControl: "private, no-store", status: 404 });
});

// The workspace module declares no middleware, so these prove the permission registration adds to every one of its operations.
for (const [role, answer] of [
	["workspace-reader", "Workspace studio"],
	["viewer", "forbidden"],
	[undefined, "unauthorized"],
] as const) {
	pageHost.it(`${role ?? "a visitor"} receives ${answer} reading through the merged page contracts`, [], function* ({ readFromBrowser }) {
		expect(yield* readFromBrowser(role)).toBe(answer);
	});
}

// Over HTTP the host answers a subscription that passed its permission with WebSocketRequired, so the granted reader shows the permission let it through.
for (const [role, answer] of [
	["workspace-reader", "websocket required"],
	["viewer", "forbidden"],
	["auditor", "forbidden"],
	[undefined, "unauthorized"],
] as const) {
	pageHost.it(`${role ?? "a visitor"} receives ${answer} from the workspace page's live subscription`, [], function* ({ changesFromBrowser }) {
		expect(yield* changesFromBrowser(role)).toBe(answer);
	});
}

for (const [role, answer] of [
	["workspace-reader", "Archived studio"],
	["viewer", "forbidden"],
	["auditor", "forbidden"],
	[undefined, "unauthorized"],
] as const) {
	pageHost.it(`${role ?? "a visitor"} receives ${answer} from the workspace page's command`, [], function* ({ archiveFromBrowser }) {
		expect(yield* archiveFromBrowser(role)).toBe(answer);
	});
}
