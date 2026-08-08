(function () {
  if (window.__THE_HOST_WIDGET_LOADED__) return;
  window.__THE_HOST_WIDGET_LOADED__ = true;

  const initWidget = () => {
    const scriptTag = document.currentScript || Array.from(document.querySelectorAll('script')).find(s => s.src && s.src.includes('w.js'));
    const clientId = scriptTag ? scriptTag.getAttribute('data-client') || 'flos-deli' : 'flos-deli';
    const baseUrl = scriptTag ? new URL(scriptTag.src).origin : 'http://localhost:3000';

    function formatHumanDate(dateStr) {
      if (!dateStr || !dateStr.includes('-')) return dateStr;
      const parts = dateStr.split('-');
      if (parts.length !== 3) return dateStr;
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const d = new Date(year, month, day);

      const weekdays = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
      const months = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

      return `${weekdays[d.getDay()]} ${d.getDate()} ${months[d.getMonth()]}`;
    }

    const hostContainer = document.createElement('div');
    hostContainer.id = 'the-host-widget-root';
    document.body.appendChild(hostContainer);

    const shadowRoot = hostContainer.attachShadow({ mode: 'open' });
    const template = document.createElement('template');
    template.innerHTML = `
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');

        :host {
          --host-primary: #C8A24B;
          --host-primary-hover: #b5903b;
          --host-bg: #16161A;
          --host-card-bg: #1C1C21;
          --host-card-border: rgba(245, 242, 236, 0.08);
          --host-text: #F5F2EC;
          --host-text-muted: #9A9893;
          --host-font-display: 'Playfair Display', Georgia, serif;
          --host-font-body: 'Plus Jakarta Sans', system-ui, sans-serif;
          --host-radius: 8px;
          font-family: var(--host-font-body);
          box-sizing: border-box;
        }

        * { box-sizing: border-box; margin: 0; padding: 0; }

        .widget-fab {
          position: fixed;
          bottom: 24px;
          right: 24px;
          z-index: 99999;
          background: var(--host-primary);
          color: #121215;
          border: none;
          border-radius: 40px;
          padding: 14px 24px;
          font-size: 13px;
          font-weight: 700;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          cursor: pointer;
          box-shadow: 0 12px 30px rgba(0, 0, 0, 0.4);
          display: flex;
          align-items: center;
          gap: 10px;
          transition: transform 180ms ease, background 180ms ease, box-shadow 180ms ease;
          min-height: 48px;
          min-width: 48px;
        }
        .widget-fab:hover {
          background: var(--host-primary-hover);
          transform: translateY(-2px);
          box-shadow: 0 16px 36px rgba(0, 0, 0, 0.5);
        }

        .widget-panel {
          position: fixed;
          bottom: 84px;
          right: 24px;
          width: 380px;
          max-width: calc(100vw - 32px);
          height: 600px;
          max-height: calc(100vh - 110px);
          background: var(--host-bg);
          border: 1px solid var(--host-card-border);
          border-radius: 12px;
          box-shadow: 0 24px 48px rgba(0, 0, 0, 0.7);
          z-index: 99999;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          opacity: 0;
          transform: translateY(16px);
          pointer-events: none;
          transition: opacity 200ms ease, transform 200ms ease;
        }

        .widget-panel.open {
          opacity: 1;
          transform: translateY(0);
          pointer-events: auto;
        }

        @media (max-width: 480px) {
          .widget-panel {
            bottom: 0;
            right: 0;
            width: 100vw;
            height: 100vh;
            max-height: 100vh;
            max-width: 100vw;
            border-radius: 0;
          }
        }

        .panel-header {
          padding: 20px 24px;
          background: var(--host-card-bg);
          border-bottom: 1px solid var(--host-card-border);
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .header-info { display: flex; align-items: center; gap: 12px; }
        .header-avatar {
          width: 38px; height: 38px; border-radius: 50%; background: rgba(200, 162, 75, 0.12);
          border: 1px solid rgba(200, 162, 75, 0.3);
          display: flex; align-items: center; justify-content: center;
          font-family: var(--host-font-display); font-size: 18px; font-weight: 600; color: var(--host-primary);
        }
        .header-title {
          font-family: var(--host-font-display);
          font-size: 17px;
          font-weight: 600;
          color: var(--host-text);
          letter-spacing: -0.01em;
        }
        .header-status {
          font-size: 11px;
          color: var(--host-text-muted);
          letter-spacing: 0.05em;
          text-transform: uppercase;
          display: flex;
          align-items: center;
          gap: 6px;
          margin-top: 2px;
        }
        .header-status::before {
          content: ''; width: 6px; height: 6px; background: #10b981; border-radius: 50%;
        }
        .close-btn {
          background: transparent; border: none; color: var(--host-text-muted);
          font-size: 18px; cursor: pointer; padding: 8px; min-height: 44px; min-width: 44px;
          display: flex; align-items: center; justify-content: center;
          transition: color 150ms ease;
        }
        .close-btn:hover { color: var(--host-text); }

        .chat-body {
          flex: 1;
          padding: 20px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .message {
          max-width: 88%;
          padding: 14px 18px;
          border-radius: var(--host-radius);
          font-size: 14px;
          line-height: 1.55;
          word-break: break-word;
        }

        .message.bot {
          align-self: flex-start;
          background: var(--host-card-bg);
          color: var(--host-text);
          border: 1px solid var(--host-card-border);
        }

        .message.user {
          align-self: flex-end;
          background: rgba(200, 162, 75, 0.15);
          color: var(--host-text);
          border: 1px solid rgba(200, 162, 75, 0.3);
        }

        .quick-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 12px;
        }
        .chip-btn {
          background: rgba(245, 242, 236, 0.04);
          color: var(--host-text);
          border: 1px solid var(--host-card-border);
          border-radius: var(--host-radius);
          padding: 10px 16px;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          min-height: 44px;
          transition: background 150ms ease, border-color 150ms ease, color 150ms ease;
        }
        .chip-btn:hover {
          background: rgba(200, 162, 75, 0.1);
          border-color: rgba(200, 162, 75, 0.4);
          color: var(--host-primary);
        }

        .chat-footer {
          padding: 16px 20px;
          background: var(--host-card-bg);
          border-top: 1px solid var(--host-card-border);
          display: flex;
          gap: 10px;
          align-items: center;
        }

        .chat-input {
          flex: 1;
          background: var(--host-bg);
          border: 1px solid var(--host-card-border);
          border-radius: var(--host-radius);
          padding: 12px 16px;
          color: var(--host-text);
          font-size: 14px;
          font-family: var(--host-font-body);
          outline: none;
          transition: border-color 150ms ease;
        }
        .chat-input:focus { border-color: rgba(200, 162, 75, 0.5); }

        .send-btn {
          background: var(--host-primary);
          color: #121215;
          border: none;
          border-radius: var(--host-radius);
          width: 44px;
          height: 44px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          min-height: 44px;
          min-width: 44px;
          transition: background 150ms ease;
        }
        .send-btn:hover { background: var(--host-primary-hover); }

        .hp-field {
          display: none !important;
          visibility: hidden !important;
          position: absolute !important;
          left: -9999px !important;
        }

        .form-step {
          display: flex;
          flex-direction: column;
          gap: 12px;
          background: var(--host-bg);
          padding: 16px;
          border-radius: var(--host-radius);
          border: 1px solid var(--host-card-border);
          margin-top: 10px;
        }
        .form-input {
          background: var(--host-card-bg);
          border: 1px solid var(--host-card-border);
          border-radius: 6px;
          padding: 12px;
          color: var(--host-text);
          font-size: 13px;
          font-family: var(--host-font-body);
          outline: none;
        }
        .form-input:focus { border-color: rgba(200, 162, 75, 0.4); }
        .form-submit {
          background: var(--host-primary);
          color: #121215;
          border: none;
          border-radius: 6px;
          padding: 14px;
          font-weight: 700;
          font-size: 13px;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          cursor: pointer;
          min-height: 48px;
          transition: background 150ms ease;
        }
        .form-submit:hover { background: var(--host-primary-hover); }
      </style>

      <button class="widget-fab" id="fab-trigger" aria-label="Reserveer een tafel">
        <span>Reserveer</span>
      </button>

      <div class="widget-panel" id="widget-panel">
        <div class="panel-header">
          <div class="header-info">
            <div class="header-avatar">F</div>
            <div>
              <div class="header-title">Flo's Deli Host</div>
              <div class="header-status">Online</div>
            </div>
          </div>
          <button class="close-btn" id="close-trigger" aria-label="Sluit chat">✕</button>
        </div>

        <div class="chat-body" id="chat-body">
          <div class="message bot">
            Welkom bij Flo's Deli. Wanneer wilt u komen dineren?
            <div class="quick-chips">
              <button class="chip-btn" data-action="quick_tonight">Vanavond 20:00</button>
              <button class="chip-btn" data-action="quick_weekend">Dit weekend</button>
              <button class="chip-btn" data-action="quick_custom">Kies datum</button>
            </div>
          </div>
        </div>

        <div class="chat-footer">
          <input type="text" class="chat-input" id="user-input" placeholder="Bijv. Vrijdag om 20:00 met 4..." aria-label="Bericht aan de Host" />
          <input type="text" class="hp-field" id="hp-fax" name="fax" tabindex="-1" autocomplete="off" />
          <button class="send-btn" id="send-trigger" aria-label="Verstuur bericht">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </button>
        </div>
      </div>
    `;

    shadowRoot.appendChild(template.content.cloneNode(true));

    const fab = shadowRoot.getElementById('fab-trigger');
    const panel = shadowRoot.getElementById('widget-panel');
    const closeBtn = shadowRoot.getElementById('close-trigger');
    const sendBtn = shadowRoot.getElementById('send-trigger');
    const inputEl = shadowRoot.getElementById('user-input');
    const chatBody = shadowRoot.getElementById('chat-body');
    const hpFax = shadowRoot.getElementById('hp-fax');

    let state = {
      step: 'intent',
      date: '',
      target_time: '',
      party_size: undefined,
      area_pref: '',
      guest_name: '',
      guest_email: '',
      guest_phone: ''
    };

    const togglePanel = () => panel.classList.toggle('open');
    fab.addEventListener('click', togglePanel);
    closeBtn.addEventListener('click', togglePanel);

    const appendBotMessage = (text, htmlContent = '') => {
      const msg = document.createElement('div');
      msg.className = 'message bot';
      msg.innerHTML = text + (htmlContent ? htmlContent : '');
      chatBody.appendChild(msg);
      chatBody.scrollTop = chatBody.scrollHeight;
    };

    const appendUserMessage = (text) => {
      const msg = document.createElement('div');
      msg.className = 'message user';
      msg.textContent = text;
      chatBody.appendChild(msg);
      chatBody.scrollTop = chatBody.scrollHeight;
    };

    const handleUserInput = async (text) => {
      if (!text.trim()) return;
      appendUserMessage(text);
      inputEl.value = '';

      if (state.step === 'awaiting_party_size') {
        const numMatch = text.match(/\b(\d{1,2})\b/);
        if (numMatch) {
          state.party_size = parseInt(numMatch[1], 10);
          state.step = 'intent';
          fetchAvailability(state.date, state.party_size, state.target_time, state.area_pref);
          return;
        }
      }

      try {
        const res = await fetch(`${baseUrl}/api/widget/parse-intent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ client_id: clientId, user_input: text }),
        });
        const data = await res.json();

        if (data.intent_type === 'house_question') {
          let chipsHtml = '';
          if (data.suggested_chips) {
            chipsHtml = `<div class="quick-chips">` + data.suggested_chips.map(c => `<button class="chip-btn" data-action="${c.action}">${c.label}</button>`).join('') + `</div>`;
          }
          appendBotMessage(data.answer_text, chipsHtml);
          return;
        }

        state.date = data.date || new Date().toISOString().substring(0, 10);
        state.target_time = data.time || '20:00';
        if (data.area_pref) state.area_pref = data.area_pref;
        if (data.party_size) state.party_size = data.party_size;

        if (!state.party_size) {
          state.step = 'awaiting_party_size';
          appendBotMessage('Met hoeveel personen wilt u komen dineren?', `
            <div class="quick-chips">
              <button class="chip-btn" data-party="2" data-action="set_party">2 personen</button>
              <button class="chip-btn" data-party="3" data-action="set_party">3 personen</button>
              <button class="chip-btn" data-party="4" data-action="set_party">4 personen</button>
              <button class="chip-btn" data-party="6" data-action="set_party">6 personen</button>
            </div>
          `);
          return;
        }

        fetchAvailability(state.date, state.party_size, state.target_time, state.area_pref);
      } catch {
        appendBotMessage('Excuses, de vraag kon niet worden verwerkt. Probeer het opnieuw.');
      }
    };

    const fetchAvailability = async (date, partySize, targetTime, areaPref) => {
      const humanDate = formatHumanDate(date);
      appendBotMessage(`Beschikbaarheid zoeken rond <b>${targetTime || '20:00'}</b> voor <b>${partySize} personen</b> op <b>${humanDate}</b>...`);

      try {
        const res = await fetch(`${baseUrl}/api/widget/availability?client_id=${clientId}&date=${date}&party_size=${partySize}&area_pref=${encodeURIComponent(areaPref || '')}`);
        const data = await res.json();

        if (!data.is_open) {
          appendBotMessage(`Wij zijn gesloten op ${humanDate}: ${data.close_reason || ''}. Selecteer een andere datum.`);
          return;
        }

        const availableSlots = data.available_slots.filter(s => s.available);

        if (availableSlots.length === 0) {
          appendBotMessage(`Om ${targetTime || '20:00'} zijn wij volgeboekt op ${humanDate}.`, `
            <div style="margin-top: 8px; font-size: 13px; color: var(--host-text-muted);">Alternatieve opties:</div>
            <div class="quick-chips">
              <button class="chip-btn" data-action="quick_weekend">Ander weekend</button>
              <button class="chip-btn" data-action="join_waitlist">Wachtlijst inschrijving</button>
            </div>
          `);
          return;
        }

        let targetMinutes = 20 * 60;
        if (targetTime && targetTime.includes(':')) {
          const parts = targetTime.split(':');
          targetMinutes = parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
        }

        const sortedSlots = [...availableSlots].sort((a, b) => {
          const aTime = a.start_time.substring(11, 16).split(':');
          const bTime = b.start_time.substring(11, 16).split(':');
          const aMins = parseInt(aTime[0], 10) * 60 + parseInt(aTime[1], 10);
          const bMins = parseInt(bTime[0], 10) * 60 + parseInt(bTime[1], 10);

          return Math.abs(aMins - targetMinutes) - Math.abs(bMins - targetMinutes);
        });

        const nearbySlots = sortedSlots.filter(s => {
          const sTime = s.start_time.substring(11, 16).split(':');
          const sMins = parseInt(sTime[0], 10) * 60 + parseInt(sTime[1], 10);
          return Math.abs(sMins - targetMinutes) <= 120;
        });

        const displaySlots = (nearbySlots.length > 0 ? nearbySlots : sortedSlots).slice(0, 4).sort((a, b) => a.start_time.localeCompare(b.start_time));

        const slotsHtml = displaySlots.map(s => {
          const timeStr = s.start_time.substring(11, 16);
          return `<button class="chip-btn" data-time="${timeStr}" data-action="select_slot">${timeStr}</button>`;
        }).join('');

        appendBotMessage(`Beschikbare tijden op <b>${humanDate}</b> rond <b>${targetTime || '20:00'}</b>:`, `<div class="quick-chips">${slotsHtml}</div>`);
      } catch {
        appendBotMessage('Fout bij het ophalen van beschikbaarheid.');
      }
    };

    const renderContactForm = (slotTime) => {
      state.target_time = slotTime;
      const humanDate = formatHumanDate(state.date);
      appendBotMessage(`Gekozen tijdstip: <b>${slotTime}</b> op <b>${humanDate}</b> voor <b>${state.party_size} personen</b>. Vul de contactgegevens in:`, `
        <div class="form-step">
          <input type="text" class="form-input" id="guest-name" placeholder="Volledige naam" required />
          <input type="email" class="form-input" id="guest-email" placeholder="E-mailadres" required />
          <input type="tel" class="form-input" id="guest-phone" placeholder="Telefoonnummer" required />
          <input type="text" class="form-input" id="guest-notes" placeholder="Opmerkingen (bijv. allergieën)" />
          <button class="form-submit" id="confirm-booking-btn">Reservering Bevestigen</button>
        </div>
      `);

      setTimeout(() => {
        const confirmBtn = shadowRoot.getElementById('confirm-booking-btn');
        confirmBtn.addEventListener('click', async () => {
          const nameVal = shadowRoot.getElementById('guest-name').value;
          const emailVal = shadowRoot.getElementById('guest-email').value;
          const phoneVal = shadowRoot.getElementById('guest-phone').value;
          const notesVal = shadowRoot.getElementById('guest-notes').value;

          if (!nameVal || !emailVal || !phoneVal) {
            alert('Vul alsjeblieft naam, e-mail en telefoonnummer in.');
            return;
          }

          try {
            const res = await fetch(`${baseUrl}/api/widget/reservations`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                client_id: clientId,
                guest_name: nameVal,
                guest_email: emailVal,
                guest_phone: phoneVal,
                date: state.date,
                start_time: state.target_time,
                party_size: state.party_size,
                area_pref: state.area_pref,
                notes_guest: notesVal,
                fax: hpFax.value,
              }),
            });
            const result = await res.json();

            if (result.success) {
              const dateStr = result.date_human || formatHumanDate(state.date);
              const cleanName = result.guest_name || nameVal;

              let emailNotice = result.email_sent
                ? `De bevestigingsmail is verstuurd naar <b>${result.email_sent_to}</b>.`
                : `Je reservering staat vast. De bevestigingsmail volgt zo snel mogelijk.`;

              appendBotMessage(`Je tafel staat vast voor <b>${cleanName}</b> op <b>${dateStr} om ${state.target_time}</b>.<br><br>${emailNotice}`);
            }
          } catch {
            appendBotMessage('Fout bij het bevestigen. Probeer opnieuw.');
          }
        });
      }, 100);
    };

    sendBtn.addEventListener('click', () => handleUserInput(inputEl.value));
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleUserInput(inputEl.value);
    });

    shadowRoot.addEventListener('click', (e) => {
      const target = e.target.closest('[data-action]');
      if (!target) return;

      const action = target.getAttribute('data-action');
      if (action === 'quick_tonight') {
        appendUserMessage('Vanavond 20:00');
        handleUserInput('vanavondn 20:00');
      } else if (action === 'quick_weekend') {
        appendUserMessage('Dit weekend met 4 personen');
        handleUserInput('vrijdag 20:00 met 4');
      } else if (action === 'set_party') {
        const num = parseInt(target.getAttribute('data-party'), 10);
        appendUserMessage(`${num} personen`);
        state.party_size = num;
        state.step = 'intent';
        fetchAvailability(state.date, state.party_size, state.target_time, state.area_pref);
      } else if (action === 'select_slot') {
        const timeStr = target.getAttribute('data-time');
        renderContactForm(timeStr);
      } else if (action === 'join_waitlist') {
        appendUserMessage('Inschrijven op de wachtlijst');
        const humanDate = formatHumanDate(state.date);
        appendBotMessage(`Vul de gegevens in voor de wachtlijst op <b>${humanDate}</b>:`, `
          <div class="form-step">
            <input type="text" class="form-input" id="wl-name" placeholder="Volledige naam" required />
            <input type="email" class="form-input" id="wl-email" placeholder="E-mailadres" required />
            <input type="tel" class="form-input" id="wl-phone" placeholder="Telefoonnummer" required />
            <button class="form-submit" id="confirm-wl-btn">Wachtlijst Inschrijving Bevestigen</button>
          </div>
        `);
        setTimeout(() => {
          const wlBtn = shadowRoot.getElementById('confirm-wl-btn');
          wlBtn.addEventListener('click', async () => {
            const wlName = shadowRoot.getElementById('wl-name').value;
            const wlEmail = shadowRoot.getElementById('wl-email').value;
            const wlPhone = shadowRoot.getElementById('wl-phone').value;

            if (!wlName || !wlEmail || !wlPhone) {
              alert('Vul alsjeblieft naam, e-mail en telefoonnummer in.');
              return;
            }

            try {
              const res = await fetch(`${baseUrl}/api/widget/waitlist`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  client_id: clientId,
                  guest_name: wlName,
                  guest_email: wlEmail,
                  guest_phone: wlPhone,
                  date: state.date,
                  party_size: state.party_size || 2,
                  fax: hpFax.value,
                }),
              });
              const wlResult = await res.json();
              if (wlResult.success) {
                appendBotMessage(`U staat ingeschreven op de wachtlijst voor <b>${humanDate}</b>. Er wordt contact opgenomen zodra er een tafel beschikbaar komt.`);
              }
            } catch {
              appendBotMessage('Fout bij inschrijven op de wachtlijst.');
            }
          });
        }, 100);
      }
    });
  };

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(initWidget);
  } else {
    setTimeout(initWidget, 500);
  }
})();
