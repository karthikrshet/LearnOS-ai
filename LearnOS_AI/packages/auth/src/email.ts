import { z } from "zod";
import nodemailer from "nodemailer";
export const emailMessageSchema = z.object({to:z.string().email(),subject:z.string().min(1).max(200),text:z.string().min(1),html:z.string().min(1)});
export type EmailMessage = z.infer<typeof emailMessageSchema>;
export interface EmailProvider { send(message: EmailMessage): Promise<void>; }
export class EmailConfigurationError extends Error { constructor(message: string) { super(message); } }
export function createEmailProvider(env: NodeJS.ProcessEnv): EmailProvider {
  const provider = env.EMAIL_PROVIDER;
  if (!provider || !env.EMAIL_FROM) throw new EmailConfigurationError("Email delivery is not configured.");
  const from = env.EMAIL_FROM;
  if (provider === "resend") { const key=env.RESEND_API_KEY; if (!key) throw new EmailConfigurationError("RESEND_API_KEY is required."); return { async send(message) { const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:`Bearer ${key}`,"Content-Type":"application/json"},body:JSON.stringify({from,to:message.to,subject:message.subject,html:message.html,text:message.text})}); if(!response.ok) throw new Error("Resend delivery failed."); } }; }
  if (provider === "postmark") { const key=env.POSTMARK_SERVER_TOKEN; if (!key) throw new EmailConfigurationError("POSTMARK_SERVER_TOKEN is required."); return { async send(message) { const response=await fetch("https://api.postmarkapp.com/email",{method:"POST",headers:{"X-Postmark-Server-Token":key,"Content-Type":"application/json"},body:JSON.stringify({From:from,To:message.to,Subject:message.subject,HtmlBody:message.html,TextBody:message.text})}); if(!response.ok) throw new Error("Postmark delivery failed."); } }; }
  if (provider === "smtp") { if(!env.SMTP_HOST||!env.SMTP_PORT||!env.SMTP_USER||!env.SMTP_PASSWORD) throw new EmailConfigurationError("SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASSWORD are required."); const transport=nodemailer.createTransport({host:env.SMTP_HOST,port:Number(env.SMTP_PORT),secure:Number(env.SMTP_PORT)===465,auth:{user:env.SMTP_USER,pass:env.SMTP_PASSWORD}}); return { async send(message) { await transport.sendMail({from,to:message.to,subject:message.subject,text:message.text,html:message.html}); } }; }
  throw new EmailConfigurationError("EMAIL_PROVIDER must be resend, postmark, or smtp.");
}
