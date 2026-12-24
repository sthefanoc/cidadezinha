import { io } from "socket.io-client";
import { healthResponse, probeResponse } from "@cidadezinha/protocol";
export async function probeService() {
  const socket = io({ transports: ["websocket"], reconnection: false });
  try {
    const [response, reply] = await Promise.all([
      fetch("/health", { signal: AbortSignal.timeout(5000) }),
      socket.timeout(5000).emitWithAck("probe", { version: 1 }),
    ]);
    const result = probeResponse.parse(reply);
    return (
      response.ok &&
      healthResponse.safeParse(await response.json()).success &&
      "status" in result
    );
  } catch {
    return false;
  } finally {
    socket.disconnect();
  }
}
void probeService().then((ok) => {
  document.documentElement.dataset.service = ok ? "ready" : "unavailable";
});
