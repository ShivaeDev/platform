import { quoted } from "#projects/push/quoted.ts";
import { soundFile } from "#projects/push/soundFile.ts";

export function swiftService(host: string): string {
	return `import UniformTypeIdentifiers
import UserNotifications

// iOS draws only buttons that the phone knows, so each new set of words is made known before the notification that has them shows. Words that
// came before are known already.
enum PushButtons {
    private static let most = 100

    static func register(_ buttons: [PushMessage.Button], _ then: @escaping (String) -> Void) {
        guard !buttons.isEmpty else {
            then("")
            return
        }
        let name = buttons.map { [$0.t, $0.o == nil ? "" : "opens", $0.r ?? ""].joined(separator: "\\u{1f}") }.joined(separator: "\\u{1e}")
        let center = UNUserNotificationCenter.current()
        center.getNotificationCategories { known in
            guard !known.contains(where: { $0.identifier == name }) else {
                then(name)
                return
            }
            center.getDeliveredNotifications { delivered in
                let shown = Set(delivered.map(\\.request.content.categoryIdentifier))
                let kept = known.count < most ? known : known.filter { shown.contains($0.identifier) }
                let category = UNNotificationCategory(identifier: name, actions: buttons.enumerated().map { action($0, $1) }, intentIdentifiers: [])
                center.setNotificationCategories(kept.union([category]))
                // Setting them answers nothing, and reading them back waits for it.
                center.getNotificationCategories { _ in then(name) }
            }
        }
    }

    private static func action(_ place: Int, _ button: PushMessage.Button) -> UNNotificationAction {
        guard let reply = button.r else {
            return UNNotificationAction(identifier: String(place), title: button.t, options: button.o == nil ? [] : [.foreground])
        }
        return UNTextInputNotificationAction(
            identifier: String(place), title: button.t, options: [], textInputButtonTitle: button.t, textInputPlaceholder: reply
        )
    }
}

// Runs for each notification before the phone shows it. What it cannot open stays the placeholder that came in the open.
class NotificationService: UNNotificationServiceExtension {
    private var loading: URLSessionDownloadTask?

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
        content.subtitle = message.f ?? ""
        let quiet = message.q == true || message.u == "quiet"
        content.interruptionLevel = quiet ? .passive : message.u == "urgent" ? .timeSensitive : .active
        content.sound = quiet ? nil : Self.sound(message.o)
        content.threadIdentifier = message.k ?? ""
        let opens = (message.m ?? []).enumerated().map { ("o\\($0)", $1.o) }
        content.userInfo = ["push": ["a": message.a, "i": message.i, "r": message.r].merging(opens) { _, new in new }.compactMapValues { $0 }]
        if let file = message.drawing.flatMap({ Bundle.main.url(forResource: $0, withExtension: "png") }),
           let picture = try? UNNotificationAttachment(identifier: "look", url: file) {
            content.attachments = [picture]
        }
        func ready(_ content: UNMutableNotificationContent) {
            PushButtons.register(message.m ?? []) { category in
                content.categoryIdentifier = category
                show(content)
            }
        }
        guard let picture = message.p.flatMap({ URL(string: $0, relativeTo: URL(string: ${quoted(host)})) }) else {
            ready(content)
            return
        }
        loading = URLSession.shared.downloadTask(with: picture) { file, response, _ in
            if let file, let attachment = Self.attachment(file, response) {
                content.attachments = [attachment]
            }
            ready(content)
        }
        loading?.resume()
    }

    // The load that ends here shows the notification without its picture.
    override func serviceExtensionTimeWillExpire() {
        loading?.cancel()
    }

    // iOS tells the kind of a picture by the end of its file's name.
    private static func attachment(_ file: URL, _ response: URLResponse?) -> UNNotificationAttachment? {
        guard let response = response as? HTTPURLResponse, response.statusCode == 200,
              let ending = response.mimeType.flatMap({ UTType(mimeType: $0) })?.preferredFilenameExtension else {
            return nil
        }
        let named = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString).appendingPathExtension(ending)
        guard (try? FileManager.default.moveItem(at: file, to: named)) != nil else {
            return nil
        }
        return try? UNNotificationAttachment(identifier: "picture", url: named)
    }

    // An iPhone that has no such file rings with its own sound.
    private static func sound(_ name: String?) -> UNNotificationSound {
        guard let name else {
            return .default
        }
        return UNNotificationSound(named: UNNotificationSoundName("${soundFile(String.raw`\(name)`)}"))
    }
}
`;
}
