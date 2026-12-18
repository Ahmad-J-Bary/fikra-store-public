import { createFileRoute } from "@tanstack/react-router";

import { handleAgentMailEvent, verifyAgentMailWebhook } from "@/shared/lib/agentmail";

/**
 * AgentMail delivers every event of the agent inbox here. Register this URL as
 * a webhook with the event type `message.received` and put its signing secret in
 * AGENTMAIL_WEBHOOK_SECRET. The signature is checked on the raw body first, so a
 * spoofed request can never trigger a reply.
 */
export const Route = createFileRoute("/webhooks/agentmail")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawBody = await request.text();
        let event;
        try {
          event = verifyAgentMailWebhook(rawBody, request.headers);
        } catch (error) {
          console.error("AgentMail webhook rejected:", error);
          return new Response("Invalid AgentMail signature", { status: 400 });
        }
        // AgentMail retries a delivery that times out, so answer at once and
        // send the reply in the background.
        void handleAgentMailEvent(event).catch((error: unknown) => {
          console.error("AgentMail auto-reply failed:", error);
        });
        return new Response(null, { status: 204 });
      },
    },
  },
});
