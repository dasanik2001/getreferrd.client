import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST ?? "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT ?? 587),
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendVerificationEmail(to: string, name: string, code: string) {
  const from = process.env.SMTP_FROM ?? `"GetReferrd" <${process.env.SMTP_USER}>`;
  await transporter.sendMail({
    from,
    to,
    subject: `Your GetReferrd verification code: ${code}`,
    text: `Hi ${name},\n\nYour verification code is: ${code}\n\nIt expires in 10 minutes.\n\nIf you didn't create an account, ignore this email.\n\n— The GetReferrd Team`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:auto">
        <h2 style="color:#1e293b">Verify your email</h2>
        <p style="color:#475569">Hi ${name},</p>
        <p style="color:#475569">Enter this code to activate your GetReferrd account:</p>
        <div style="margin:24px 0;text-align:center">
          <span style="display:inline-block;font-size:36px;font-weight:700;letter-spacing:10px;color:#2563eb;background:#eff6ff;padding:16px 28px;border-radius:12px">${code}</span>
        </div>
        <p style="color:#94a3b8;font-size:13px">This code expires in <strong>10 minutes</strong>. If you didn't create an account, ignore this email.</p>
        <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0">
        <p style="color:#94a3b8;font-size:12px">— The GetReferrd Team</p>
      </div>
    `,
  });
}
