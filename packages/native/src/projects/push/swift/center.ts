import type { NativeApp } from "#NativeApp.ts";
import type { Push } from "#Push.ts";
import { quoted } from "#projects/push/quoted.ts";
import { pushLink } from "#pushLink.ts";

function categories(actions: NonNullable<Push["actions"]>): string {
	return Object.entries(actions)
		.map(([set, buttons]) => {
			const drawn = buttons.map(
				({ id, opens, title }) =>
					`            UNNotificationAction(identifier: ${quoted(id)}, title: ${quoted(title)}, options: ${opens === true ? "[.foreground]" : "[]"})`,
			);
			return `        UNNotificationCategory(identifier: ${quoted(set)}, actions: [\n${drawn.join(",\n")}\n        ], intentIdentifiers: [])`;
		})
		.join(",\n");
}

function answered(actions: NonNullable<Push["actions"]>): string {
	const names = Object.entries(actions).flatMap(([set, buttons]) =>
		buttons.flatMap(({ id, opens }) => (opens === true ? [] : [quoted(`${set}/${id}`)])),
	);
	return names.join(", ");
}

// Capacitor's router knows a notification by the server it came from, which one that the app put back no longer has. So the app and not the
// router decides whose it is.
export function swiftCenter(app: NativeApp, { actions = {} }: Push): string {
	return `final class PushCenter: NSObject, UNUserNotificationCenterDelegate {
    static let shared = PushCenter()

    private static let answered: Set<String> = [${answered(actions)}]
    private static let categories: Set<UNNotificationCategory> = [
${categories(actions)}
    ]

    private var router: NotificationRouter?
    private var early: [UNNotificationResponse] = []
    private var sending: Set<String> = []

    // The app does this while it launches, because iOS launches it without a page for a button that runs in the background.
    func start() {
        let center = UNUserNotificationCenter.current()
        center.delegate = self
        center.setNotificationCategories(Self.categories)
    }

    // Capacitor's router took the notifications when the page's bridge was made.
    func connect(to router: NotificationRouter) {
        self.router = router
        UNUserNotificationCenter.current().delegate = self
        let waiting = early
        early = []
        waiting.forEach(forward)
    }

    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        willPresent notification: UNNotification,
        withCompletionHandler show: @escaping (UNNotificationPresentationOptions) -> Void
    ) {
        if Self.message(in: notification) != nil || router == nil {
            show([.banner, .list, .sound])
            return
        }
        router?.userNotificationCenter(center, willPresent: notification, withCompletionHandler: show)
    }

    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        didReceive response: UNNotificationResponse,
        withCompletionHandler done: @escaping () -> Void
    ) {
        let message = Self.message(in: response.notification)
        let button = "\\(response.notification.request.content.categoryIdentifier)/\\(response.actionIdentifier)"
        if let message, Self.answered.contains(button) {
            answer(response, message, done)
            return
        }
        if let route = message?["r"], response.actionIdentifier != UNNotificationDismissActionIdentifier, let link = Self.link(to: route) {
            _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: link)
        }
        forward(response)
        done()
    }

    private func forward(_ response: UNNotificationResponse) {
        guard let router else {
            early.append(response)
            return
        }
        if Self.message(in: response.notification) == nil {
            router.userNotificationCenter(UNUserNotificationCenter.current(), didReceive: response, withCompletionHandler: {})
        } else {
            router.pushNotificationHandler?.didReceive(response: response)
        }
    }

    private static func message(in notification: UNNotification) -> [String: String]? {
        notification.request.content.userInfo["push"] as? [String: String]
    }

    private static func link(to route: String) -> URL? {
        let text = ${quoted(pushLink(app, ""))} + route
        return URL(string: text) ?? text.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed).flatMap(URL.init(string:))
    }
}
`;
}
