const express = require("express");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN;
const APP_SECRET = process.env.META_APP_SECRET;

// Keep the raw request body so Meta's X-Hub-Signature-256 can be verified.
app.get("/", (_req, res) => {
  res.status(200).json({ status: "online", service: "WhatsApp webhook receiver" });
});

app.get("/health", (_req, res) => {
  res.status(200).json({
    ok: true,
    webhookVerifyTokenConfigured: Boolean(VERIFY_TOKEN),
    metaAppSecretConfigured: Boolean(APP_SECRET)
  });
});

// Meta sends a GET challenge when the webhook URL is configured.
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && VERIFY_TOKEN && token === VERIFY_TOKEN) {
    console.log("WEBHOOK_VERIFY_OK");
    return res.status(200).send(challenge);
  }
  console.warn("WEBHOOK_VERIFY_REJECTED", { mode, tokenPresent: Boolean(token) });
  return res.sendStatus(403);
});

// Receive only raw bytes here; do not log message contents or full payloads.
app.post("/webhook", express.raw({ type: "application/json", limit: "1mb" }), (req, res) => {
  const signature = req.get("x-hub-signature-256");

  if (!APP_SECRET) {
    console.error("WEBHOOK_REJECTED: META_APP_SECRET is not configured");
    return res.sendStatus(503);
  }

  if (!signature || !signature.startsWith("sha256=")) {
    console.warn("WEBHOOK_REJECTED: signature missing or malformed");
    return res.sendStatus(401);
  }

  const expected = "sha256=" + crypto
    .createHmac("sha256", APP_SECRET)
    .update(req.body)
    .digest("hex");

  const receivedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (
    receivedBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(receivedBuffer, expectedBuffer)
  ) {
    console.warn("WEBHOOK_REJECTED: signature mismatch");
    return res.sendStatus(401);
  }

  let payload;
  try {
    payload = JSON.parse(req.body.toString("utf8"));
  } catch (_error) {
    console.warn("WEBHOOK_REJECTED: invalid JSON");
    return res.sendStatus(400);
  }

  const changes = (payload.entry || []).flatMap(entry => entry.changes || []);
  const summary = changes.map(change => {
    const value = change.value || {};
    return {
      field: change.field || "unknown",
      phoneNumberId: value.metadata?.phone_number_id || null,
      messagesReceived: Array.isArray(value.messages) ? value.messages.length : 0,
      statusesReceived: Array.isArray(value.statuses) ? value.statuses.length : 0,
      messageTypes: (value.messages || []).map(message => message.type || "unknown"),
      statusTypes: (value.statuses || []).map(status => status.status || "unknown"),
      errors: (value.errors || []).map(error => ({
        code: error.code || null,
        title: error.title || null
      }))
    };
  });

  console.log("WEBHOOK_EVENT_RECEIVED", JSON.stringify({
    object: payload.object || null,
    changes: summary
  }));

  return res.sendStatus(200);
});

app.listen(PORT, () => {
  console.log(`WhatsApp webhook receiver listening on port ${PORT}`);
});
