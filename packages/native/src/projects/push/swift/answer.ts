import { ANSWER_PATH } from "@shivaedev/push/wire.ts";
import { quoted } from "#projects/push/quoted.ts";

// iOS takes a notification away once one of its buttons was pressed, so the app puts it back before it asks the host, without a sound.
export function swiftAnswer(host: string): string {
	return `extension PushCenter {
    private func answer(_ response: UNNotificationResponse, _ message: [String: String], _ done: @escaping () -> Void) {
        let request = response.notification.request
        let id = message["i"] ?? ""
        guard let answer = message["a"], sending.insert(id).inserted else {
            done()
            return
        }
        Self.put(request, title: request.content.title, body: request.content.body, message, buttons: request.content.categoryIdentifier)
        Self.post(["action": response.actionIdentifier, "answer": answer]) { status, reply in
            UNUserNotificationCenter.current().getDeliveredNotifications { delivered in
                DispatchQueue.main.async {
                    self.sending.remove(id)
                    // A newer notification with the same collapse id may have taken the place, and a person may have swiped this one away.
                    let still = delivered.contains { $0.request.identifier == request.identifier && Self.message(in: $0)?["i"] == id }
                    if still, status == 200, let title = reply?["title"] as? String, let body = reply?["body"] as? String {
                        Self.put(request, title: title, body: body, message.filter { $0.key != "a" }, buttons: "")
                    } else if still, status == 204 || status == 410 {
                        UNUserNotificationCenter.current().removeDeliveredNotifications(withIdentifiers: [request.identifier])
                    }
                    done()
                }
            }
        }
    }

    private static func put(_ request: UNNotificationRequest, title: String, body: String, _ message: [String: String], buttons: String) {
        guard let content = request.content.mutableCopy() as? UNMutableNotificationContent else {
            return
        }
        content.title = title
        content.body = body
        content.categoryIdentifier = buttons
        content.interruptionLevel = .passive
        content.sound = nil
        content.userInfo = ["push": message]
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: request.identifier, content: content, trigger: nil))
    }

    private static func post(_ answer: [String: String], _ then: @escaping (Int?, [String: Any]?) -> Void) {
        var request = URLRequest(url: URL(string: ${quoted(`${host}${ANSWER_PATH}`)})!, timeoutInterval: 20)
        request.httpMethod = "POST"
        request.httpBody = try? JSONSerialization.data(withJSONObject: answer)
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        URLSession.shared.dataTask(with: request) { body, response, _ in
            then((response as? HTTPURLResponse)?.statusCode, body.flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] })
        }.resume()
    }
}
`;
}
