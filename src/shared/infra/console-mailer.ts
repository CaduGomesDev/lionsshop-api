import type { Mailer } from '../application/ports';

export class ConsoleMailer implements Mailer {
  async send(to: string, subject: string, body: string): Promise<void> {
    console.log(`[EMAIL] para: ${to} | assunto: ${subject}\n        ${body}`);
  }
}
