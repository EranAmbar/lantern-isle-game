// "Why this helps": one page for each game. What it practices, what studies found, and what they did not show.
// Every finding was checked against the study's own summary, and its source is next to it.
const Why = (() => {
  const { top, btn, ask } = Game;
  const PMC = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC', DOI = 'https://doi.org/';
  // A study: what it is about, what it found, and [address, who and when], ...
  const PAGES = {
    green: () => ({
      does: L('You connect a new face to a name, and later you bring the name back yourself.'),
      studies: [
        [L('Bringing a name back yourself'), L('In a study with faces and names, people in middle age and older remembered more when they were asked for the name than when they only looked again. For the older group this worked only if they were told the right answer, so this game always shows it.'), [PMC + '2990807/', L('{0} and others, {1}', 'Tse', 2010)]],
        [L('Saying it aloud'), L('People remember words better when they read them aloud. The gain is smaller for older adults, but it is there.'), [DOI + '10.1037/a0028309', L('{0} and {1}, {2}', 'Lin', 'MacLeod', 2012)]],
      ],
      mind: L('These studies show that you keep the names you practice. They do not show that every new name becomes easier.'),
    }),
    market: () => ({
      does: L('You hold spoken requests in mind while you do something else. This is called working memory.'),
      studies: [
        [L('Practicing working memory'), L('27 experiments together, with 1,130 healthy older adults, found small gains that lasted, on tasks like the ones people practiced. The effect on reasoning was very small.'), [DOI + '10.1016/j.neubiorev.2019.05.009', L('{0} and others, {1}', 'Teixeira-Santos', 2019)]],
        [L('Training the ear'), L('In a study of 487 adults aged 65 and over, 40 hours of listening exercises on a computer improved memory for spoken things a little more than educational films with quizzes did. That is a different program from this game, and the company that makes it paid for the study.'), [PMC + '4169294/', L('{0} and others, {1}', 'Smith', 2009)]],
      ],
      mind: L('Expect to get better at orders like these. In daily life, a shopping list is still a good idea.'),
    }),
    inn: () => ({
      does: L('You take in a story, keep it for a while, and then tell it back and answer questions.'),
      studies: [
        [L('Being asked about it'), L('In a study of 180 people, 60 of them aged 55 to 65, being tested helped them remember, both right away and two days later. It helped the older group as much as the younger ones.'), [DOI + '10.1037/a0030890', L('{0} and {1}, {2}', 'Meyer', 'Logan', 2013)]],
        [L('Being asked again later'), L('In a study of 50 people with mild memory impairment, recalling after longer and longer breaks helped them bring back more words from a list. Their other memory scores did not change. The daily walk uses this idea with the stories.'), [PMC + '5461696/', L('{0} and others, {1}', 'Han', 2017)]],
      ],
      mind: L('Listening to a talk in a game does not replace talking with people.'),
    }),
    dock: () => ({
      does: L('You hold a path of places in mind, in the right order, using only your eyes.'),
      studies: [
        [L('Practicing with places'), L('Adults aged 70 to 80 practiced a task with places on a screen for about 15 minutes a day, on 45 days. They got much better at it and also better at closely related tasks, and part of the gain was still there three months later. They did not get better at a different kind of memory task.'), [DOI + '10.1037/a0014343', L('{0} and others, {1}', 'Li', 2008)]],
      ],
      mind: L('Expect to follow longer paths here. This does not show that you will find your keys more easily.'),
    }),
    bell: () => ({
      does: L('You hold a tune in mind with your ears alone, and then you play it back.'),
      studies: [
        [L('Music and memory'), L('Nine studies together, with 625 healthy adults aged 60 and over, found that music programs brought small gains in memory and thinking, but not in attention. The authors ask for larger and better studies.'), [PMC + '12669183/', L('{0} and others, {1}', 'Tang', 2025)]],
        [L('Remembering tones'), L('132 healthy older adults took piano or music listening lessons for six months. Those who trained more also improved more at remembering tones.'), [PMC + '12172798/', L('{0} and others, {1}', 'Marie', 2023)]],
      ],
      mind: L('Those were full music programs. Playing back short tunes is much less than that. If you enjoy it, think about singing or learning an instrument.'),
    }),
    lookout: () => ({
      does: L('You take in two things at once, in less and less time.'),
      studies: [
        [L('Ten years later'), L('In a study of 2,832 older adults, people who had ten sessions of quick-look training were still better at such tasks ten years later. They also reported less trouble with daily tasks than people who had no training.'), [PMC + '4055506/', L('{0} and others, {1}', 'Rebok', 2014)]],
        [L('Twenty years later'), L('In the same study, people who trained quick looking and came back for refreshers were diagnosed with dementia less often. Researchers disagree about how sure this is.'), [PMC + '12884427/', L('Study')], [PMC + '13284741/', L('Criticism')]],
      ],
      mind: L('The Lookout uses the same idea, but it is not the same program, and no study has tested it.'),
    }),
    light: () => ({
      does: L('This is a measurement, not practice. It shows how much you can hold in mind, heard and seen, and for how long.'),
      studies: [
        [L('Why numbers and squares'), L('Repeating numbers and tapping squares in order are common ways to measure short-term memory. In a study of 187 people aged 18 to 82, memory for places went down faster with age than memory for numbers.'), [DOI + '10.1080/09658211.2015.1076849', L('{0} and others, {1}', 'Woods', 2016)]],
        [L('Why the first session does not count'), L('On a set of short computer tests, people did better the second time just because they knew the tests by then. After that, a month’s break brought no more gain of this kind. The people in this study were 18 to 40 years old.'), [DOI + '10.1080/13803390500205718', L('{0} and others, {1}', 'Falleti', 2006)]],
      ],
      mind: L('It is not a medical test. Noise, a bad night or a busy day can lower a result, so look at several check-ups together. If your memory worries you, talk to your doctor.'),
    }),
    plan: () => ({
      does: L('You choose what you want to get better at, practice on set days, and see how far you have come. A test at the start and one at the end show what has changed.'),
      studies: [
        [L('Three days a week'), L('In 52 studies with 4,885 healthy people aged 60 and over, computer training helped a little. Training more than three times a week did not help. Training in a group helped, and training alone at home did not, so ask someone to join you when you can.'), [DOI + '10.1371/journal.pmed.1001756', L('{0} and others, {1}', 'Lampit', 2014)]],
        [L('Seeing how far you have come'), L('138 studies with nearly 20,000 people found that those who kept track of their progress reached their goals more often. It helped more when the progress was written down. None of these studies tested this game.'), [DOI + '10.1037/bul0000025', L('{0} and others, {1}', 'Harkin', 2016)]],
        [L('Testing yourself'), L('Older adults who practiced testing themselves at home got better at learning new things, even those who had tested themselves before. This is the idea behind the ten words at the start and the end of a session.'), [DOI + '10.1159/000266030', L('{0} and others, {1}', 'Bailey', 2010)]],
      ],
      mind: L('A goal helps you keep going. It does not improve memory by itself. The goals and the ten words were made for this game, and no study has tested them, so compare your results only with your own start.'),
    }),
    walk: () => ({
      does: L('You bring back names and stories after a day, 3 days, a week and longer.'),
      studies: [
        [L('Longer and longer breaks'), L('In a study of 50 people with mild memory impairment, recalling after longer and longer breaks helped them bring back more words from a list. Their other memory scores did not change.'), [PMC + '5461696/', L('{0} and others, {1}', 'Han', 2017)]],
        [L('With someone’s help'), L('35 studies together found that, for people with mild memory impairment, computer training guided by a professional did more than training alone. The owl and a person next to you are not professionals.'), [PMC + '10764827/', L('{0} and others, {1}', 'Chan', 2024)]],
      ],
      mind: L('The walk helps you keep what you practice in it. That is not proof that it helps you remember other things.'),
    }),
  };
  const link = ([u, t]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  const pic = (k) => Film.art(k === 'plan' ? 'goals' : k);
  const NAMES = () => Game.SPOTS.map(([k, n, sub]) => [k, L(n), L(sub)]).concat([['walk', L('The daily walk'), L('Names and stories from earlier days')], ['plan', L('My plan'), L('Goals, practice days and ten words')]]);
  async function show(kind) {
    const p = PAGES[kind](), name = NAMES().find(([k]) => k === kind)[1];
    await ask(top(L('Why this helps')) + `<div class="with">${pic(kind)}<h3>${name}</h3></div><h3>${L(kind === 'light' ? 'What you do here' : 'What you practice')}</h3><p>${p.does}</p><h3>${L('What studies found')}</h3><ul class="tips free">${p.studies.map(([b, t, ...s]) => `<li><b>${b}</b><span>${t} ${s.map(link).join(', ')}</span></li>`).join('')}</ul><h3>${L('Keep in mind')}</h3><p>${p.mind}</p>` + btn('back', L('Back'), 'go'), 'wide');
  }
  // The buttons for all the pages, for the "Good to know" page.
  const list = () => `<div class="stackup scenes">${NAMES().map(([k, n, sub]) => btn('why-' + k, `${pic(k)}<span><b>${n}</b><small>${sub}</small></span>`)).join('')}</div>`;
  return { show, list, PAGES, KINDS: Object.keys(PAGES) };
})();
