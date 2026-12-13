import { Buffer } from "node:buffer";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "node:process";

import { AgentMailClient } from "agentmail";

/**
 * Server-only: the store agent's own email inbox. It creates the inbox, sends
 * mail from it, replies to the replies that arrive in it, and verifies the
 * signed webhook that delivers them. Never import this from a component: it
 * reads AGENTMAIL_API_KEY and uses node crypto.
 *
 * Env:
 *   AGENTMAIL_API_KEY       API key of the AgentMail organization (see docs.agentmail.to/quickstart).
 *   AGENTMAIL_WEBHOOK_SECRET signing secret ("whsec_...") of the webhook registered for /webhooks/agentmail.
 */

const INBOX_CLIENT_ID = "fikra-store-agent-v1";
const INBOX_DISPLAY_NAME = "FIKRA Store";
/** Svix rejects a signature older than 5 minutes; do the same here. */
const WEBHOOK_TOLERANCE_SECONDS = 5 * 60;
/** Delivery is at least-once, so an event id is remembered to reply only once. */
const HANDLED_EVENTS_LIMIT = 500;
const handledEvents = new Set<string>();

const AUTO_REPLY_TEXT = [
  "شكراً لرسالتك. وصلت رسالتك إلى فريق متجر فكرة، وسنعود إليك في أقرب وقت.",
  "",
  "This is an automatic reply from the FIKRA Store agent.",
].join("\n");

export class AgentMailNotConfiguredError extends Error {}

/** Shape of the fields this project reads from a `message.received` delivery. */
export interface AgentMailWebhookEvent {
  event_type: string;
  event_id: string;
  message?: {
    inbox_id: string;
    message_id: string;
    thread_id?: string;
    from_?: string[];
    subject?: string;
    text?: string;
    extracted_text?: string;
  };
}

let client: AgentMailClient | undefined;
let inbox: { inboxId: string; email: string } | undefined;

export function isAgentMailConfigured(): boolean {
  return Boolean(env["AGENTMAIL_API_KEY"]);
}

function getClient(): AgentMailClient {
  const apiKey = env["AGENTMAIL_API_KEY"];
  if (!apiKey) {
    throw new AgentMailNotConfiguredError("AGENTMAIL_API_KEY is not set.");
  }
  client ??= new AgentMailClient({ apiKey });
  return client;
}

/**
 * The agent inbox. `clientId` makes the create call idempotent, so a retry or a
 * second server process gets the same inbox instead of a new address.
 */
export async function getAgentMailInbox(): Promise<{ inboxId: string; email: string }> {
  if (inbox) return inbox;
  const created = await getClient().inboxes.create({
    clientId: INBOX_CLIENT_ID,
    displayName: INBOX_DISPLAY_NAME,
  });
  inbox = { inboxId: created.inboxId, email: created.email };
  return inbox;
}

/** Sends a new message from the agent inbox and returns its message id. */
export async function sendAgentMail(input: {
  to: string | string[];
  subject: string;
  text: string;
  html?: string;
}): Promise<string> {
  const { inboxId } = await getAgentMailInbox();
  const sent = await getClient().inboxes.messages.send(inboxId, {
    to: input.to,
    subject: input.subject,
    text: input.text,
    ...(input.html === undefined ? {} : { html: input.html }),
  });
  return sent.messageId;
}

/** Replies inside the thread of a received message, so the sender sees one conversation. */
export async function replyToAgentMail(input: {
  inboxId: string;
  messageId: string;
  text: string;
  html?: string;
}): Promise<string> {
  const sent = await getClient().inboxes.messages.reply(input.inboxId, input.messageId, {
    text: input.text,
    ...(input.html === undefined ? {} : { html: input.html }),
  });
  return sent.messageId;
}

/**
 * Checks the Svix signature AgentMail sends with every delivery and returns the
 * event. Throws when a header is missing, the timestamp is stale, or no
 * signature matches, so a spoofed request never reaches the reply logic.
 * The body must be the raw request text, not a re-serialized object.
 */
export function verifyAgentMailWebhook(rawBody: string, headers: Headers): AgentMailWebhookEvent {
  const secret = env["AGENTMAIL_WEBHOOK_SECRET"];
  if (!secret) {
    throw new AgentMailNotConfiguredError("AGENTMAIL_WEBHOOK_SECRET is not set.");
  }
  const id = headers.get("svix-id");
  const timestamp = headers.get("svix-timestamp");
  const signatures = headers.get("svix-signature");
  if (!id || !timestamp || !signatures) {
    throw new Error("AgentMail delivery is missing its svix signature headers.");
  }

  const sentAt = Number(timestamp);
  if (
    !Number.isFinite(sentAt) ||
    Math.abs(Date.now() / 1000 - sentAt) > WEBHOOK_TOLERANCE_SECONDS
  ) {
    throw new Error("AgentMail delivery timestamp is outside the 5 minute tolerance.");
  }

  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const expected = createHmac("sha256", key).update(`${id}.${timestamp}.${rawBody}`).digest();
  const matches = signatures.split(" ").some((part) => {
    const [version, value] = part.split(",");
    if (version !== "v1" || !value) return false;
    const given = Buffer.from(value, "base64");
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
  if (!matches) {
    throw new Error("AgentMail delivery signature does not match.");
  }

  return JSON.parse(rawBody) as AgentMailWebhookEvent;
}

/** Acts on a verified event: every incoming message gets an auto-reply. */
export async function handleAgentMailEvent(event: AgentMailWebhookEvent): Promise<void> {
  if (event.event_type !== "message.received" || !event.message) return;
  if (handledEvents.has(event.event_id)) return;
  rememberEvent(event.event_id);
  await replyToAgentMail({
    inboxId: event.message.inbox_id,
    messageId: event.message.message_id,
    text: AUTO_REPLY_TEXT,
  });
}

function rememberEvent(eventId: string) {
  handledEvents.add(eventId);
  if (handledEvents.size > HANDLED_EVENTS_LIMIT) {
    const oldest = handledEvents.values().next();
    if (!oldest.done) handledEvents.delete(oldest.value);
  }
}
