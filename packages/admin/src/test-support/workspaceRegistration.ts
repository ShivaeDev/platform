import { adminPages } from "#server/adminPages.ts";
import { serveAdminPage } from "#server/serveAdminPage.ts";
import { ExportReads } from "#test/ExportReads.ts";
import { FakeUsers } from "#test/FakeUsers.ts";
import { Users } from "#test/pages.ts";
import { WorkspaceAdmin } from "#test/WorkspaceAdmin.ts";
import { WorkspaceExports, Workspaces } from "#test/workspaces.ts";

export const workspaceRegistration = adminPages(
	serveAdminPage(Workspaces, WorkspaceAdmin),
	serveAdminPage(Users, FakeUsers),
	serveAdminPage(WorkspaceExports, ExportReads),
);
