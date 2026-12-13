import type { ClientModule } from "#client/module.ts";
import type { SessionRouting } from "#client/sessionRouter.ts";
import type { SessionBackend } from "#test/session-app/backend.ts";
import {
	blogModule,
	clockModule,
	countHomeModule,
	countShellModule,
	crashingModule,
	deskModule,
	guardedMarketingModule,
	journalModule,
	ledgerModule,
	marketingModule,
	pathlessHomeModule,
	signedInHomeModule,
	vaultModule,
	workspaceShellModule,
} from "#test/session-app/modules.tsx";
import { NotFound, ShellWithCrashBoundary, ShellWithNotices, ShellWithPrivacyScreen } from "#test/session-app/screens.tsx";

export const ROUTINGS = {
	"a notice host of its own in the shell": { routing: { shell: ShellWithNotices }, stops: true },
	"a shell that can hide its pages": { routing: { shell: ShellWithPrivacyScreen } },
	"an error boundary and links in the shell": { routing: { shell: ShellWithCrashBoundary } },
	"its own not-found page": { routing: { notFound: NotFound } },
	"no routing options": { routing: {} },
} satisfies Record<string, { routing: SessionRouting; stops?: true }>;

export type Routing = keyof typeof ROUTINGS;

export const SITES = {
	"a clock page that reads no contract": { home: true, modules: [clockModule] },
	"a home that needs a session": { home: false, modules: [signedInHomeModule] },
	"a home that needs a session and loads the count": { home: false, modules: [countHomeModule] },
	"a ledger layout with an index page and an entry page": { home: true, modules: [ledgerModule] },
	"a marketing blog with a members post that needs a grant": { home: true, modules: [blogModule] },
	"a marketing home and a module home that needs a session": { home: false, modules: [marketingModule, signedInHomeModule] },
	"a marketing home and a module home under a pathless signed-in layout": { home: false, modules: [marketingModule, pathlessHomeModule] },
	"a marketing home and an about page but no home of its own": { home: false, modules: [marketingModule] },
	"a marketing home at / and an about page": { home: true, modules: [marketingModule] },
	"a marketing page that asks for a session": { home: true, modules: [guardedMarketingModule], stops: true },
	"a page that crashes and a page the server refuses": { home: true, modules: [crashingModule] },
	"a shell that reads the workspace": { home: true, modules: [workspaceShellModule] },
	"a shell whose first workspace read fails": { home: true, modules: [workspaceShellModule], workspace: ["InternalServerError"] },
	"a shell, a start page and a vault under a layout that loads the count": {
		home: true,
		modules: [workspaceShellModule, journalModule, vaultModule],
	},
	"a start page linking to a journal that reads the diary": { home: true, modules: [journalModule] },
	"only its own home": { home: true, modules: [] },
	"two ledger modules that each serve a layout and its index page": { home: true, modules: [ledgerModule, ledgerModule], stops: true },
	"two modules that declare the shell's data": { home: true, modules: [workspaceShellModule, countShellModule], stops: true },
	"two modules that serve the same paths": { home: true, modules: [deskModule], stops: true },
} satisfies Record<string, { home: boolean; modules: readonly ClientModule[]; stops?: true; workspace?: SessionBackend["workspaceAnswers"] }>;
