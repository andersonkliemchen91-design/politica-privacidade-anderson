const express = require("express");

const app = express();
app.use(express.json({ limit: "1mb" }));

const PORT = process.env.PORT || 3000;
const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN;
const APP_SECRET = process.env.META_APP_SECRET;

app.get("/", (_req, res) => {
  res.status(200).json({ status: "online", service: "WhatsApp webhook receiver" });
});

app.get("/health", (_req, res) => {
  res.status(200).json({ ok: true });
});

// Meta sends a GET challenge when the webhook URL is configured.
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && VERIFY_TOKEN && token === VERIFY_TOKEN) {
    console.log("Webhook verification successful");
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

// Meta delivers WhatsApp events here.
app.post("/webhook", (req, res) => {
  // Acknowledge quickly; event processing can be extended later.
  console.log("WhatsApp webhook event:", JSON.stringify(req.body));
  res.sendStatus(200);
});

app.listen(PORT, () => {
  console.log(`WhatsApp webhook receiver listening on port ${PORT}`);
});
