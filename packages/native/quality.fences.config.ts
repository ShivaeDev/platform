import { fence } from "@shivaedev/quality/imports/fence.ts";
import { anything, external, files, folders, modules, packages } from "@shivaedev/quality/imports/fences/selectors.ts";

const shell = files("packages/native/src/client/openShell.ts");
const parts = folders("packages/native/src/client/parts");
const shellCode = folders("packages/native/src/client").except(
	parts,
	files(
		"packages/native/src/client/followResume.ts",
		"packages/native/src/client/nameAppHost.ts",
		"packages/native/src/client/openLogin.ts",
		"packages/native/src/client/sessionCredential.ts",
		"packages/native/src/client/startNative.ts",
	),
);
const declaration = files(
	"packages/native/src/CollectedData.ts",
	"packages/native/src/DeclaredApp.ts",
	"packages/native/src/IosSettings.ts",
	"packages/native/src/asked.ts",
	"packages/native/src/isJavaWord.ts",
	"packages/native/src/isPurposeName.ts",
	"packages/native/src/keysOf.ts",
	"packages/native/src/NativeApp.ts",
	"packages/native/src/nativePage.ts",
	"packages/native/src/nativeScheme.ts",
	"packages/native/src/pageHost.ts",
	"packages/native/src/Push.ts",
	"packages/native/src/pushLink.ts",
);
const updates = files(
	"packages/native/src/feed/AskingPhone.ts",
	"packages/native/src/feed/capacitorShell.ts",
	"packages/native/src/feed/PageRelease.ts",
	"packages/native/src/feed/PageVersion.ts",
	"packages/native/src/feed/verifyRelease.ts",
);
// How a page finds its open dialog and closes it, which uses the document alone.
const dialogs = files("packages/contract/src/closeDialog.ts", "packages/contract/src/openDialog.ts");
const pushWire = files("packages/push/src/wire.ts");
// What talks to push over Platform's client, which a page without that client leaves out.
const pushScreens = files(
	"packages/native/src/client/NotificationRow.ts",
	"packages/native/src/client/NotificationSection.ts",
	"packages/native/src/client/NotificationSettingsRow.ts",
	"packages/native/src/client/news/KindRow.tsx",
	"packages/native/src/client/news/NamedKindRow.tsx",
	"packages/native/src/client/news/NotificationPanel.tsx",
	"packages/native/src/client/news/PhoneSettingsRow.tsx",
	"packages/native/src/client/phonesModule.ts",
	"packages/native/src/client/phonesPart.ts",
	"packages/native/src/client/parts/push.ts",
	"packages/native/src/client/useNotificationOffer.ts",
);
const pushScreensByEffect = folders("packages/native/src/client/ui");
const plugins = modules("@aparajita/capacitor-secure-storage", "@capacitor/app", "@capacitor/core");
const partPlugins = modules(
	"@capacitor/haptics",
	"@capacitor/push-notifications",
	"@capawesome/capacitor-app-update",
	"@capgo/capacitor-native-navigation",
	"@capgo/capacitor-updater",
);

export default [
	fence("native-shell-knows-only-the-phone")
		.because("An app whose client is not Platform's builds on the shell, so the shell reaches the phone's plugins and the declaration only.")
		.from(shell)
		.mayNotReach(anything.except(shellCode, declaration, dialogs, plugins, modules("effect")))
		.demonstratedBy({
			illegal: ["packages/native/src/client/openShell.ts", "packages/contract/src/resume.ts"],
			legal: ["packages/native/src/client/openShell.ts", external("@capacitor/app")],
		}),
	fence("native-client-never-imports-the-projects")
		.because("The phone's page ships what the client reaches, so it reaches no code that generates the projects and nothing of the host.")
		.from(folders("packages/native/src/client").except(pushScreens, pushScreensByEffect))
		.mayNotReach(
			anything.except(
				folders("packages/native/src/client"),
				declaration,
				updates,
				files("packages/native/src/nativePush.ts"),
				pushWire,
				packages("access", "changes", "contract", "errors", "form", "identity", "service"),
				plugins,
				partPlugins,
				modules("effect", "react"),
			),
		)
		.demonstratedBy({
			illegal: ["packages/native/src/client/startNative.ts", "packages/native/src/sync.ts"],
			legal: ["packages/native/src/client/startNative.ts", "packages/contract/src/namedHost.ts"],
		}),
	fence("native-push-screens-never-import-a-server")
		.because("The phones module and the screens for notifications ship to browsers, so they reach push only through its generated contract.")
		.from(pushScreens)
		.mayNotReach(folders("packages/push/src/server"), folders("packages/native/src").except(folders("packages/native/src/client"), declaration))
		.demonstratedBy({
			illegal: ["packages/native/src/client/phonesModule.ts", "packages/push/src/server/PushDevices.ts"],
			legal: ["packages/native/src/client/phonesModule.ts", "packages/native/src/client/pushPermission.ts"],
		}),
	fence("native-client-leaves-out-its-parts")
		.because("An app ships an optional part only when its phone entry imports it, so nothing else in the client reaches a part or its plugin.")
		.from(folders("packages/native/src/client").except(parts))
		.mayNotReach(parts, partPlugins, updates)
		.demonstratedBy({
			illegal: ["packages/native/src/client/startNative.ts", "packages/native/src/client/parts/haptics.ts"],
			legal: ["packages/native/src/client/parts/haptics.ts", "packages/native/src/client/lightTap.ts"],
		}),
];
