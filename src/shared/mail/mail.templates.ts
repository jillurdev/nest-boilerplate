import { configs } from "@/config";

const escapeHtml = (value: string) =>
	value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");

const layout = (title: string, body: string) => `
<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111">
  <h2 style="margin:0 0 16px">${title}</h2>
  ${body}
  <hr style="border:none;border-top:1px solid #eee;margin:24px 0" />
  <p style="font-size:12px;color:#888">${escapeHtml(configs.app.name)}</p>
</div>`;

const codeBlock = (code: string) =>
	`<p style="font-size:32px;letter-spacing:8px;font-weight:bold;margin:16px 0">${escapeHtml(code)}</p>`;

export const verificationEmail = (name: string, code: string) => ({
	subject: "Verify your email",
	html: layout(
		`Hi ${escapeHtml(name)}!`,
		`<p>Use this code to verify your email address:</p>
     ${codeBlock(code)}
     <p>It expires in ${configs.otp.expiresMinutes} minutes.</p>`,
	),
	text: `Hi ${name}, your verification code is ${code}. It expires in ${configs.otp.expiresMinutes} minutes.`,
});

export const passwordResetEmail = (name: string, code: string) => ({
	subject: "Reset your password",
	html: layout(
		`Hi ${escapeHtml(name)}!`,
		`<p>Use this code to reset your password:</p>
     ${codeBlock(code)}
     <p>It expires in ${configs.otp.expiresMinutes} minutes. If you didn't request this, you can ignore this email.</p>`,
	),
	text: `Hi ${name}, your password reset code is ${code}. It expires in ${configs.otp.expiresMinutes} minutes.`,
});
