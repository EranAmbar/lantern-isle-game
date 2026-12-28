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

  // What the player told us about the reminder in the calendar, because the game cannot look there. It is out of date when the practice days have changed since.
  const set = () => { if (!st.reminded) return null; const [time, days, on] = (st.bell || st.remind || '09:00 all').split(' '); return { time, days, old: days === 'three' && !!on && on !== Plan.days().join() }; };
  const which = (days) => (days === 'three' && Plan.days().length < 7 ? Lang.list(Plan.days().map((d) => Lang.dow(d))) : L('Every day'));
  // The button on the island: a clock, and whether a reminder is there
  function tile() { const s = set(); return `<button class="mine bell" data-bell>${Film.sign('alarm')}<b>${L('Reminders')}</b><small>${!s ? L('Not set yet') : s.old ? L('Set it again') : Film.sign('tick') + Lang.clock(s.time)}</small></button>`; }

  // Once, after the first day of practice: a time to choose, and then the calendar. "Not now" is the end of it.
  const due = () => !!st.toured && !st.offered && !st.reminded && Plan.finished();
  async function offer() {
    st.offered = 1; save(); const NAMES = { same: 'Same time as today', morning: 'In the morning', evening: 'In the evening' }, list = C.moments(clock(now()));
    const v = await Game.ask(top(L('A reminder for next time?'), false) + `<div class="offer">${Film.sign('alarm')}<p>${Plan.nextDay()} ${L('Your own calendar can ring then, even when the game is closed.')}</p></div><h3>${L('What time suits you?')}</h3>
      <div class="stackup">${list.map(([k, time], i) => btn(k, `${L(NAMES[k])}<span>${Lang.clock(time)}</span>`, i ? '' : 'go')).join('')}${btn('no', L('Not now'))}</div><p class="small">${L('You can set one at any time. Press “Reminders” on the island page.')}</p>`);
    const time = (list.find(([k]) => k === v) || [])[1]; if (!time) return; st.remind = time + ' ' + (C.lastPlan(st) ? 'three' : 'all'); save(); await show();
  }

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
    let again = false;
    for (;;) {
      // With a reminder in place the page only shows it, and how to change it, so that nobody adds a second one by mistake.
      const has = set(), calm = has && !has.old, p = plan(), next = Game.plan(), tab = (v, label) => btn('days-' + v, label, '', `aria-pressed="${p.days === v}"`);
      draw(top(L('Reminders')) + (has ? `<div class="tell set">${Film.sign('alarm')}<p>${has.old ? L('Your practice days have changed since you set the reminder. Delete the old one in your calendar, and add a new one here.') : `<b>${L('Your reminder is set.')}</b> ${which(has.days)}, ${Lang.clock(has.time)}.`}</p></div>` : '') + (calm ? '' : `<p>${L('The calendar on your phone or computer can remind you, even when the game is closed.')}</p>
        <h3>${L('Time to play')}</h3><div class="tabs" role="group" aria-label="${L('Which days')}">${tab('three', L('My practice days'))}${tab('all', L('Every day'))}</div>${p.days === 'three' ? `<p class="small">${L('Your practice days: {0}.', Lang.list(Plan.days().map((d) => Lang.dow(d))))}</p>` : ''}
        <label for="r-time">${L('At what time?')}<input type="time" id="r-time" value="${p.time}" required></label><div class="row" id="r-play">${links(play())}</div><div id="r-ask" class="tell" role="status" hidden></div>`) + `
        ${next.open ? '' : `<h3>${L('Your next check-up')}</h3><p>${L('It opens on {0}. This adds one reminder for that day, at the same time.', `<b>${Lang.date(next.next)}</b>`)}</p><div class="row" id="r-check">${links(check())}</div>`}
        <p id="r-msg" class="yes" role="status"></p>
        ${calm && next.open ? '' : `<p class="small">${L('Your calendar opens with the reminder filled in. Press Save or Add there.')}${phone && !inside() ? ' ' + L('If nothing opens on an iPhone, open the game in Safari.') : ''}</p>`}
        <h3>${L('To change or stop')}</h3><p>${calm ? L('Delete the reminder in your calendar. Then press this button, and you can add a new one here.') : L('Open the reminder in your calendar and delete it. Before you add a new time here, delete the old one.')}</p>${has ? `<div class="row">${btn('gone', L('It is no longer in my calendar'))}</div>` : ''}
        <p class="small">${L(inside() ? 'Google gets the time and the name of the game, and nothing about you or your results.' : 'Google gets the time, the name of the game and its address, and nothing about your results.')}</p>` + btn('back', L('Back'), calm && next.open ? 'go' : ''), 'wide');
      if (again) { again = false; $('r-ask').hidden = false; $('r-ask').innerHTML = `<p>${L('No problem. Press a calendar above once more, and look there for “Save” or “Add”.')}</p>`; }
      const box = $('r-time'), fill = () => { if (box) $('r-play').innerHTML = links(play()); if ($('r-check')) $('r-check').innerHTML = links(check()); };
      if (box) box.oninput = () => { if (/^\d\d:\d\d$/.test(box.value)) { st.remind = box.value + ' ' + plan().days; save(); fill(); } };
      Game.panel.querySelectorAll('.row').forEach((r) => { r.onclick = (e) => { if (!e.target.closest('[data-add]')) return;
        if (r.id === 'r-check') { $('r-msg').textContent = L('Now save it in your calendar.'); $('r-msg').scrollIntoView({ block: 'nearest' }); return; }
        // The calendar opens over the game. When the player is back, the game asks how it went.
        st.remind = plan().time + ' ' + plan().days; save(); r.querySelectorAll('.go').forEach((a) => a.classList.remove('go')); $('r-ask').hidden = false; $('r-ask').innerHTML = `<p>${L('Did you save it in your calendar?')}</p><div class="row">${btn('saved', L('Yes, it is there'), 'go')}${btn('unsaved', L('Not yet'))}</div>`; $('r-ask').scrollIntoView({ block: 'nearest' });
      }; });
      const { v } = await tap();
      if (v === 'back') return;
      if (v === 'gone') { st.reminded = ''; st.bell = ''; save(); }
      if (v === 'saved') {
        const pick = plan(); st.reminded = C.dayKey(now()); st.bell = `${pick.time} ${pick.days}${pick.days === 'three' ? ' ' + Plan.days().join() : ''}`; save(); Game.Sound.good();
        await Game.ask(top(L('Your reminder is set'), false) + `<div class="offer">${Film.sign('alarm')}<p>${L('Your calendar will ring: {0}, {1}.', `<b>${which(pick.days)}</b>`, `<b>${Lang.clock(pick.time)}</b>`)}</p></div>` + btn('ok', L('Continue'), 'go')); return;
      }
      if (v === 'unsaved') { again = true; continue; }
      if (v.startsWith('days-')) { st.remind = plan().time + ' ' + v.slice(5); save(); }
    }
  }
  return { show, tile, due, offer };
})();
