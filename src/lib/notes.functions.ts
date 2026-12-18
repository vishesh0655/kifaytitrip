import { setResponseHeader } from '@tanstack/react-start/server';
import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { noteSchema, NOTE_RECIPIENT } from './note-schema';

export type NoteRow = { id: string; message: string; created_at: string };
export type NotesResult = { forbidden: boolean; notes: NoteRow[] };

export const submitNote = createServerFn({ method: 'POST' })
  .validator((input: unknown) => noteSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { error } = await supabaseAdmin.from('note_submissions').insert({
      message: data.message,
      recipient: NOTE_RECIPIENT,
    });
    if (error) {
      return { saved: false, message: 'Your note could not be saved. Please try again.' };
    }
    // Owner email sending stays off until a sender domain is verified; the
    // owner reads notes in the private inbox instead.
    return { saved: true, message: 'Your note has been saved. Thank you.' };
  });

export const listNotes = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<NotesResult> => {
    setResponseHeader('Cache-Control', 'private, no-store');
    const { data: allowed, error: ownerCheckError } = await context.supabase.rpc('is_note_owner');
    if (ownerCheckError || allowed !== true) return { forbidden: true, notes: [] };

    const { data, error } = await context.supabase
      .from('note_submissions')
      .select('id, message, created_at')
      .order('created_at', { ascending: false });
    if (error) throw new Error('Unable to load inbox.');

    return { forbidden: false, notes: (data ?? []) as NoteRow[] };
  });
