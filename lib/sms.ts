// SMS sending via MSG91 (India) or Twilio (global).
// Set MSG91_AUTH_KEY + MSG91_SENDER_ID for MSG91, or TWILIO_SID + TWILIO_TOKEN + TWILIO_FROM for Twilio.
// In development with neither configured, the OTP is printed to the server console.

export async function sendSmsOtp(phone: string, otp: string): Promise<void> {
  const msg91Key = process.env.MSG91_AUTH_KEY;
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;

  if (msg91Key) {
    await sendViaMSG91(phone, otp, msg91Key);
    return;
  }

  if (twilioSid) {
    await sendViaTwilio(phone, otp, twilioSid);
    return;
  }

  // Dev fallback — log to console
  console.log(`[DEV SMS] OTP for ${phone}: ${otp}`);
}

async function sendViaMSG91(phone: string, otp: string, authKey: string) {
  const senderId = process.env.MSG91_SENDER_ID ?? "GETRFD";
  const e164 = phone.startsWith("+") ? phone.replace("+", "") : `91${phone.replace(/^0/, "")}`;
  const message = `${otp} is your GetReferrd verification code. Valid for 10 minutes. Do not share this with anyone.`;

  const res = await fetch("https://api.msg91.com/api/v5/flow/", {
    method: "POST",
    headers: { "Content-Type": "application/json", "authkey": authKey },
    body: JSON.stringify({
      template_id: process.env.MSG91_TEMPLATE_ID ?? "",
      short_url: "0",
      mobiles: e164,
      VAR1: otp,
      // Fallback plain SMS if template not configured
      sender: senderId,
      message,
    }),
  });

  if (!res.ok) throw new Error("Failed to send SMS via MSG91");
}

async function sendViaTwilio(phone: string, otp: string, accountSid: string) {
  const authToken = process.env.TWILIO_AUTH_TOKEN ?? "";
  const from = process.env.TWILIO_FROM ?? "";
  const body = `${otp} is your GetReferrd verification code. Valid for 10 minutes.`;

  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
    method: "POST",
    headers: {
      "Authorization": `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ To: phone, From: from, Body: body }).toString(),
  });

  if (!res.ok) throw new Error("Failed to send SMS via Twilio");
}
