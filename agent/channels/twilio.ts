import { twilioChannel } from "eve/channels/twilio";

// WhatsApp (and SMS) channel for Football0, via Twilio.
//
// Twilio delivers WhatsApp through the same Messaging API as SMS, using `whatsapp:`-prefixed
// numbers. Point your Twilio WhatsApp sender's inbound webhook at:
//   POST https://<your-app>/eve/v1/twilio/messages
//
// Required env (set in Vercel project settings):
//   TWILIO_ACCOUNT_SID   – account SID (outbound)
//   TWILIO_AUTH_TOKEN    – auth token (inbound X-Twilio-Signature verification)
//   WHATSAPP_FROM        – your Twilio WhatsApp sender, e.g. "whatsapp:+14155238886"
//   WHATSAPP_ALLOWED_FROM – comma-separated allowlist of sender numbers, e.g.
//                           "whatsapp:+491701234567,whatsapp:+491729876543" (or "*" for an open demo)
//
// Channel webhooks bypass the `eve` HTTP channel auth; the Twilio signature check gates inbound.

const allowEnv = (process.env.WHATSAPP_ALLOWED_FROM ?? "*").trim();
const allowFrom =
  allowEnv === "*"
    ? "*"
    : allowEnv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

export default twilioChannel({
  allowFrom,
  messaging: { from: process.env.WHATSAPP_FROM ?? "whatsapp:+14155238886" },
  // Default to clean, fan-facing answers on WhatsApp; users can type "demo mode"
  // to switch to the explained mode for a turn (handled in instructions).
  onText: (_ctx, message) => ({
    auth: {
      principalId: message.from,
      principalType: "user",
      authenticator: "twilio-whatsapp",
      attributes: { to: message.to ?? "" },
    },
  }),
});
