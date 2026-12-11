/**
 * guestbook/guestbook.schema.ts
 * What a valid guestbook request looks like, checked with zod before anything touches the database.
 * Used by: guestbook/guestbook.routes.ts.
 */
import { z } from 'zod';

/** Length limits for a note. The database columns use the same numbers (varchar(40), varchar(280)). */
export const GUESTBOOK_LIMITS = { nameMax: 40, messageMax: 280 } as const;

/**
 * Tidies visitor text: Windows line endings become \n, invisible control characters are removed
 * (tabs and new lines stay), runs of 3+ blank lines shrink to one blank line, and the ends are trimmed.
 * HTML like <b> or <script> is kept as plain text: the website shows it as text, never as markup.
 */
export function cleanText(input: string): string {
  return input
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** A text field: cleaned first, then length-checked, with messages like "Name is required". */
function textField(label: string, max: number) {
  return z
    .string({ error: `${label} is required` })
    .transform(cleanText)
    .pipe(z.string().min(1, `${label} is required`).max(max, `${label} is too long`));
}

/** Body of POST /v1/guestbook. `website` is the hidden anti-bot field: people leave it empty. */
export const createNoteSchema = z.object({
  name: textField('Name', GUESTBOOK_LIMITS.nameMax),
  message: textField('Message', GUESTBOOK_LIMITS.messageMax),
  website: z.string().max(200).optional(),
});

/** Query of GET /v1/guestbook: how many notes to return (1 to 50, default 20). */
export const listNotesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
