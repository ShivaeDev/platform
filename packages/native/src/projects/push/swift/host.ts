import { ANSWER_PATH } from "@shivaedev/push/wire.ts";
import type { NativeApp } from "#NativeApp.ts";
import { quoted } from "#projects/push/quoted.ts";
import { pushLink } from "#pushLink.ts";

// What the app and its extensions both do with a message: open its route and tell the host which button was pressed.
export function swiftHost(app: NativeApp, host: string): string {
	return `enum PushHost {
    static func link(to route: String) -> URL? {
        let text = ${quoted(pushLink(app, ""))} + route
        return URL(string: text) ?? text.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed).flatMap(URL.init(string:))
    }

    static func post(_ answer: [String: String], _ then: @escaping (Int?, [String: Any]?) -> Void) {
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
