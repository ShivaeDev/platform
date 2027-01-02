import { STANDING_TYPE } from "@shivaedev/push/wire.ts";

// Capacitor's router knows a notification by the server it came from, which one that the app put back no longer has. So the app and not the
// router decides whose it is.
export function swiftCenter(): string {
	return `final class PushCenter: NSObject, UNUserNotificationCenterDelegate {
    static let shared = PushCenter()

    private var router: NotificationRouter?
    private var early: [UNNotificationResponse] = []
    private var sending: Set<String> = []

    // The app does this while it launches, because iOS launches it without a page for a button that runs in the background.
    func start() {
        UNUserNotificationCenter.current().delegate = self
        if #available(iOS 18.0, *) {
            tellStarts()
        }
    }

    // iOS says where something can stand on this phone after the launch and whenever it changes. The page reads it with each registration.
    @available(iOS 18.0, *)
    private func tellStarts() {
        Task { @MainActor in
            for await _ in Activity<${STANDING_TYPE}>.pushToStartTokenUpdates where PushKey.read() != nil {
                UIApplication.shared.registerForRemoteNotifications()
            }
        }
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
            show(notification.request.content.interruptionLevel == .passive ? [.list] : [.banner, .list, .sound])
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
        // A button is named by its place, and only one that opens something brought a route.
        let button = Int(response.actionIdentifier)
        let opens = button.flatMap { message?["o\\($0)"] }
        if let message, let button, opens == nil {
            answer(response, message, button, done)
            return
        }
        if let route = opens ?? message?["r"], response.actionIdentifier != UNNotificationDismissActionIdentifier, let link = PushHost.link(to: route) {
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
}
`;
}
