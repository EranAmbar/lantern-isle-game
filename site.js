// Dora's voice at the top, and the question about her name at the bottom.
(() => {
  const he = document.documentElement.lang === 'he', from = Date.now(), $ = (id) => document.getElementById(id);
  const hear = $('hear'), sound = $('voice');
  hear.onclick = () => { sound.currentTime = 0; sound.play().catch(() => {}); };
  sound.onplay = () => hear.classList.add('on'); sound.onended = sound.onpause = () => hear.classList.remove('on');

  // "2 minutes and 5 seconds"
  function span(ms) {
    const all = Math.max(1, Math.round(ms / 1000)), m = Math.floor(all / 60), s = all % 60, out = [];
    if (m) out.push(he ? (m === 1 ? 'דקה' : m === 2 ? 'שתי דקות' : m + ' דקות') : m + (m === 1 ? ' minute' : ' minutes'));
    if (s) out.push(he ? (s === 1 ? 'שנייה אחת' : s === 2 ? 'שתי שניות' : s + ' שניות') : s + (s === 1 ? ' second' : ' seconds'));
    return out.join(he ? ' ו־' : ' and ').replace(/ו־(?=[א-ת])/, 'ו');
  }
  const names = [...document.querySelectorAll('[data-name]')];
  names.forEach((b) => { b.onclick = () => {
    const ok = b.dataset.name === 'dora', t = span(Date.now() - from);
    names.forEach((x) => { x.disabled = true; if (x.dataset.name === 'dora') x.dataset.was = 'right'; });
    $('said').textContent = he
      ? (ok ? `נכון, זאת דורה. שמרתם את השם שלה בזיכרון ${t}, תוך כדי קריאה על דברים אחרים.` : 'זאת דורה. שמות חדשים בורחים בקלות. במשחק פוגשים כל שכן ושכנה שוב ושוב, וזה עוזר לשם להישאר.')
      : (ok ? `Yes, she is Dora. You kept her name for ${t} while you read about other things.` : 'She is Dora. New names slip away easily. In the game you meet each neighbor again and again, and that helps a name stay.');
  }; });
})();
