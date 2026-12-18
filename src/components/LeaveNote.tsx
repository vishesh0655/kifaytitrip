import { plannerCopy, useLanguage } from '@/lib/language';
import { useState, type FormEvent } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { CheckCircle2, LoaderCircle, MessageSquare, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { noteSchema } from '@/lib/note-schema';
import { submitNote } from '@/lib/notes.functions';

const deliveryUrl = import.meta.env['VITE_TELEGRAM_NOTE_URL'];
export const telegramNoteUrl = deliveryUrl === 'https://oqpwchnxndvyqiksweip.supabase.co/functions/v1/telegram-note'
  ? deliveryUrl : undefined;

export function LeaveNote() {
  const { language } = useLanguage();
  const copy = plannerCopy[language].note;
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const sendNote = useServerFn(submitNote);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setError('');
    const parsed = noteSchema.safeParse({ message, website });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check your message.');
      return;
    }
    setSending(true);
    try {
      let result;
      if (telegramNoteUrl) {
        const response = await fetch(telegramNoteUrl, {
          method: 'POST', redirect: 'error', credentials: 'omit', referrerPolicy: 'no-referrer',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parsed.data),
          signal: AbortSignal.timeout(18000),
        });
        result = await response.json();
        if (!response.ok || result.saved !== true) {
          setError(typeof result.message === 'string' ? result.message : 'Delivery could not be confirmed.');
          return;
        }
      } else {
        result = await sendNote({ data: parsed.data });
      }
      if (!result.saved) {
        setError(result.message);
        return;
      }
      setConfirmation(result.message);
      setMessage('');
    } catch {
      setError('Delivery could not be confirmed. Your message is still here.');
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(value) => {
      if (sending) return;
      setOpen(value);
      if (!value) { setMessage(''); setWebsite(''); }
      if (value) { setConfirmation(''); setError(''); }
    }}>
      <DialogTrigger asChild>
        <Button className="note-trigger fixed bottom-5 right-4 z-40 h-12 gap-2 rounded-lg border-2 border-foreground px-4 font-semibold sm:bottom-6 sm:right-6">
          <MessageSquare aria-hidden="true" /> <span>{copy.title}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-lg border-2 border-foreground bg-card text-card-foreground">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl tracking-normal">{copy.title}</DialogTitle>
          <DialogDescription>{copy.description}</DialogDescription>
        </DialogHeader>
        {confirmation ? (
          <div className="space-y-5" role="status">
            <CheckCircle2 className="size-9 text-primary" aria-hidden="true" />
            <p className="text-sm leading-relaxed">{confirmation}</p>
            <Button onClick={() => setOpen(false)} className="w-full">Done</Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="visitor-note" className="field-label">Your message</label>
              <textarea id="visitor-note" className="field min-h-40 resize-y text-sm" placeholder="What's on your mind?" value={message} onChange={(event) => setMessage(event.target.value)} required maxLength={5000} disabled={sending} aria-describedby={error ? 'note-error' : undefined} />
            </div>
            <div className="hidden" aria-hidden="true">
              <label htmlFor="note-website">Website</label>
              <input id="note-website" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
            </div>
            {error && <p key={error} id="note-error" role="alert" className="text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={sending || !message.trim()} className="h-11 w-full font-semibold">
              {sending ? <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
              {sending ? <span key="sending">Sending…</span> : <span key="send">Send</span>}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
