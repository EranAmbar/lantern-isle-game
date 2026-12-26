// Reminders. A web page cannot ring a phone once it is closed, so the phone's own calendar does it.
// The game only fills in the event: as a file any calendar can open, or as a link to Google Calendar.
const Remind = (() => {
  const { C, st, $, draw, tap, top, btn, save } = Game;
  const apple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent), phone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (apple && navigator.maxTouchPoints > 1), android = /Android/i.test(navigator.userAgent);
  // On the Claude link the page has no address of its own to give, and it cannot hand out files.
  const inside = () => Store.kind === 'claude';
  const home = () => (inside() ? '' : location.origin + location.pathname);
  const now = () => new Date(), clock = (d) => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  // "three" was three fixed days in earlier versions. Now it stands for the practice days of the player's plan.
  const DAYS = () => ({ all: null, three: Plan.days() });
  const plan = () => { const [time, days] = (st.remind || (C.lastPlan(st) ? '09:00 three' : '09:00 all')).split(' '); return { time, days: days === 'three' ? 'three' : 'all' }; };

  // The two ways to add an event, the likelier one first.
  function links(e) {
    const file = `<a class="btn {c}" data-add download="lantern-isle.ics" href="data:text/calendar;charset=utf-8,${encodeURIComponent(C.calendar(e))}">${L(apple ? 'Add to the calendar on this device' : android ? 'Another calendar' : 'Outlook or another calendar')}</a>`;
    const google = `<a class="btn {c}" data-add target="_blank" rel="noopener" href="${esc(C.googleLink(e))}">${L('Google Calendar')}</a>`;
    return (inside() ? [google] : apple ? [file, google] : [google, file]).map((a, i) => a.replace('{c}', i ? '' : 'go')).join('');
  }
  const event = (more) => Object.assign({ stamp: now(), url: home() }, more);
  const play = () => { const { time, days } = plan(), on = DAYS()[days]; return event({ uid: 'play', time, on, day: C.firstDay(C.dayKey(now()), clock(now()), time, on), title: L('Lantern Isle: time to play'), text: L('Your plan for today is ready.') }); };
  const check = () => { const { time } = plan(), p = Game.plan(); return event({ uid: 'check-' + p.next, time, once: true, day: p.next, title: L('Lantern Isle: memory check-up'), text: L('It takes about 15 quiet minutes. Use the same device as last time.') }); };

  async function show() {
    for (;;) {
      const p = plan(), next = Game.plan(), tab = (v, label) => btn('days-' + v, label, '', `aria-pressed="${p.days === v}"`);
      draw(top(L('Reminders')) + `<p>${L('The calendar on your phone or computer can remind you, even when the game is closed.')}</p>
        <h3>${L('Time to play')}</h3><div class="tabs" role="group" aria-label="${L('Which days')}">${tab('three', L('My practice days'))}${tab('all', L('Every day'))}</div>${p.days === 'three' ? `<p class="small">${L('Your practice days: {0}.', Lang.list(Plan.days().map((d) => Lang.dow(d))))}</p>` : ''}
        <label for="r-time">${L('At what time?')}<input type="time" id="r-time" value="${p.time}" required></label><div class="row" id="r-play">${links(play())}</div>
        ${next.open ? '' : `<h3>${L('Your next check-up')}</h3><p>${L('It opens on {0}. This adds one reminder for that day, at the same time.', `<b>${Lang.date(next.next)}</b>`)}</p><div class="row" id="r-check">${links(check())}</div>`}
        <p id="r-msg" class="yes" role="status"></p>
        <p class="small">${L('Your calendar opens with the reminder filled in. Press Save or Add there.')}${phone && !inside() ? ' ' + L('If nothing opens on an iPhone, open the game in Safari.') : ''}</p>
        <h3>${L('To change or stop')}</h3><p>${L('Open the reminder in your calendar and delete it. Before you add a new time here, delete the old one.')}</p>
        <p class="small">${L(inside() ? 'Google gets the time and the name of the game, and nothing about you or your results.' : 'Google gets the time, the name of the game and its address, and nothing about your results.')}</p>` + btn('back', L('Back')), 'wide');
      const box = $('r-time'), fill = () => { $('r-play').innerHTML = links(play()); if ($('r-check')) $('r-check').innerHTML = links(check()); };
      box.oninput = () => { if (/^\d\d:\d\d$/.test(box.value)) { st.remind = box.value + ' ' + plan().days; save(); fill(); } };
      Game.panel.querySelectorAll('.row').forEach((r) => { r.onclick = (e) => { if (!e.target.closest('[data-add]')) return; st.remind = plan().time + ' ' + plan().days; st.reminded = C.dayKey(now()); save(); $('r-msg').textContent = L('Now save it in your calendar.'); $('r-msg').scrollIntoView({ block: 'nearest' }); }; });
      const { v } = await tap();
      if (v === 'back') return;
      if (v.startsWith('days-')) { st.remind = plan().time + ' ' + v.slice(5); save(); }
    }
  }
  return { show };
})();
