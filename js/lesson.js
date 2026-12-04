const $ = id => document.getElementById(id);
const LKEY = 'coursehub-lesson-1.1', MKEY = 'coursehub-demo-2';
const read = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) || fallback; } catch { return fallback; } };
let saveFailed = false;
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { saveFailed = true; } };

const saved = read(LKEY, {});
const state = { step: 0, passed: [], drafts: [], misses: 0, ...saved };
const map = read(MKEY, { stars: [], night: matchMedia('(prefers-color-scheme: dark)').matches });
const save = () => write(LKEY, state);

// Editor: CodeMirror when its CDN loaded, otherwise the plain text box.
const box = $('code');
let cm = null, loading = false;
if (window.CodeMirror) {
  cm = CodeMirror.fromTextArea(box, { mode: 'text/x-java', lineNumbers: true, indentUnit: 4, tabSize: 4, matchBrackets: true, autoCloseBrackets: true, screenReaderLabel: 'Java code',
    extraKeys: { 'Cmd-Enter': () => go(false), 'Ctrl-Enter': () => go(false), Tab: e => e.somethingSelected() ? e.indentSelection('add') : e.replaceSelection(' '.repeat(4 - e.getCursor().ch % 4)), Esc: e => e.getInputField().blur() } });
  cm.on('change', () => changed(cm.getValue()));
} else box.addEventListener('input', () => changed(box.value));
const getCode = () => cm ? cm.getValue() : box.value;
function setCode(v) { loading = true; cm ? cm.setValue(v) : box.value = v; loading = false; cm?.clearHistory(); fileName(v); }
function fileName(v) { $('file').textContent = (v.match(/\bclass\s+([A-Za-z_]\w*)/)?.[1] || 'Main') + '.java'; }
function changed(v) { if (loading) return; state.drafts[state.step] = v; fileName(v); save(); }

function show(i, focus) {
  state.step = i; save();
  const s = LESSON[i];
  $('stepTitle').textContent = s.title;
  $('teach').innerHTML = s.teach;
  $('task').innerHTML = s.task;
  $('expected').textContent = s.expect;
  $('hint').innerHTML = s.hint;
  $('hintBox').open = false;
  $('count').textContent = `Step ${i + 1} of ${LESSON.length}`;
  setCode(state.drafts[i] ?? s.starter);
  clearResults();
  if (state.passed[i]) verdict('pass', 'You have passed this step.');
  pager(); $('text').scrollTop = 0;
  if (focus) { $('stepTitle').focus({ preventScroll: true }); scrollTo(0, 0); }
}

function pager() {
  const i = state.step, last = i === LESSON.length - 1;
  $('prev').disabled = i === 0;
  $('next').disabled = !state.passed[i];
  $('next').textContent = last ? 'Finish lesson' : 'Continue';
  $('next').title = state.passed[i] ? '' : 'Pass the check to continue';
  const reach = LESSON.findIndex((_, n) => !state.passed[n]);
  $('steps').innerHTML = LESSON.map((s, n) => `<li><button type="button" data-n="${n}" class="${state.passed[n] ? 'passed' : ''}" ${n === i ? 'aria-current="step"' : ''} ${reach !== -1 && n > reach ? 'disabled' : ''} aria-label="Step ${n + 1}, ${s.short}${state.passed[n] ? ', passed' : ''}" title="${s.short}"></button></li>`).join('');
}

function clearResults() {
  $('verdict').hidden = true;
  $('output').textContent = 'Press Run to see what your program prints.';
  $('output').className = 'empty';
}
function verdict(kind, title, detail = '') {
  const v = $('verdict');
  v.hidden = false; v.className = `verdict ${kind}`;
  v.innerHTML = '<b></b><div></div>';
  v.firstChild.textContent = title; v.lastChild.innerHTML = detail;
}
const esc = t => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

// Plain-language help shown above the real compiler message.
const HELP = [
  [/';' expected/, 'A semicolon is missing. Check the end of the line Java points to.'],
  [/unclosed string literal/, 'A string is missing its closing double quote.'],
  [/reached end of file/, 'A closing brace } is probably missing.'],
  [/package system does not exist/, 'Java is case-sensitive. Write System with a capital S.'],
  [/cannot find symbol/, 'Java does not recognise a word. Check spelling and capital letters.'],
  [/\) expected|'\(' expected/, 'A parenthesis is missing.'],
  [/not a statement|illegal start/, 'Java cannot read this line. Check the quotes, parentheses and semicolon.'],
  [/ArithmeticException/, 'The program tried to divide a whole number by zero.'],
];
const help = out => HELP.find(([re]) => re.test(out))?.[1];
const tidy = t => t.replace(/\r/g, '').split('\n').map(l => l.trimEnd()).join('\n').replace(/\n+$/, '');
const noComments = src => src.replace(/("(?:\\.|[^"\\])*")|\/\/.*|\/\*[\s\S]*?\*\//g, (m, str) => str || '');

function difference(got, want) {
  const a = got.split('\n'), b = want.split('\n');
  const n = b.findIndex((l, i) => l !== a[i]);
  if (n === -1) return `Your program printed ${a.length - b.length} more line(s) than expected.`;
  if (a[n] === undefined || got === '') return `Line ${n + 1} is missing. Expected <code>${esc(b[n])}</code>`;
  return `Line ${n + 1} is different.<br>Expected <code>${esc(b[n])}</code><br>You printed <code>${esc(a[n])}</code>`;
}

let busy = false;
async function go(checking) {
  if (busy) return;
  busy = true; $('run').disabled = $('check').disabled = true;
  const i = state.step, s = LESSON[i], src = getCode();
  $('verdict').hidden = true;
  $('status').textContent = 'Running…';
  try {
    const r = await Java.execute(src);
    if (state.step !== i) return;
    const out = $('output');
    out.className = r.ok && !/^(java\.|Exception)/m.test(r.output) ? '' : 'error';
    out.textContent = r.output || (r.ok ? 'Your program ran but printed nothing.' : 'Java could not compile this program.');
    const crashed = out.className === 'error' && r.ok;
    if (r.timedOut) {
      if (r.output.length > 2000) out.textContent = r.output.slice(0, 2000) + '\n… (more output not shown)';
      verdict('fail', 'Your program ran too long and was stopped', `It was still running after ${r.seconds} seconds. A loop is probably never ending, so check that its condition can become false.`);
      if (checking) state.misses++;
    } else if (!r.ok || crashed) {
      verdict('fail', r.ok ? 'Your program stopped with an error' : 'Java found a mistake before running', esc(help(r.output) || 'Read the message below. It includes the line number.'));
      if (checking) state.misses++;
    } else if (checking) {
      const want = tidy(s.expect), got = tidy(r.output);
      const missing = s.needs?.find(([re]) => !re.test(noComments(src)));
      if (got !== want) { state.misses++; verdict('fail', 'Not quite yet', difference(got, want)); }
      else if (missing) { state.misses++; verdict('fail', 'The output is right, with one thing to change', esc(missing[1])); }
      else {
        state.passed[i] = true;
        verdict('pass', 'Correct!', s.judge ? 'Now submit it on DMOJ using the steps on the left, then finish the lesson.' : 'Press <b>Continue</b> for the next step.');
      }
    }
    save(); pager();
    $('status').textContent = saveFailed ? 'This browser is not saving your work.' : 'Java is ready';
  } catch (e) {
    console.error(e);
    $('status').textContent = '';
    verdict('fail', 'Java could not start', 'Check your internet connection, then reload this page. Your code is saved.');
  } finally { busy = false; $('run').disabled = $('check').disabled = false; }
}

function finish() {
  const stars = state.misses <= 2 ? 3 : state.misses <= 5 ? 2 : 1;
  map.stars[0] = Math.max(stars, map.stars[0] || 0);
  write(MKEY, map);
  if (saveFailed) return verdict('fail', 'Progress could not be saved', 'This browser is blocking storage, so the map will not remember this lesson.');
  location.href = 'index.html#finished';
}

$('run').onclick = () => go(false);
$('check').onclick = () => go(true);
$('prev').onclick = () => show(state.step - 1, true);
$('next').onclick = () => state.step === LESSON.length - 1 ? finish() : show(state.step + 1, true);
$('steps').onclick = e => { const b = e.target.closest('button'); if (b) show(+b.dataset.n, true); };
$('reset').onclick = () => {
  if (getCode() !== LESSON[state.step].starter && !confirm('Replace your code for this step with the starting code?')) return;
  delete state.drafts[state.step]; setCode(LESSON[state.step].starter); save(); clearResults();
};

const SUN = 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19';
const MOON = 'M19 15A8 8 0 019 5a8 8 0 1010 10z';
function theme() {
  document.documentElement.classList.toggle('night', map.night);
  $('theme').setAttribute('aria-pressed', map.night);
  $('themePath').setAttribute('d', map.night ? SUN : MOON);
}
$('theme').onclick = () => { map.night = !map.night; write(MKEY, map); theme(); };

theme();
show(Math.min(state.step, LESSON.length - 1));
Java.start().then(() => { if (!busy) $('status').textContent = 'Java is ready'; })
  .catch(() => { $('status').textContent = 'Java did not load. Check your internet connection and reload.'; });
