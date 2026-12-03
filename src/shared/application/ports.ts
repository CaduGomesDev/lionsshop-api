export interface Mailer {
  send(to: string, subject: string, body: string): Promise<void>;
}

export type Clock = () => Date;

export const systemClock: Clock = () => new Date();
