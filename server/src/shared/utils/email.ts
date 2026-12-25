import ejs from "ejs";
import status from "http-status";
import nodemailer from "nodemailer";
import fs from "fs";
import path from "path";
import { envVars } from "../../config/env";
import { AppError } from "../errors/appError";

const transporter = nodemailer.createTransport({
  host: envVars.EMAIL_SENDER.SMTP_HOST,
  secure: true,
  auth: {
    user: envVars.EMAIL_SENDER.SMTP_USER,
    pass: envVars.EMAIL_SENDER.SMTP_PASS,
  },
  port: Number(envVars.EMAIL_SENDER.SMTP_PORT),
});

// SMTP down thakle server jeno crash na kore, sudhu log hobe
transporter.verify().catch((error) => {
  console.error("Email transporter verify failed:", error?.message ?? error);
});

interface SendEmailOptions {
  to: string;
  subject: string;
  templateName: string;
  templateData: Record<string, string | number | boolean | object>;
  attachments?: {
    filename: string;
    content: Buffer | string;
    contentType: string;
  }[];
}

export const sendEmail = async ({
  subject,
  templateData,
  templateName,
  to,
  attachments,
}: SendEmailOptions) => {
  try {
    const templateCandidates = [
      path.resolve(process.cwd(), `src/templates/${templateName}.ejs`),
      path.resolve(process.cwd(), `server/src/templates/${templateName}.ejs`),
    ];
    const templatePath = templateCandidates.find((candidate) =>
      fs.existsSync(candidate),
    );

    const td = templateData as Record<string, unknown>;
    const expiresVal =
      td && Object.prototype.hasOwnProperty.call(td, "expiresInMinutes")
        ? td["expiresInMinutes"]
        : undefined;
    const expiresInMinutes = typeof expiresVal === "number" ? expiresVal : 5;

    const templateDataWithDefaults: Record<string, unknown> = {
      appName: envVars.APP_NAME ?? "Your App",
      supportEmail: envVars.EMAIL_SENDER.SMTP_FROM ?? "support@example.com",
      year: new Date().getFullYear(),
      expiresInMinutes,
      ...td,
    };

    const html = templatePath
      ? await ejs.renderFile(templatePath, templateDataWithDefaults)
      : `<p>Hi ${String(templateDataWithDefaults.userName ?? "there")},</p><p>Your ${String(templateDataWithDefaults.appName)} verification code is <strong>${String(templateDataWithDefaults.otp ?? "")}</strong>. It expires in ${expiresInMinutes} minutes.</p>`;

    await transporter.sendMail({
      from: envVars.EMAIL_SENDER.SMTP_FROM,
      to: to,
      subject: subject,
      html: html,
      attachments: attachments?.map((attachment) => ({
        filename: attachment.filename,
        content: attachment.content,
        contentType: attachment.contentType,
      })),
    });
  } catch (error) {
    console.error(
      `Failed to send email to ${to}:`,
      error instanceof Error ? error.message : error,
    );
    throw new AppError(status.INTERNAL_SERVER_ERROR, `Failed to send email to ${to}`);
  }
};
