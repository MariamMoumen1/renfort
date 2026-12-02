import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? 'localhost',
    port: Number(process.env.SMTP_PORT ?? 1025),
    secure: false,
  });

  async send(to: string, subject: string, text: string) {
    await this.transporter.sendMail({
      from: process.env.MAIL_FROM ?? 'RENFORT <no-reply@renfort.test>',
      to,
      subject,
      text,
    });
  }
}