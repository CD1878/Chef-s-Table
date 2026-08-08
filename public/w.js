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
        :host {
          --primary-color: #d97706;
          --bg-dark: #09090b;
          --card-bg: #18181b;
          --card-border: #27272a;
          --text-bright: #f4f4f5;
          --text-muted: #a1a1aa;
          font-family: system-ui, -apple-system, sans-serif;
          box-sizing: border-box;
        }

        * { box-sizing: border-box; margin: 0; padding: 0; }

        .widget-fab {
          position: fixed;
          bottom: 20px;
          right: 20px;
          z-index: 99999;
          background: var(--primary-color);
          color: #ffffff;
          border: none;
          border-radius: 9999px;
          padding: 14px 22px;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          box-shadow: 0 10px 25px -5px rgba(217, 119, 6, 0.4);
          display: flex;
          align-items: center;
          gap: 8px;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
          min-height: 48px;
          min-width: 48px;
        }
        .widget-fab:hover {
          transform: translateY(-2px);
          box-shadow: 0 14px 30px -5px rgba(217, 119, 6, 0.5);
        }

        .widget-panel {
          position: fixed;
          bottom: 80px;
          right: 20px;
          width: 380px;
          max-width: calc(100vw - 32px);
          height: 580px;
          max-height: calc(100vh - 100px);
          background: var(--bg-dark);
          border: 1px solid var(--card-border);
          border-radius: 16px;
          box-shadow: 0 20px 40px rgba(0,0,0,0.6);
          z-index: 99999;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          opacity: 0;
          transform: translateY(20px) scale(0.95);
          pointer-events: none;
          transition: opacity 0.25s ease, transform 0.25s ease;
        }

        .widget-panel.open {
          opacity: 1;
          transform: translateY(0) scale(1);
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
          padding: 16px 20px;
          background: var(--card-bg);
          border-bottom: 1px solid var(--card-border);
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .header-info { display: flex; align-items: center; gap: 10px; }
        .header-avatar {
          width: 36px; height: 36px; border-radius: 50%; background: var(--primary-color);
          display: flex; align-items: center; justify-content: center; font-weight: 700; color: #fff;
        }
        .header-title { font-size: 15px; font-weight: 600; color: var(--text-bright); }
        .header-status { font-size: 12px; color: #10b981; display: flex; align-items: center; gap: 4px; }
        .header-status::before { content: ''; width: 6px; height: 6px; background: #10b981; border-radius: 50%; }
        .close-btn {
          background: transparent; border: none; color: var(--text-muted); font-size: 20px;
          cursor: pointer; padding: 4px 8px; min-height: 44px; min-width: 44px;
        }

        .chat-body {
          flex: 1;
          padding: 16px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .message {
          max-width: 85%;
          padding: 12px 16px;
          border-radius: 14px;
          font-size: 14px;
          line-height: 1.5;
          word-break: break-word;
        }

        .message.bot {
          align-self: flex-start;
          background: var(--card-bg);
          color: var(--text-bright);
          border-bottom-left-radius: 4px;
          border: 1px solid var(--card-border);
        }

        .message.user {
          align-self: flex-end;
          background: var(--primary-color);
          color: #ffffff;
          border-bottom-right-radius: 4px;
        }

        .quick-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 8px;
        }
        .chip-btn {
          background: #27272a;
          color: var(--text-bright);
          border: 1px solid #3f3f46;
          border-radius: 20px;
          padding: 8px 14px;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          min-height: 44px;
          transition: background 0.15s ease, border-color 0.15s ease;
        }
        .chip-btn:hover {
          background: #3f3f46;
          border-color: var(--primary-color);
        }

        .chat-footer {
          padding: 12px 16px;
          background: var(--card-bg);
          border-top: 1px solid var(--card-border);
          display: flex;
          gap: 8px;
        }

        .chat-input {
          flex: 1;
          background: #09090b;
          border: 1px solid #27272a;
          border-radius: 20px;
          padding: 10px 16px;
          color: var(--text-bright);
          font-size: 14px;
          outline: none;
        }
        .chat-input:focus { border-color: var(--primary-color); }

        .send-btn {
          background: var(--primary-color);
          color: #fff;
          border: none;
          border-radius: 50%;
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          min-height: 44px;
          min-width: 44px;
        }

        .hp-field {
          display: none !important;
          visibility: hidden !important;
          position: absolute !important;
          left: -9999px !important;
        }

        .form-step {
          display: flex;
          flex-direction: column;
          gap: 10px;
          background: #18181b;
          padding: 14px;
          border-radius: 12px;
          border: 1px solid #27272a;
          margin-top: 8px;
        }
        .form-input {
          background: #09090b;
          border: 1px solid #3f3f46;
          border-radius: 8px;
          padding: 10px 12px;
          color: #fff;
          font-size: 14px;
        }
        .form-submit {
          background: var(--primary-color);
          color: #fff;
          border: none;
          border-radius: 8px;
          padding: 12px;
          font-weight: 600;
          cursor: pointer;
          min-height: 44px;
        }
      </style>

      <button class="widget-fab" id="fab-trigger" aria-label="Reserveer een tafel">
        <span>💬</span>
        <span>Reserveer</span>
      </button>

      <div class="widget-panel" id="widget-panel">
        <div class="panel-header">
          <div class="header-info">
            <div class="header-avatar">H</div>
            <div>
              <div class="header-title">Flo's Deli Host</div>
              <div class="header-status">Online</div>
            </div>
          </div>
          <button class="close-btn" id="close-trigger" aria-label="Sluit chat">✕</button>
        </div>

        <div class="chat-body" id="chat-body">
          <div class="message bot">
            Hoi! Wanneer wil je komen eten?
            <div class="quick-chips">
              <button class="chip-btn" data-action="quick_tonight">Vanavond 20:00</button>
              <button class="chip-btn" data-action="quick_weekend">Dit weekend</button>
              <button class="chip-btn" data-action="quick_custom">Kies zelf</button>
            </div>
          </div>
        </div>

        <div class="chat-footer">
          <input type="text" class="chat-input" id="user-input" placeholder="bv. Vrijdag om 20:00 met 4..." aria-label="Bericht aan de Host" />
          <input type="text" class="hp-field" id="hp-fax" name="fax" tabindex="-1" autocomplete="off" />
          <button class="send-btn" id="send-trigger" aria-label="Verstuur bericht">➔</button>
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

      // If we are currently waiting for party size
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

        // CHECK IF PARTY SIZE IS MISSING! MUST ASK CLARIFICATION!
        if (!state.party_size) {
          state.step = 'awaiting_party_size';
          appendBotMessage('Met hoeveel personen kom je eten?', `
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
        appendBotMessage('Excuses, ik kon je vraag niet verwerken. Probeer het opnieuw.');
      }
    };

    const fetchAvailability = async (date, partySize, targetTime, areaPref) => {
      const humanDate = formatHumanDate(date);
      appendBotMessage(`Even kijken naar beschikbaarheid rond <b>${targetTime || '20:00'}</b> voor <b>${partySize} personen</b> op <b>${humanDate}</b>...`);

      try {
        const res = await fetch(`${baseUrl}/api/widget/availability?client_id=${clientId}&date=${date}&party_size=${partySize}&area_pref=${encodeURIComponent(areaPref || '')}`);
        const data = await res.json();

        if (!data.is_open) {
          appendBotMessage(`Helaas, we zijn gesloten op ${humanDate}: ${data.close_reason || ''}. Probeer een andere datum!`);
          return;
        }

        const availableSlots = data.available_slots.filter(s => s.available);

        if (availableSlots.length === 0) {
          appendBotMessage(`Om ${targetTime || '20:00'} zitten we helaas vol op ${humanDate}.`, `
            <div style="margin-top: 6px;"><b>Hier zijn alternatieven:</b></div>
            <div class="quick-chips">
              <button class="chip-btn" data-action="quick_weekend">📅 Ander weekend</button>
              <button class="chip-btn" data-action="join_waitlist">⏳ Op de wachtlijst inschrijven</button>
            </div>
          `);
          return;
        }

        // FILTER & SORT SLOTS CENTERED AROUND TARGET TIME (within +/- 90 minutes)
        let targetMinutes = 20 * 60; // default 20:00
        if (targetTime && targetTime.includes(':')) {
          const parts = targetTime.split(':');
          targetMinutes = parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
        }

        // Sort slots by closeness to targetTime
        const sortedSlots = [...availableSlots].sort((a, b) => {
          const aTime = a.start_time.substring(11, 16).split(':');
          const bTime = b.start_time.substring(11, 16).split(':');
          const aMins = parseInt(aTime[0], 10) * 60 + parseInt(aTime[1], 10);
          const bMins = parseInt(bTime[0], 10) * 60 + parseInt(bTime[1], 10);

          return Math.abs(aMins - targetMinutes) - Math.abs(bMins - targetMinutes);
        });

        // Filter slots within +/- 120 minutes of target time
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

        appendBotMessage(`Er is plek op <b>${humanDate}</b>! Beschikbare tijden rond <b>${targetTime || '20:00'}</b>:`, `<div class="quick-chips">${slotsHtml}</div>`);
      } catch {
        appendBotMessage('Fout bij het ophalen van beschikbaarheid.');
      }
    };

    const renderContactForm = (slotTime) => {
      state.target_time = slotTime;
      const humanDate = formatHumanDate(state.date);
      appendBotMessage(`Top! Je gekozen tijd is <b>${slotTime}</b> op <b>${humanDate}</b> met <b>${state.party_size} personen</b>. Vul je gegevens in:`, `
        <div class="form-step">
          <input type="text" class="form-input" id="guest-name" placeholder="Je volle naam" required />
          <input type="email" class="form-input" id="guest-email" placeholder="Je e-mailadres" required />
          <input type="tel" class="form-input" id="guest-phone" placeholder="Je telefoonnummer" required />
          <input type="text" class="form-input" id="guest-notes" placeholder="Opmerking (bv. allergie, terras)" />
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
                ? `Er is een bevestigingsmail gestuurd naar <b>${result.email_sent_to}</b>.`
                : `Je reservering staat vast. De bevestigingsmail volgt zo snel mogelijk.`;

              appendBotMessage(`🎉 <b>Bedankt ${cleanName}!</b><br><br>Je reservering bij Flo's Deli staat vast op <b>${dateStr} om ${state.target_time}</b>.<br><br>${emailNotice}<br><br>Tot snel!`);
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
        appendUserMessage('Ik wil op de wachtlijst');
        const humanDate = formatHumanDate(state.date);
        appendBotMessage(`Vul je gegevens in voor de wachtlijst op <b>${humanDate}</b>:`, `
          <div class="form-step">
            <input type="text" class="form-input" id="wl-name" placeholder="Je volle naam" required />
            <input type="email" class="form-input" id="wl-email" placeholder="Je e-mailadres" required />
            <input type="tel" class="form-input" id="wl-phone" placeholder="Je telefoonnummer" required />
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
                appendBotMessage(`⏳ <b>Bedankt ${wlName}!</b> Je bent ingeschreven op de wachtlijst voor <b>${humanDate}</b>. We sturen een bericht zodra er een tafel vrijkomt!`);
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
