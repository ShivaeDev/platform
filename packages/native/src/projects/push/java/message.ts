export function javaMessage(id: string): string {
	return `package ${id};

import org.json.JSONException;
import org.json.JSONObject;

final class PushMessage {
    final String answer;
    final String body;
    final String id;
    final String json;
    final String route;
    final String set;
    final String tag;
    final String title;

    PushMessage(String json) throws JSONException {
        JSONObject message = new JSONObject(json);
        this.json = json;
        answer = message.optString("a", null);
        body = message.getString("b");
        id = message.getString("i");
        route = message.optString("r", null);
        set = message.optString("c", null);
        tag = message.optString("k", id);
        title = message.getString("t");
    }
}
`;
}
