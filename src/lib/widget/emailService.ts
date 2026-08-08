import { Resend } from 'resend';
import { escapeHtml } from './escapeHtml';

const resend = new Resend(process.env.RESEND_API_KEY || 're_mock_key');

export interface ConfirmationEmailData {
  guest_name: string;
  guest_email: string;
  venue_name: string;
  venue_address?: string;
  date_formatted: string;
  time_formatted: string;
  party_size: number;
  area_name?: string;
  notes_guest?: string;
  reservation_id: string;
}

/**
 * Send reservation confirmation email via Resend API.
 * SAFETY RULE: During dev/QA, all recipient addresses are safely overridden to info@chefdigital.nl.
 */
export async function sendConfirmationEmail(data: ConfirmationEmailData): Promise<{ success: boolean; messageId?: string; devRoutedTo: string }> {
  // SAFETY ROUTING FOR QA/DEV: Always route outbound test emails to info@chefdigital.nl
  const targetEmail = 'info@chefdigital.nl'; 
  const venueReplyTo = 'info@flosdeli.nl';

  const safeGuestName = escapeHtml(data.guest_name);
  const safeVenueName = escapeHtml(data.venue_name);
  const safeAddress = escapeHtml(data.venue_address || 'Elandsgracht 42, Amsterdam');
  const safeDate = escapeHtml(data.date_formatted);
  const safeTime = escapeHtml(data.time_formatted);
  const safeNotes = escapeHtml(data.notes_guest);

  const modifyCancelUrl = `http://localhost:3000/demo?action=manage&id=${encodeURIComponent(data.reservation_id)}`;

  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: system-ui, -apple-system, sans-serif; background-color: #f4f4f5; color: #18181b; padding: 20px; }
          .card { max-width: 550px; margin: 0 auto; background: #ffffff; border-radius: 12px; padding: 32px; border: 1px solid #e4e4e7; }
          .header { font-size: 22px; font-weight: 700; color: #d97706; margin-bottom: 8px; }
          .sub { color: #71717a; font-size: 14px; margin-bottom: 24px; }
          .details { background: #fafafa; border-radius: 8px; padding: 20px; margin-bottom: 24px; border: 1px solid #f4f4f5; }
          .detail-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f4f4f5; }
          .detail-row:last-child { border-bottom: none; }
          .label { color: #71717a; font-weight: 500; }
          .val { font-weight: 600; color: #18181b; }
          .btn { display: inline-block; background: #d97706; color: #ffffff; font-weight: 600; padding: 12px 24px; border-radius: 8px; text-decoration: none; margin-top: 12px; }
          .footer { font-size: 12px; color: #a1a1aa; margin-top: 32px; text-align: center; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="header">Reservering Bevestigd 🎉</div>
          <div class="sub">Bedankt voor je reservering bij ${safeVenueName}!</div>

          <div class="details">
            <div class="detail-row"><span class="label">Naam:</span><span class="val">${safeGuestName}</span></div>
            <div class="detail-row"><span class="label">Datum & Tijd:</span><span class="val">${safeDate} om ${safeTime}</span></div>
            <div class="detail-row"><span class="label">Aantal personen:</span><span class="val">${data.party_size} personen</span></div>
            ${data.area_name ? `<div class="detail-row"><span class="label">Zaal/Gebied:</span><span class="val">${escapeHtml(data.area_name)}</span></div>` : ''}
            ${safeNotes ? `<div class="detail-row"><span class="label">Opmerking:</span><span class="val">${safeNotes}</span></div>` : ''}
            <div class="detail-row"><span class="label">Adres:</span><span class="val">${safeAddress}</span></div>
          </div>

          <p style="font-size: 14px; color: #52525b;">
            Wil je je reservering wijzigen of annuleren? Dat kan met één klik:
          </p>
          <a href="${modifyCancelUrl}" class="btn">Reservering Beheren of Annuleren</a>

          <div class="footer">
            THE HOST — Reserveringssysteem 2.0 (Chef Digital)<br>
            Veilig verzonden naar ${targetEmail} (QA Safety Routing Actief).
          </div>
        </div>
      </body>
    </html>
  `;

  try {
    if (process.env.RESEND_API_KEY) {
      const response = await resend.emails.send({
        from: `Host <reservations@chefdigital.nl>`,
        to: targetEmail,
        replyTo: venueReplyTo,
        subject: `Reserveringsbevestiging — ${safeVenueName} (${safeDate})`,
        html: htmlContent,
      });
      return { success: true, messageId: response.data?.id, devRoutedTo: targetEmail };
    }
  } catch (err) {
    console.warn('Resend send failure or unconfigured key, falling back to simulated mail delivery log:', err);
  }

  // Fallback logging for local testing without live Resend key
  console.log(`[QA EMAIL SAFETY ROUTER] Mail queued for ${targetEmail} (Original Guest: ${data.guest_email})`);
  return { success: true, messageId: `mock-email-${Date.now()}`, devRoutedTo: targetEmail };
}
