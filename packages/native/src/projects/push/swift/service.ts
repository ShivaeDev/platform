export const SWIFT_SERVICE = `import UserNotifications

// Runs for each notification before the phone shows it. What it cannot open stays the placeholder that came in the open.
class NotificationService: UNNotificationServiceExtension {
    override func didReceive(_ request: UNNotificationRequest, withContentHandler show: @escaping (UNNotificationContent) -> Void) {
        guard let sealed = request.content.userInfo["s"] as? String,
              let key = PushKey.read(),
              let message = PushMessage.open(sealed, key: key),
              let content = request.content.mutableCopy() as? UNMutableNotificationContent else {
            show(request.content)
            return
        }
        content.title = message.t
        content.body = message.b
        content.categoryIdentifier = message.c ?? ""
        content.threadIdentifier = message.k ?? ""
        content.userInfo = ["push": ["a": message.a, "i": message.i, "r": message.r].compactMapValues { $0 }]
        show(content)
    }
}
`;
