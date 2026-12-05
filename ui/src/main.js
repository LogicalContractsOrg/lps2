/* main.js — the LPS2 IDE (M14).
 *
 * Editor on the left, visualisers on the right, a splitter between them, and a
 * menu bar over the top. Everything it knows about the engine it learns from
 * /lpsapi (see api.js), which is the constraint the plan kept from the old
 * "reference client" rule: if the editor can do it, curl can do it.
 *
 * Three things are worth knowing before reading further:
 *
 *   * **Several files are open at once** (tabs.js). Everything to the right of
 *     the splitter is about the file whose tab is lit, including its run.
 *   * **Monaco's own features are opt-in** (monaco-contrib.js). The API entry
 *     point ships no context menu, no find widget and no folding.
 *   * **There is no explain pane.** "Why did that happen?" is asked by
 *     right-clicking the thing, in whichever visualiser drew it (why.js).
 */
/*  The editor API only, not the `monaco-editor` entry point: that one pulls in
 *  every one of Monaco's ~90 bundled languages (abap, apex, bicep, …), none of
 *  which an LPS file has any use for, and it triples the build. The relative
 *  path sidesteps the package's own exports map, which does not offer this
 *  subpath. */
import * as monaco from '../node_modules/monaco-editor/esm/vs/editor/editor.api.js';
import './monaco-contrib.js';
import { installContextMenuTheme } from './context-menu-theme.js';
import { registerLps, LANGUAGE_ID, setVocabulary, vocabulary } from './lps-language.js';
import { registerLe, LE_LANGUAGE_ID, templateCompletions } from './le-language.js';
import * as api from './api.js';
import '../static/examples-search.js';   // window.ExamplesSearch, shared with the start page
import { el, empty, renderTimeline, hasComposites, hasEnglish, hasRefusedActions, renderChanges, renderExplanation, renderInternal, renderGenerated } from './panes/basic.js';
import { renderAutomaton } from './panes/automaton.js';
import { renderScene2d } from './panes/scene2d.js';
import { renderComic, markCycle as markComicCycle } from './panes/comic.js';
import { setTemplates } from './le-words.js';
import { wireMouse } from './panes/mouse.js';
import { renderScene3d } from './panes/scene3d.js';
import { renderSceneStrip } from './panes/scenes.js';
import { mountAssistant } from './assistant.js';
import { mountLive } from './live.js';
import { mountPlay } from './play.js';
import * as tabs from './tabs.js';
import { docQueryAt, openDocQuery } from './doc-for-this.js';
import { initWhy, wireWhy, openWhy } from './why.js';
import { icons as ICONS, licenses as ICON_LICENSES, iconUrl } from './icons.js';
import { patterns as FILLS, patternUrl } from './patterns.js';
import { models as OBJECTS, missingModels } from './models3d.js';
import { pageIsOfThisBuild } from './build-check.js';

/*  Monaco's worker — the one thing on this page that is not fetched by a
 *  relative URL of the page's own.
 *
 *  `getWorkerUrl` hands Monaco a string, which Monaco resolves against
 *  document.baseURI and then *dynamically imports from inside a blob worker*.
 *  As soon as the page is not on the origin the server ends up answering from
 *  (a plain-http address for a server that redirects to https, say), that
 *  import is cross-origin, no CORS header allows it, and it fails — as an
 *  unhandled rejection, from a blob URL with no stack, which is what
 *  "Failed to fetch dynamically imported module:
 *  …/editor.worker.js#editorWorkerService" was.
 *
 *  So build the Worker here instead. Its URL comes from the URL of this
 *  bundle, which is the page's own origin by construction and is right
 *  wherever dist/ is mounted; the worker bundle sits beside it (build.mjs).
 *  api.js moves the page when the server answers from another origin — this
 *  keeps the editor working in the moment before it does. */
self.MonacoEnvironment = {
  getWorker() {
    const w = new Worker(new URL('editor.worker.js', import.meta.url), { name: 'lps-editor-worker' });
    //  Monaco's own handler for a worker that fails to start rethrows the
    //  event on the next tick, which reaches the error reports as a bare
    //  "ErrorEvent" naming nothing and pointing nowhere. This listener runs
    //  first (it is attached before Monaco is given the worker), says which
    //  file did not load and what that costs, and stops there.
    w.addEventListener('error', (e) => {
      e.stopImmediatePropagation();
      console.warn('the editor worker (editor.worker.js) did not start: '
        + 'link detection and the other features computed there are off; '
        + 'everything else works');
    });
    return w;
  },
};

const $ = (id) => document.getElementById(id);
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem('lps.' + k)) ?? d; } catch { return d; } },
  set: (k, v) => localStorage.setItem('lps.' + k, JSON.stringify(v)),
};

/*  `state` mirrors the active tab. The assistant, the live panel and the panes
 *  all read it, and mirroring is cheaper than teaching each of them about
 *  tabs — the one rule is that anything written here on behalf of a file must
 *  also be written back to its tab (see syncToTab). */
export const state = {
  editor: null,
  program: null,
  session: null,
  cycle: 0,
  maxCycle: 0,
  profile: null,
  //  What is worth drawing of the last run (AnimationPlan §5): the fluents
  //  that tell its states apart, the cycles worth a frame, the states it
  //  returns to. Fetched once per run; the scene panes seek by it and the
  //  scene strip is keyed on it.
  focus: null,
  pane: store.get('pane', 'timeline'),
  fileName: 'untitled.lps',
  fileHandle: null,
  dirty: false,
  live: null,
};

function syncFromTab(t) {
  state.program = t.program; state.session = t.session;
  state.cycle = t.cycle; state.maxCycle = t.maxCycle;
  state.profile = t.profile; state.fileName = t.name;
  state.focus = t.focus || null;
  state.fileHandle = t.handle; state.dirty = t.dirty;
  state.lastRun = t.lastRun || null;
  state.le = t.le || null;
  /*  The words this program's own author used, for the panes to say its terms
   *  in (le-words.js, the review's R5). A Logical English document declares
   *  them; anything else has none and is drawn exactly as before. Both halves
   *  of a pair get them: the companion is the same program. */
  const wordsFrom = tabs.lePair(t);
  setTemplates(wordsFrom ? wordsFrom.le.model.getValue() : '');
  if (tabs.syntaxOf(t.name) === 'le') {
    ensureLeMode(); checkLeAvailable();
    //  Which exporters can write this document, asked once: the Export
    //  menu item greys itself out, with the reason, when none can.
    if (t.exportFormats === undefined) {
      t.exportFormats = null;
      api.api({ operation: 'export_formats', source: t.model.getValue(), name: t.name })
        .then((r) => { t.exportFormats = r.formats || []; })
        .catch(() => { t.exportFormats = undefined; });
    }
  }
  setCycleBounds();
  $('pane-program').textContent = t.name;
  window.dispatchEvent(new CustomEvent('lps-profile', { detail: t.profile }));
  //  The toolbar's maxTime shows the program's own, as a starting point. A
  //  different file is a different program, so a value typed for the last one
  //  does not follow it here.
  const mt = $('max-time');
  delete mt.dataset.edited;
  mt.value = t.profile?.max_time ?? '';
  setStale(false);
  markPaneAvailability();
  syncPaneHeader();
  setStatus(t.lastRun || 'ready');
  refreshPane();
  analyseNow();
}

function syncToTab() {
  const t = tabs.activeTab();
  if (!t) return;
  t.program = state.program; t.session = state.session;
  t.cycle = state.cycle; t.maxCycle = state.maxCycle;
  t.profile = state.profile; t.handle = state.fileHandle;
  t.focus = state.focus;
  t.dirty = state.dirty;
}

/* ---- editor -------------------------------------------------------------- */

function makeEditor() {
  registerLps(monaco);
  const theme = store.get('theme', 'lps-dark');
  /*  Key events that are not keyboard events, kept away from Monaco. Monaco
   *  turns every keydown/keyup on the body into a StandardKeyboardEvent and
   *  calls getModifierState() on it; Chrome's autofill and password managers
   *  dispatch plain Events named `keydown` when a suggestion is picked in an
   *  input, and Monaco threw "t.getModifierState is not a function" (seen in
   *  LE2's editor, which shares the fix). The window's capture phase runs
   *  first and stops only those. */
  for (const type of ['keydown', 'keyup', 'keypress']) {
    window.addEventListener(type, (e) => {
      if (!(e instanceof KeyboardEvent)) e.stopImmediatePropagation();
    }, true);
  }
  installContextMenuTheme();
  state.editor = monaco.editor.create($('editor'), {
    value: '',
    language: LANGUAGE_ID,
    theme,
    fontSize: store.get('fontSize', 13),
    minimap: { enabled: false },
    automaticLayout: true,
    scrollBeyondLastLine: false,
    renderWhitespace: 'selection',
    tabSize: 4,
    contextmenu: true,
    //  Both halves of what VS Code does with a selection: light up the other
    //  occurrences of the selected text, and of the word under the cursor.
    selectionHighlight: true,
    occurrencesHighlight: 'singleFile',
    folding: true,
    foldingStrategy: 'auto',
    showFoldingControls: 'always',
    //  Diagnostics live in the editor now, so the ruler and the overview need
    //  to carry them.
    renderValidationDecorations: 'on',
    quickSuggestions: { other: true, comments: false, strings: false },
    //  The editor's column clips its content — see style.css — so the widgets
    //  that are meant to escape it (suggest, hover, parameter hints) have to be
    //  told to hang themselves off the body instead of off the editor.
    fixedOverflowWidgets: true,
  });
  document.body.dataset.theme = theme === 'lps-light' ? 'light' : 'dark';

  tabs.initTabs(monaco, state.editor, (t) => { syncFromTab(t); });
  tabs.mountTabs($('filetabs'));

  let timer = null;
  state.editor.onDidChangeModelContent(() => {
    //  Loading a file is not editing it. Without this guard every freshly
    //  opened tab is born with an unsaved-changes dot.
    if (!tabs.isLoading()) {
      state.dirty = true;
      const t = tabs.activeTab();
      if (t && !t.dirty) { t.dirty = true; tabs.renderTabs(); }
      //  The panes are now about a program that is not the one on screen.
      if (state.session && !state.live) setStale(true);
    }
    clearTimeout(timer);
    timer = setTimeout(analyseNow, 1200);       // the LE2 debounce, inherited
  });

  addEditorActions();
}

/* Diagnostics as markers, at the line and column the compiler reported
 * (§I.2.5) — and *only* as markers. There used to be a strip under the editor
 * repeating them; it took vertical space to say "no problems" 95% of the time,
 * and it put the message a long way from the line it was about. Monaco already
 * has three places for this: the squiggle, the hover, and the overview ruler.
 * What was missing was the contributions that make those work, which is what
 * monaco-contrib.js imports. The count in the top bar is the last piece: click
 * it to jump to the first, F8 to walk them.
 *
 * The failure this guards against is the reference client's: a thrown analysis
 * returns no `diagnostics` field, and treating a missing field as an empty one
 * reports "no errors" for a program that did not parse — the one thing an
 * editor must never do. api.analyse throws instead. */
async function analyseNow() {
  const model = state.editor.getModel();
  if (!model) return;
  const source = model.getValue();
  if (!source.trim()) { setProblemCount([]); return; }
  /*  A Logical English document, or the `.lps` companion of one that is open:
   *  either way the thing to analyse is the pair, because that is the program
   *  (§7 of docs/user/reference/le-for-lps.md). */
  const pair = tabs.lePair();
  if (pair) return analyseLe(model, pair);
  showScenarios(null, null);
  try {
    const r = await api.analyseFull(source, tabs.syntaxOf(state.fileName));
    if (state.editor.getModel() !== model) return;      // the user switched tabs
    const diags = r.diagnostics || [];
    monaco.editor.setModelMarkers(model, 'lps', diags.map((d) => {
      const line = d.source?.line || 1, col = (d.source?.col || 0) + 1;
      return {
        severity: d.severity === 'error' ? monaco.MarkerSeverity.Error
          : d.severity === 'warning' ? monaco.MarkerSeverity.Warning
            : monaco.MarkerSeverity.Info,
        message: `${d.message}  [${d.code}]`,
        startLineNumber: line, startColumn: col,
        endLineNumber: line, endColumn: Math.max(col + 1, model.getLineMaxColumn(Math.min(line, model.getLineCount()))),
      };
    }));
    setProblemCount(diags);
    state.profile = r.profile || null;
    syncToTab();
    setVocabulary(state.profile);
    decorateVocabulary();
    markPaneAvailability();
    //  The toolbar's maxTime is the program's own until somebody types over it.
    //  It was filled once, on tab switch, before the first analysis had come
    //  back — so at rest it showed the placeholder and looked like a setting
    //  nobody had made.
    const mt = $('max-time');
    if (mt && !mt.dataset.edited && state.profile?.max_time != null) {
      mt.value = state.profile.max_time;
    }
    window.dispatchEvent(new CustomEvent('lps-profile', { detail: state.profile }));
  } catch (e) {
    //  A refused compile still says where: its issues and diagnostics go to
    //  their lines, as an accepted one's do. Only a failure with nothing to
    //  place (the server unreachable) is one message on line 1.
    const all = [...(e.reply?.issues || []), ...(e.reply?.diagnostics || [])];
    if (all.length) {
      placeLeMarkers(pair, all);
      setProblemCount(all);
      return;
    }
    monaco.editor.setModelMarkers(model, 'lps', [{
      severity: monaco.MarkerSeverity.Error, message: e.message,
      startLineNumber: 1, startColumn: 1, endLineNumber: 1, endColumn: 2,
    }]);
    setProblemCount([{ severity: 'error' }]);
  }
}

/*  Fluents blue, events and actions amber — LPS1's own colours.
 *
 *  `legacy_lps1/swish/web/lps/lps.css` gave `.cm-fluent` a #D7DCF5 chip and
 *  `.cm-event`/`.cm-action` #E19735 text, and that is the colouring anyone who
 *  has used LPS on SWISH is expecting. It cannot come from the tokenizer: which
 *  names are fluents is in the declarations, not in the syntax. So it is a
 *  decoration pass, re-run whenever the analysis comes back — which is also
 *  what makes it *correct* as you type, since adding a name to `fluents` colours
 *  every use of it.
 *
 *  A name is matched as an identifier, not as a substring: `row` must not light
 *  up inside `narrow`, and a name inside a comment or a quoted atom is left
 *  alone. */
let vocabDecorations = [];
function decorateVocabulary() {
  const ed = state.editor, model = ed?.getModel();
  if (!model) return;
  const v = vocabulary();
  const kinds = [['fluent', v.fluents], ['event', v.events], ['action', v.actions]];
  const decs = [];
  const seen = new Set();
  for (const [kind, names] of kinds) {
    for (const name of names) {
      if (!name || seen.has(name)) continue;
      seen.add(name);
      const pat = `(?<![A-Za-z0-9_'\"])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z0-9_])`;
      let matches = [];
      try { matches = model.findMatches(pat, true, true, true, null, false); } catch { continue; }
      for (const m of matches) {
        if (inCommentOrQuote(model, m.range)) continue;
        decs.push({ range: m.range, options: { inlineClassName: 'lps-' + kind } });
      }
    }
  }
  vocabDecorations = ed.deltaDecorations(vocabDecorations, decs);
}

//  Cheap and local: everything after an unquoted % on the line is a comment,
//  and a name inside quotes is part of an atom, not a use of the predicate.
function inCommentOrQuote(model, range) {
  /*  The tokenizer knows about block comments and multi-line strings, which
   *  the line-local check below does not: `on` in "BFS still wins on wall
   *  time", inside a `/* … *\/` header, was coloured as the fluent `on`. */
  try {
    model.tokenization.forceTokenization(range.startLineNumber);
    const tokens = model.tokenization.getLineTokens(range.startLineNumber);
    const idx = tokens.findTokenIndexAtOffset(range.startColumn - 1);
    const type = tokens.getStandardTokenType(idx);
    if (type === 1 || type === 2) return true;          // comment, string
  } catch { /* tokens not ready: fall back to the line */ }
  const line = model.getLineContent(range.startLineNumber);
  const before = line.slice(0, range.startColumn - 1);
  const pct = before.indexOf('%');
  if (pct >= 0 && (before.match(/'/g) || []).length % 2 === 0) return true;
  if ((before.match(/'/g) || []).length % 2 === 1) return true;
  if ((before.match(/"/g) || []).length % 2 === 1) return true;
  return false;
}

/*  Which clauses fired in the run just finished, in the gutter. A rule that
 *  never fires is the commonest bug in a first LPS program, and it is invisible:
 *  the program runs, it just does nothing. The trace names the law behind every
 *  state change (`src(File,Line,…)`), so the lines are known. */
let firedDecorations = [];
async function decorateFired() {
  const ed = state.editor, model = ed?.getModel();
  if (!model || !state.session) return;
  let lines = new Set();
  //  The same walk answers a second question — *which cycles* changed anything —
  //  and that is what the slider's tick marks and the changes pane's "the next
  //  one that changed" are made of. Asked once, not three times.
  const changed = [];
  try {
    //  One request for the whole run (`changed_cycles`): this used to ask
    //  `changes` once per cycle, three thousand requests for the loan
    //  agreement, during which the editor looked finished and was not.
    const r = await api.api({ operation: 'changed_cycles', session: state.session });
    for (const c of r.changed || []) {
      changed.push(c.cycle);
      for (const src of c.sources || []) {
        //  `src(buffer,24,0,internal)` — the line is the second argument.
        const m = /^src\([^,]*,\s*(\d+)/.exec(src || '');
        if (m) lines.add(Number(m[1]));
      }
    }
    const tab = tabs.activeTab();
    if (tab) tab.changedCycles = changed;
    drawCycleMarks();
    /*  A run in which nothing ever changed is not a broken pane, and the panes
     *  cannot tell the difference on their own: every cycle of `lights.lps` and
     *  `thermostat.lps` says "Nothing changed at cycle N" — correctly, because
     *  both wait for events that a batch run never sends. Say it once, here,
     *  where the whole run is in view, and point at the thing that would make
     *  something happen. */
    if (!changed.length && (state.profile?.events || []).length) {
      setStatus(state.lastRun + '  ·  nothing changed: this program waits for events — try Live session');
    }
  } catch { return; }
  firedDecorations = ed.deltaDecorations(firedDecorations, [...lines].map((l) => ({
    range: new monaco.Range(l, 1, l, 1),
    options: { isWholeLine: true, linesDecorationsClassName: 'lps-fired', glyphMarginHoverMessage: { value: 'this clause fired in the last run' } },
  })));
}

/*  A Logical English buffer is analysed by translating it.
 *
 *  There is no separate LE analyser and there should not be: the LE issues and
 *  the LPS diagnostics are the two halves of "is this a program", and the only
 *  way to get the second is to compile what the first produced. `le_compile`
 *  does both and returns them **concatenated, never merged** (§2 of the
 *  interface): they are different claims about different texts, and an editor
 *  that blended them could not say which half to trust when they disagree.
 *
 *  Markers land on the `.le` line, because every generated term carries the
 *  provenance of the sentence it came from — which is what M8a was for. */
async function analyseLe(model, pair) {
  const source = pair.le.model.getValue();
  /*  A Logical English document for another target (the legal view this IDE
   *  opens is one: `the target language is: prolog.`) is not an LPS program,
   *  and compiling it as one marked its universals as errors and put "unknown
   *  error" in the status line of a document the IDE had just written itself.
   *  Its target is asked of LE2, in whatever language the document is
   *  written; `unknown` (it does not load) still goes to the compiler, whose
   *  diagnostics say why. A document that declares no target is Prolog to LE2,
   *  so what it says about such a document is LE2's own analysis: its issues
   *  are the markers (a buffer of LPS syntax in a `.le` tab still squiggles),
   *  and only a document with no error in it is announced as not LPS. */
  //  The name, so that the files the document includes are read from its
  //  folder (and its included scenarios are in the picker).
  const analysis = await api.api({ operation: 'le_analyse', source, name: pair.le.name })
    .catch(() => null);
  if (state.editor.getModel() !== model) return;
  const target = analysis?.target;
  showScenarios(pair, target === 'lps' || target === 'unknown' ? analysis : null);
  if (target && target !== 'lps' && target !== 'unknown') {
    const issues = (analysis.issues || []).map((i) => ({
      severity: i.severity, message: i.message, code: i.type,
      source: { line: i.line, col: i.col },
    }));
    placeLeMarkers(pair, issues);
    setProblemCount(issues);
    state.profile = null;
    markPaneAvailability();
    if (!issues.some((i) => i.severity === 'error')) {
      setStatus(`a Logical English program for ${target}, not for LPS: its queries are answered in the Logical English editor`);
    }
    leTemplates = analysis.templates || [];
    return;
  }
  try {
    const r = await api.api(leRequest('le_compile', pair));
    if (state.editor.getModel() !== model) return;         // the user switched tabs
    const all = [...(r.issues || []), ...(r.diagnostics || [])];
    placeLeMarkers(pair, all);
    setProblemCount(all);
    state.profile = r.profile || null;
    state.le = { lps: r.lps || '', provenance: r.provenance || [] };
    //  On the document, always: it is the half the generated program belongs
    //  to, and the Internal pane reads it from there whichever half is lit.
    pair.le.le = state.le;
    const t = tabs.activeTab();
    if (t) { t.le = state.le; t.profile = state.profile; }
    setVocabulary(state.profile);
    markPaneAvailability();
    window.dispatchEvent(new CustomEvent('lps-profile', { detail: state.profile }));
    if (state.pane === 'internal') refreshPane();
    loadLeTemplates(source);
  } catch (e) {
    //  A refused compile still says where: its issues and diagnostics go to
    //  their lines, as an accepted one's do. Only a failure with nothing to
    //  place (the server unreachable) is one message on line 1.
    const all = [...(e.reply?.issues || []), ...(e.reply?.diagnostics || [])];
    if (all.length) {
      placeLeMarkers(pair, all);
      setProblemCount(all);
      return;
    }
    monaco.editor.setModelMarkers(model, 'lps', [{
      severity: monaco.MarkerSeverity.Error, message: e.message,
      startLineNumber: 1, startColumn: 1, endLineNumber: 1, endColumn: 2,
    }]);
    setProblemCount([{ severity: 'error' }]);
  }
}

/*  The scenario picker beside Run.
 *
 *  A document may hold several scenarios, each a list of events to run the
 *  same rules on, and a run observes one of them (le-for-lps.md §3.9). The
 *  picker is there only when there is a choice to make: it lists the
 *  scenarios in the order the document writes them, starts on the first —
 *  the one a run takes when nothing is chosen — and keeps the choice on the
 *  document's tab, so that every compile of it (the check while typing as
 *  well as Run) asks for the same one. A choice whose scenario has since been
 *  deleted or renamed goes back to the first. The scenarios of a file named
 *  in `includes these scenarios:` are in the list too, after the document's
 *  own: they have no line of this document (LE2 gives them line 0). */
function showScenarios(pair, analysis) {
  const pick = $('scenario-pick');
  if (!pick) return;
  const names = (analysis?.blocks || [])
    .filter((b) => b.kind === 'scenario' && b.name && b.name !== 'none')
    .sort((a, b) => (a.line > 0 ? a.line : Infinity) - (b.line > 0 ? b.line : Infinity))
    .map((b) => b.name);
  const unique = [...new Set(names)];
  if (!pair || unique.length < 2) {
    if (pair) pair.le.scenario = null;
    pick.hidden = true;
    pick.replaceChildren();
    return;
  }
  if (!unique.includes(pair.le.scenario)) pair.le.scenario = unique[0];
  pick.replaceChildren(...unique.map((n) => el('option', {
    value: n, text: `scenario ${n}`,
  })));
  pick.value = pair.le.scenario;
  pick.hidden = false;
  pick.onchange = () => {
    pair.le.scenario = pick.value;
    setStatus(`the next run observes scenario ${pick.value} — press Run`);
    analyseNow();
  };
}

/*  The request that carries both halves of a Logical English program.
 *
 *  The companion goes as *text* rather than as a name: the browser has no file
 *  system for the server to look beside the document in, and the text in the
 *  tab is the version the user is editing rather than the one last saved. */
function leRequest(operation, pair) {
  const body = {
    operation, source: pair.le.model.getValue(), name: pair.le.name,
  };
  //  Every compile is also the moment the document's words may have changed.
  setTemplates(body.source);
  if (pair.le.scenario) body.scenario = pair.le.scenario;
  if (pair.lps) {
    body.companion = pair.lps.model.getValue();
    body.companion_name = pair.lps.name;
  }
  return body;
}

/*  A diagnostic belongs to the file it names.
 *
 *  Both halves compile as one program, so both halves' problems come back in
 *  one list — and putting a companion's error on that line number of the
 *  English is how an editor comes to squiggle a sentence that is perfectly
 *  correct. Every term of the companion carries its own file (lps_le.pl), so
 *  the split is by name. */
function placeLeMarkers(pair, all) {
  const cname = pair.lps?.name;
  const mine = cname ? all.filter((d) => d.source?.file !== cname) : all;
  monaco.editor.setModelMarkers(pair.le.model, 'lps',
    mine.map((d) => markerFor(d, pair.le.model)));
  if (pair.lps) {
    monaco.editor.setModelMarkers(pair.lps.model, 'lps',
      all.filter((d) => d.source?.file === cname).map((d) => markerFor(d, pair.lps.model)));
  }
}

function markerFor(d, model) {
  const line = Math.max(1, d.source?.line || 1), col = (d.source?.col || 0) + 1;
  return {
    severity: d.severity === 'error' ? monaco.MarkerSeverity.Error
      : d.severity === 'warning' ? monaco.MarkerSeverity.Warning
        : monaco.MarkerSeverity.Info,
    message: `${d.message}  [${d.code}]`,
    startLineNumber: line, startColumn: col,
    endLineNumber: line,
    endColumn: Math.max(col + 1, model.getLineMaxColumn(Math.min(line, model.getLineCount()))),
  };
}

/*  The templates a Logical English document declares, for completion. Asked
 *  for separately from the compile because it is the *language* view of the
 *  buffer rather than the program view, and because it survives a document
 *  that does not compile. */
let leTemplates = [];
async function loadLeTemplates(source) {
  try {
    const a = await api.api({ operation: 'le_analyse', source });
    leTemplates = a.templates || [];
  } catch { leTemplates = []; }
}

/*  The mode itself, built once from the server's lexicon — see le-language.js
 *  for why it is not a table in this repository. */
let leReady = null;
function ensureLeMode() {
  if (leReady) return leReady;
  leReady = api.api({ operation: 'le_lexicon', language: 'en' })
    .then((lex) => {
      registerLe(monaco, lex);
      monaco.languages.registerCompletionItemProvider(LE_LANGUAGE_ID, {
        provideCompletionItems: () => ({ suggestions: templateCompletions(monaco, leTemplates) }),
      });
      return true;
    })
    .catch(() => false);
  return leReady;
}

/*  Whether Logical English can be compiled at all, asked once and remembered.
 *  With no LE2 configured a `.le` file still *opens* — reading it is useful —
 *  but it says so, in the status line, rather than failing at the first run
 *  with a message about an environment variable. */
let leStatus = null;
function checkLeAvailable() {
  if (leStatus) return leStatus;
  leStatus = api.api({ operation: 'le_status' })
    .then((r) => {
      state.leAvailable = !!r.available;
      if (!r.available) setStatus(r.message || 'Logical English needs LE2');
      return r;
    })
    .catch(() => ({ available: false }));
  return leStatus;
}

function setProblemCount(diags) {
  const errs = diags.filter((d) => d.severity === 'error').length;
  const warns = diags.length - errs;
  const s = $('status');
  s.classList.toggle('has-errors', errs > 0);
  s.classList.toggle('has-warnings', !errs && warns > 0);
  if (!diags.length) { s.textContent = state.session ? s.textContent : 'no problems'; return; }
  s.textContent = [errs && `${errs} error${errs > 1 ? 's' : ''}`,
    warns && `${warns} warning${warns > 1 ? 's' : ''}`].filter(Boolean).join(', ');
}

function addEditorActions() {
  const ed = state.editor;
  const K = monaco.KeyMod, C = monaco.KeyCode;

  ed.addAction({
    id: 'lps.run', label: 'Run', keybindings: [K.CtrlCmd | C.Enter],
    contextMenuGroupId: 'lps', contextMenuOrder: 0, run: () => runProgram(),
  });
  ed.addAction({
    id: 'lps.runOne', label: 'Run one more cycle',
    keybindings: [K.CtrlCmd | C.Period],
    contextMenuGroupId: 'lps', contextMenuOrder: 0.5, run: () => runMore(1),
  });
  ed.addAction({
    id: 'lps.seeProlog', label: 'See PROLOG',
    contextMenuGroupId: 'lps', contextMenuOrder: 0.9,
    run: (e) => seePrologAt(e),
  });
  ed.addAction({
    id: 'lps.internal', label: 'See internal syntax',
    contextMenuGroupId: 'lps', contextMenuOrder: 1,
    run: async () => { selectPane('internal'); await refreshPane(); },
  });
  ed.addAction({
    id: 'lps.explainThis', label: 'Why did this happen?',
    contextMenuGroupId: 'lps', contextMenuOrder: 2,
    run: (e) => {
      const w = termAtCursor(e);
      if (w) openWhy({ term: w, kind: 'event', cycle: state.cycle || 1 });
    },
  });
  ed.addAction({
    id: 'lps.observeThis', label: 'Observe this (live session)',
    contextMenuGroupId: 'lps', contextMenuOrder: 3,
    run: (e) => {
      const w = termAtCursor(e);
      if (w) window.dispatchEvent(new CustomEvent('lps-observe', { detail: w }));
    },
  });

  ed.addAction({
    id: 'lps.documentationForThis', label: 'Documentation for this',
    contextMenuGroupId: 'navigation', contextMenuOrder: 0.5,
    run: (e) => { const q = docQueryAt(e); if (q) openDocQuery(q); },
  });
  ed.addAction({
    id: 'lps.showDefinition', label: 'Show definition',
    contextMenuGroupId: 'navigation', contextMenuOrder: 1,
    keybindings: [K.CtrlCmd | C.F12],
    run: (e) => jumpToDefinition(e),
  });
  ed.addAction({
    id: 'lps.goBack', label: 'Go back (to where you jumped from)',
    contextMenuGroupId: 'navigation', contextMenuOrder: 2,
    run: () => {
      if (!state.jumpBack) return;
      //  A jump may have landed in another tab (an included resource).
      if (state.jumpBack.tab && tabs.activeTab()?.id !== state.jumpBack.tab) tabs.setActive(state.jumpBack.tab);
      ed.setPosition(state.jumpBack);
      ed.revealLineInCenter(state.jumpBack.lineNumber);
      state.jumpBack = null;
    },
  });
  ed.addAction({
    id: 'lps.showOccurrences', label: 'Show occurrences',
    contextMenuGroupId: 'navigation', contextMenuOrder: 3,
    run: (e) => showOccurrences(e),
  });
  ed.addAction({
    id: 'lps.foldPredicate', label: 'Fold all clauses for this predicate',
    contextMenuGroupId: 'navigation', contextMenuOrder: 4,
    run: (e) => foldPredicate(e, true),
  });
  ed.addAction({
    id: 'lps.unfoldPredicate', label: 'Unfold all clauses for this predicate',
    contextMenuGroupId: 'navigation', contextMenuOrder: 5,
    run: (e) => foldPredicate(e, false),
  });
  ed.addAction({
    id: 'lps.copyUrl', label: 'Copy URL', contextMenuGroupId: 'navigation', contextMenuOrder: 9,
    run: () => copyShareLink(),
  });
}

function termAtCursor(ed) {
  const model = ed.getModel(), pos = ed.getPosition();
  const line = model.getLineContent(pos.lineNumber);
  //  A term is a name plus a balanced argument list; scan out from the word.
  const w = model.getWordAtPosition(pos);
  if (!w) return null;
  let i = w.endColumn - 1;
  if (line[i] !== '(') return w.word;
  let depth = 0;
  for (; i < line.length; i++) {
    if (line[i] === '(') depth++;
    else if (line[i] === ')') { depth--; if (!depth) return line.slice(w.startColumn - 1, i + 1); }
  }
  return w.word;
}

/* Definitions and occurrences are a text search over the buffer, deliberately.
 * The alternative is asking the server for the clause index, which would be a
 * better answer and a worse trade: it would stop working the moment the buffer
 * does not compile, which is exactly when you are looking for a definition. */
function clauseHeads(model, name) {
  const out = [];
  const lines = model.getLinesContent();
  const head = new RegExp(`^\\s*(${name})\\s*(\\(|\\s+(if|initiates|terminates|updates|at|from)\\b|\\.)`);
  lines.forEach((l, i) => { if (head.test(l)) out.push(i + 1); });
  return out;
}

function jumpToDefinition(ed) {
  const res = resourceAtCursor(ed);
  if (res) return openResource(res);
  const w = ed.getModel().getWordAtPosition(ed.getPosition());
  if (!w) return;
  const hits = clauseHeads(ed.getModel(), w.word);
  if (!hits.length) { setStatus(`no definition of ${w.word} in this file`); return; }
  state.jumpBack = { tab: tabs.activeTab()?.id, ...ed.getPosition() };
  ed.setPosition({ lineNumber: hits[0], column: 1 });
  ed.revealLineInCenter(hits[0]);
}

/*  "Show definition" on a Logical English `includes these resources:` line
 *  (or `includes these scenarios:`, whose files are read the same way)
 *  is a request to see the resource, which is a document, not a clause. The
 *  item under the cursor is what the line names — `world`, `../lib/rules.pl`,
 *  a URL — and the server resolves it the way the compiler does, against the
 *  same base (an untitled story on the IF library finds examples/if/). A
 *  local file opens in a tab, with its companion; a URL opens in a window. */
function resourceAtCursor(ed) {
  const model = ed.getModel(), pos = ed.getPosition();
  const line = model.getLineContent(pos.lineNumber);
  const header = /includes these (?:resources|scenarios)\s*:/;
  const m = header.exec(line);
  /*  The names are as often on the lines below the header as beside it:
   *
   *      the knowledge base transfer includes these scenarios:
   *          transfer_cases.
   *
   *  and "Show definition" on `transfer_cases` did nothing, because only the
   *  header's own line was read. A line is part of the list when the header
   *  is above it and no line between the two ends the list with a full stop. */
  let from = 0;
  if (m) from = m.index + m[0].length;
  else {
    let above = false;
    for (let n = pos.lineNumber - 1; n >= 1 && pos.lineNumber - n <= 40; n--) {
      const l = model.getLineContent(n);
      if (header.test(l)) { above = !/\.\s*$/.test(l.slice(header.exec(l).index)); break; }
      if (/\.\s*$/.test(l) || !l.trim()) break;
    }
    if (!above) return null;
  }
  let tail = line.slice(from).replace(/\s*\.\s*$/, '');
  let col = from;
  for (const raw of tail.split(',')) {
    const start = col, end = col + raw.length;
    col = end + 1;
    const item = raw.trim();
    if (!item) continue;
    if (pos.column - 1 >= start && pos.column - 1 <= end) return item;
  }
  return null;
}

async function openResource(item) {
  const t = tabs.activeTab();
  setStatus(`resolving ${item}…`);
  let r;
  try { r = await api.resource(t?.name || '', state.editor.getValue(), item); }
  catch (e) { setStatus(e.message); return; }
  if (r.kind === 'url') { window.open(r.url, '_blank', 'noopener'); setStatus(`opened ${r.url}`); return; }
  state.jumpBack = { tab: t?.id, ...state.editor.getPosition() };
  const have = tabs.tabNamed(r.name);
  if (have) { tabs.setActive(have.id); setStatus(`${r.name} was already open`); return; }
  tabs.openTab(r.source, r.name);
  openCompanion(r);
  setStatus(`opened ${r.path || r.name}`);
}

/*  Misc > Convert to Logical English. The document opens in a new tab rather
    than replacing anything: the LPS program stays as it is, and the two are
    the same program, which is what the converted document says on its first
    line. Whatever could not be carried over is shown before the tab, never
    after it and never only in the console — a converted program with a hole
    in it that nobody mentioned is the one outcome worth refusing. */
async function convertToLe() {
  const t = tabs.activeTab();
  if (!t) return;
  setStatus('writing it as Logical English…');
  let r;
  try { r = await api.toLe(state.editor.getValue(), t.name); }
  catch (e) { setStatus(e.message); sayConversion('Convert to Logical English', [e.message]); return; }
  const problems = (r.diagnostics || []).filter((d) => d.severity === 'error');
  const notes = (r.diagnostics || []).filter((d) => d.severity !== 'error');
  if (!r.le) {
    const why = r.message ? [r.message]
      : (problems.length ? problems.map((d) => d.message) : ['nothing was converted']);
    setStatus('nothing was converted');
    sayConversion(`${t.name} was not converted`, why);
    return;
  }
  if (problems.length) {
    sayConversion(`${r.name} says the same as ${t.name}, except for this`,
                  problems.map((d) => d.message));
  }
  const have = tabs.tabNamed(r.name);
  if (have) tabs.closeTab(have.id);
  tabs.openTab(r.le, r.name, { dirty: true });
  const n = notes.length ? `, ${notes.length} note(s)` : '';
  setStatus(problems.length
    ? `${r.name}: converted, with ${problems.length} thing(s) it could not carry over`
    : `${r.name}: converted${n} — save it to keep it`);
}

/*  What the conversion could not carry over, as a list a person can read. */
function sayConversion(title, messages) {
  openDialog(title,
    el('ul', { class: 'notes' }, ...messages.map((m) => el('li', { text: m }))));
}

/*  Occurrences of the *name*, not of the string.
 *
 *  A substring search for `row` in the goat finds `row(south,north)` and also
 *  `narrow`, `borrow` and the word inside a comment about arrows. Monaco's
 *  findMatches takes a regular expression, so ask for the identifier: the name
 *  bounded by something that cannot be part of one. */
/*  In a Logical English document the name is a sentence, and its words are
 *  in every line: `the`, `cell`. The server reads the document as the
 *  translator does and gives the places that use the predicate of the
 *  sentence under the cursor (`le_occurrences`). When the server has no
 *  answer (the document does not parse, the cursor is on a comment), the
 *  search for the word is what is left. */
const OCCURRENCE_KINDS = {
  template: 'declaration', fact: 'fact', head: 'conclusion of a rule', condition: 'condition',
  conclusion: 'conclusion', initially: 'initial state', scenario: 'scenario',
};
async function showLeOccurrences(ed) {
  const model = ed.getModel();
  let r;
  try {
    r = await api.api({ operation: 'le_occurrences', source: model.getValue(),
      name: state.fileName, offset: model.getOffsetAt(ed.getPosition()) });
  } catch { return false; }
  if (!r?.found || ed.getModel() !== model) return false;
  const rows = r.occurrences.map((o) => {
    const p = model.getPositionAt(o.start);
    return el('div', {
      class: 'row', onclick: () => {
        ed.setPosition(p);
        ed.revealLineInCenter(p.lineNumber);
        closeDialog();
      },
    }, `${p.lineNumber}: ${model.getLineContent(p.lineNumber).trim()}`,
    el('span', { class: 'muted', text: `   ${OCCURRENCE_KINDS[o.kind] || o.kind}` }));
  });
  openDialog(`Occurrences of “${r.le}” (${rows.length})`, el('div', { class: 'list' }, ...rows));
  return true;
}

async function showOccurrences(ed) {
  if (tabs.syntaxOf(state.fileName) === 'le' && await showLeOccurrences(ed)) return;
  const w = ed.getModel().getWordAtPosition(ed.getPosition());
  if (!w) return;
  const pat = `(?<![A-Za-z0-9_])${w.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z0-9_])`;
  const matches = ed.getModel().findMatches(pat, true, true, true, null, false);
  openDialog(`Occurrences of ${w.word} (${matches.length})`,
    el('div', { class: 'list' }, ...matches.map((m) => el('div', {
      class: 'row', onclick: () => {
        ed.setPosition({ lineNumber: m.range.startLineNumber, column: m.range.startColumn });
        ed.revealLineInCenter(m.range.startLineNumber);
        closeDialog();
      },
    }, `${m.range.startLineNumber}: ${ed.getModel().getLineContent(m.range.startLineNumber).trim()}`))));
}

/*  Folding by predicate, LE2's idea. Monaco's folding ranges are indentation
 *  based and a Prolog clause is not indented, so ask for the ranges that start
 *  on this predicate's clause heads. */
function foldPredicate(ed, fold) {
  const w = ed.getModel().getWordAtPosition(ed.getPosition());
  if (!w) return;
  const lines = clauseHeads(ed.getModel(), w.word);
  if (!lines.length) { setStatus(`no clauses for ${w.word}`); return; }
  ed.trigger('lps', fold ? 'editor.fold' : 'editor.unfold', { selectionLines: lines });
  setStatus(`${fold ? 'folded' : 'unfolded'} ${lines.length} clause(s) of ${w.word}`);
}

/* ---- running ------------------------------------------------------------- */

/*  A `maxTime` typed in the toolbar wins over the one in the file, for this run
 *  only — the buffer is not edited. Lengthening a run to see what happens next
 *  is the commonest thing a reader wants and it should not mean an edit and an
 *  undo. */
function toolbarMaxTime() {
  const v = $('max-time').value;
  const n = Number(v);
  return v !== '' && Number.isInteger(n) && n > 0 ? n : null;
}

function sourceForRun() {
  const source = state.editor.getValue();
  const n = toolbarMaxTime();
  if (n === null) return source;
  /*  In place, keeping every line where it is. This used to prepend a
   *  `maxTime` line and strip the program's own with a pattern that also
   *  swallowed the blank line after it — so the program the engine saw was
   *  one line shorter, and a syntax error on line 18 was reported as line
   *  17 while the editor's marker, placed from the unaltered text, sat on
   *  18. A program with no maxTime of its own gets one at the end. */
  const own = /^([ \t]*)maxTime\s*\(\s*\d+\s*\)\s*\./m;
  if (own.test(source)) {
    let first = true;
    return source.replace(/^([ \t]*)maxTime\s*\(\s*\d+\s*\)\s*\./gm, (m, indent) => {
      if (first) { first = false; return `${indent}maxTime(${n}).`; }
      return `${indent}% ${m.trim()}  (replaced by the toolbar's maxTime)`;
    });
  }
  return `${source}\n\nmaxTime(${n}).\n`;
}

/*  The program in the active tab, compiled as what it is.
 *
 *  Either half of a Logical English program is the whole of it: the companion
 *  on its own is a set of display clauses, and running *that* draws nothing at
 *  all. Anything else compiles in the syntax its name says. Run and Live share
 *  this; Live used to compile the buffer as legacy LPS whatever the tab held,
 *  and a Logical English story answered "syntax error: operator_expected
 *  (line 1)" — the first line of English read as Prolog. */
async function compileCurrent(source) {
  const pair = tabs.lePair();
  //  A run (a source given) takes the toolbar's maxTime; the English is not
  //  rewritten, so the number goes with the request (lps_http.pl, le_compile).
  if (pair) return compileLe(pair, source === undefined ? null : toolbarMaxTime());
  return api.compile(source ?? state.editor.getValue(), tabs.syntaxOf(state.fileName), state.fileName);
}

/*  "See PROLOG": the internal clauses that the sentence under the cursor
 *  became, as Logical English's own editor shows them. The program is
 *  compiled as it stands, and the server finds the clauses by the line each
 *  one was read from (`internal_at`). That line can be the blank line or the
 *  comment just before the sentence — the reader notes where it started
 *  reading, not where the sentence starts — so the sentence is taken to start
 *  at the next line with something on it, and to end at the first line that
 *  ends with a full stop. A cursor outside it, or on a declaration (which
 *  makes no clause of its own), gets a dialog that says so and offers the
 *  whole program instead. */
async function seePrologAt(ed) {
  const model = ed.getModel(), line = ed.getPosition().lineNumber;
  const tab = tabs.activeTab();
  setStatus('compiling…');
  let r;
  try {
    const c = await compileCurrent();
    r = await api.api({ operation: 'internal_at', program: c.program, line, file: tab?.name || '' });
  } catch (e) { setStatus(e.message); return; }
  setStatus('ready');
  const whole = el('button', {
    text: 'See the whole program',
    onclick: async () => { closeDialog(); selectPane('internal'); await refreshPane(); },
  });
  const close = el('button', { text: 'Close', onclick: closeDialog });
  const span = r.clauses?.length ? sentenceLines(model, r.line) : null;
  if (!span || line < span.start || line > span.end) {
    openDialog('See PROLOG', el('p', {
      text: `Line ${line} is not inside a sentence that becomes clauses of its own. `
        + 'It may be blank or a comment. In Logical English it may be a declaration, '
        + 'such as the list of fluents, events and actions: declarations appear at the top of the whole program.',
    }), [whole, close]);
    return;
  }
  const text = r.clauses.join('\n');
  const copy = el('button', { text: 'Copy' });
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; } catch { copy.textContent = 'Could not copy'; }
  });
  const where = span.start === span.end ? `line ${span.start}` : `lines ${span.start}–${span.end}`;
  openDialog(`PROLOG equivalent of ${where}`, el('pre', { class: 'internal', text }), [copy, whole, close]);
}

/*  The lines of the sentence read from `from`: past blank lines and comments
 *  (`%` lines and `/* … *\/` blocks), to the first line whose text, without
 *  its comment, ends with a full stop. */
function sentenceLines(model, from) {
  const n = model.getLineCount();
  let i = Math.max(1, from), inBlock = false;
  //  `from` can be inside the comment block that opens a file: whether it is
  //  depends on the lines before it.
  for (let k = 1; k < i; k++) {
    const t = model.getLineContent(k);
    for (let c = 0; c < t.length; c++) {
      if (inBlock) { if (t.startsWith('*/', c)) { inBlock = false; c++; } }
      else if (t[c] === '%') break;
      else if (t.startsWith('/*', c)) { inBlock = true; c++; }
    }
  }
  for (; i <= n; i++) {
    const t = model.getLineContent(i).trim();
    if (inBlock) { if (t.includes('*/')) inBlock = false; continue; }
    if (t.startsWith('/*')) { inBlock = !t.includes('*/'); continue; }
    if (t && !t.startsWith('%')) break;
  }
  if (i > n) return null;
  for (let j = i; j <= n; j++) {
    if (/\.$/.test(model.getLineContent(j).replace(/%.*$/, '').trimEnd())) return { start: i, end: j };
  }
  return { start: i, end: n };
}

/*  The text of the clause that starts at a line, for the explanation dialog:
 *  from that line to the first line that ends the clause with a full stop
 *  (a comment line's stop does not count), at most twelve lines. The file is
 *  the tab the clause came from — `buffer` is the active one. */
function clauseText(file, line) {
  const base = file ? String(file).split('/').pop() : '';
  const t = (file && file !== 'buffer' && (tabs.tabNamed(file) || tabs.tabNamed(base))) || tabs.activeTab();
  const model = t?.model;
  if (!model || !(line > 0) || line > model.getLineCount()) return '';
  const out = [];
  for (let i = line; i <= Math.min(model.getLineCount(), line + 11); i++) {
    const text = model.getLineContent(i);
    out.push(text);
    const code = text.replace(/%.*$/, '').trimEnd();
    if (/\.$/.test(code)) break;
  }
  const dedent = Math.min(...out.filter((l) => l.trim()).map((l) => /^\s*/.exec(l)[0].length));
  return out.map((l) => l.slice(Number.isFinite(dedent) ? dedent : 0)).join('\n').trim();
}

/*  A legal view is a Logical English program with no time in it (`the target
 *  language is: prolog.`): this engine cannot run it, and pressing Run on it
 *  used to answer "LPS has no reading for a universal", which is true and
 *  unhelpful. Say where its questions are answered, and offer to go there. */
function explainLegalViewRun(t) {
  const text = t.model.getValue();
  const copy = el('button', { text: 'Copy the view' });
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; } catch { copy.textContent = 'Could not copy'; }
  });
  const open = el('button', { class: 'primary', text: 'Open it in the Logical English editor' });
  open.addEventListener('click', async () => {
    //  The document travels inside the address, the way LE2's own share
    //  links carry one (#lzp= deflate, base64url).
    try {
      const bytes = new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
      let bin = ''; bytes.forEach((b) => { bin += String.fromCharCode(b); });
      const lzp = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      window.open(`https://le2.logicalcontracts.com/editor/index.html#lzp=${lzp}`, '_blank', 'noopener');
    } catch (e) { setStatus(`could not open the editor: ${e.message}`); }
  });
  openDialog('This is a legal view',
    el('div', { class: 'why' },
      el('p', { text: `${t.name} is the legal view of an LPS program: who may do what, and with which effect, as a Logical English program with no time in it. Its questions — may this call be made? what does it change? — are answered by the Logical English editor, not by this engine, which runs programs that act over time.` }),
      el('p', { class: 'muted', text: 'Open it there (the document goes along inside the address; nothing is uploaded) and ask its questions, or copy the text.' }),
      el('div', { class: 'why-notrow' }, open, copy)));
}

/*  One run at a time, and the toolbar says so.
 *
 *  A long run (the loan agreement: 3200 cycles) takes seconds to run and more
 *  seconds to draw. The Run button stayed live all that time, and each further
 *  press started another run and another set of drawings on a server with one
 *  processor: every one of them finished later, until a run went past the
 *  server's time limit and was reported as the program's fault. So Run, and
 *  the two controls that say what the next run is (maxTime, the scenario),
 *  are off from the press until the first pane is drawn; a press that arrives
 *  some other way (the keyboard, a menu) meanwhile is dropped. Live and Play
 *  only open a panel, and stay on. */
const RUN_CONTROLS = ['run', 'max-time', 'scenario-pick'];
let running = false;
async function runProgram(cycles) {
  if (running) return;
  running = true;
  const off = RUN_CONTROLS.map((id) => $(id)).filter((b) => b && !b.disabled);
  for (const b of off) b.disabled = true;
  $('run').classList.add('busy');
  try {
    await runProgramNow(cycles);
  } finally {
    running = false;
    $('run').classList.remove('busy');
    for (const b of off) b.disabled = false;
  }
}

async function runProgramNow(cycles) {
  { const lv = tabs.activeTab(); if (lv?.legalView) { explainLegalViewRun(lv); return; } }
  setStatus('compiling…');
  try {
    const c = await compileCurrent(sourceForRun());
    state.program = c.program;
    const s = await api.sessionNew(c.program);
    //  The previous run's landmarks are not this run's. Cleared here rather
    //  than left to be overwritten, so nothing between here and decorateFired
    //  can read them as current.
    { const t0 = tabs.activeTab(); if (t0) delete t0.changedCycles; }
    state.focus = null;
    setStatus('running…');
    const r = await api.run(s.session, cycles);
    /*  The session becomes the IDE's session only now that it has run.
     *
     *  It used to be set before the run, and the loan agreement takes three
     *  seconds to run. A pane that redrew in those seconds (a click on the
     *  Comics tab is enough) asked for the timeline and the story of a session
     *  with no cycles, and both are kept for the session: the comic then showed
     *  "cycles 1 to 0" and no event, under a status line that said success.
     *  Until the run is over, the panes go on showing the previous run. */
    state.session = s.session;
    setStatus(`drawing the run of ${r.cycle} cycles…`);
    timelineCache.delete(s.session);
    for (const k of [...comicBoards.keys()]) if (k.startsWith(`${s.session}|`)) comicBoards.delete(k);
    for (const k of [...comicWords.keys()]) if (k.startsWith(`${s.session}|`)) comicWords.delete(k);
    /*  Land on the last cycle *that has a state*.
     *
     *  Two traps here. Cycle 0 is the initial state and cycle 1 is usually
     *  still empty, so opening at the start meant "Nothing changed at cycle 1"
     *  and a drag to find the interesting part. But the engine's final clock
     *  reading is one past the last recorded cycle — `lights.lps` reports 21
     *  cycles and has no fluents at 21 — so landing on *that* shows an empty
     *  scene. The timeline knows which cycles were actually recorded. */
    let last = r.cycle;
    //  Both at once: each takes the server seconds on a long run, and the
    //  focus (what mattered in this run: the seek-by-change buttons, the
    //  scene strip, the marks under the slider) does not wait for the other.
    const [tl, fc] = await Promise.all([
      timelineOf(state.session).catch(() => null),
      api.focus(state.session).catch(() => null),
    ]);
    if (tl?.cycles) last = tl.cycles;
    state.focus = fc;
    state.maxCycle = last;
    state.cycle = last;
    state.lastRun = describeRun(r);
    state.runFailed = null;
    setStatus(state.lastRun);
    { const t0 = tabs.activeTab(); if (t0) { t0.lastRun = state.lastRun; t0.runs = (t0.runs || 0) + 1; } }
    rememberRun(r);
    setCycleBounds();
    syncToTab();
    tabs.renderTabs();
    markPaneAvailability();
    setStale(false);
    await refreshPane();
    decorateFired();
    window.dispatchEvent(new CustomEvent('lps-ran', { detail: state }));
    if (r.status !== 'success') jumpToTrouble();
  } catch (e) {
    if (!reportApiError(e, 'the run', () => runProgram(cycles))) {
      /*  A run that was refused has to *say so*, and used to not.
       *
       *  `analyseNow` ends by writing the problem count over the status line,
       *  so pressing Run on a program with a syntax error left "1 error, 1
       *  warning" — the same words as before the click, with the previous
       *  program's results still in every pane. From the outside, Run did
       *  nothing at all. The analysis still runs (the squiggles are the useful
       *  part); it just no longer gets the last word. */
      const why = e.message || 'it did not compile';
      //  …and on the tabs, which otherwise go on saying "run the program
      //  first" after a run that was refused — the reviewer pressed *Apply to
      //  editor*, the re-run failed, and the 2D tab said nothing about it.
      state.runFailed = why;
      await analyseNow();
      markPaneAvailability();
      setStatus(`not run — ${why}`, 'has-errors');
      jumpToFirstProblem();
    }
  }
}

/*  The panes are showing a run of a program that is no longer in the editor.
 *  Everything on the right is a reading of a trace, and a trace belongs to the
 *  text it came from; without this the viewport quietly presents an older
 *  program's answers as this one's. */
function setStale(on) {
  document.getElementById('right')?.classList.toggle('stale', !!on);
  const tag = $('pane-stale');
  if (tag) tag.style.display = on ? '' : 'none';
}

function jumpToFirstProblem() {
  try { state.editor.trigger('run', 'editor.action.marker.next'); } catch { /* no markers */ }
}

/*  Compiling a Logical English document: the same operation the analysis uses,
 *  so a run cannot disagree with the squiggles. It throws with the first error
 *  message rather than returning a program id nobody can use. */
async function compileLe(pair, maxTime = null) {
  const req = leRequest('le_compile', pair);
  if (maxTime) req.max_time = maxTime;
  const r = await api.api(req);
  state.le = { lps: r.lps || '', provenance: r.provenance || [] };
  pair.le.le = state.le;
  const t = tabs.activeTab(); if (t) t.le = state.le;
  if (r.program) return r;
  const all = [...(r.issues || []), ...(r.diagnostics || [])];
  const first = all.find((d) => d.severity === 'error') || all[0];
  //  A problem of the other half of the pair names its tab: "syntax error
  //  (line 1)" under a correct document sent the reader to the wrong text.
  const file = first?.source?.file;
  const other = file && file !== tabs.activeTab()?.name
    && [pair.le, pair.lps].find((x) => x && x.name === file);
  const where = other ? `in the tab ${other.name}, which runs together with this one: ` : '';
  throw new Error(first ? `${where}${first.message}` : 'Logical English did not compile');
}

//  "success after 21 cycles" says how far it got, not why it stopped there;
//  a run that hit maxTime and one that ran out of things to do both say
//  "success" and only one of them is finished.
function describeRun(r) {
  const secs = r.ms == null ? '' : `  ·  ${r.ms < 1000 ? r.ms + ' ms' : (r.ms / 1000).toFixed(1) + ' s'}`;
  //  A planning program also says what the planner did, briefly ("plan: 6
  //  steps, breadth-first search, 84 states"); the whole sentence, with the
  //  states generated and the time, is the status line's tooltip.
  const plan = r.planner_short ? `  ·  ${r.planner_short}` : '';
  state.planTip = r.planner || '';
  return `${r.status} after ${r.cycle} cycles${r.reason ? '  ·  ' + r.reason : ''}${secs}${plan}`;
}

/*  A run that did not succeed is a run with a first bad cycle, and finding it
 *  by dragging is the slow way. Land on it, in the pane that shows changes. */
async function jumpToTrouble() {
  try {
    const t = await api.timeline(state.session);
    const last = Math.max(0, (t.cycles || state.maxCycle) - 0);
    setCycle(last);
    setStatus(state.lastRun + '  ·  showing the last cycle it reached');
  } catch { /* the status already says what happened */ }
}

/*  The previous run of this file, kept so two runs can be compared. Only the
 *  trace is kept, not the session: comparing is a read. */
function rememberRun(r) {
  const t = tabs.activeTab();
  if (!t) return;
  t.prevRun = t.thisRun || null;
  t.thisRun = { session: state.session, cycle: r.cycle, status: r.status, at: Date.now() };
}

function setCycleBounds() {
  $('cycle-slider').max = String(state.maxCycle);
  $('cycle-slider').value = String(state.cycle);
  $('cycle-label').textContent = `cycle ${state.cycle}`;
  drawCycleMarks();
  syncPaneHeader();
}

/*  Landmarks on the slider: a tick under every cycle in which something
 *  changed. Scrubbing a twenty-cycle run to find the four interesting ones is
 *  otherwise a hunt, and the pane you land in mostly says "Nothing changed at
 *  cycle N", which reads like a broken pane rather than like a quiet cycle.
 *  The set is collected by decorateFired, which already walks every cycle. */
function drawCycleMarks() {
  const host = $('cycle-marks');
  if (!host) return;
  const max = state.maxCycle || 0;
  const marks = keyframeCycles();
  if (!max || !marks.length) { host.replaceChildren(); return; }
  const returns = new Set((state.focus?.keyframes || []).filter((k) => k.returns).map((k) => k.cycle));
  host.replaceChildren(...marks.filter((c) => c <= max).map((c) => {
    const m = document.createElement('i');
    //  The thumb is 14 px wide, so the track a value maps to is inset by half
    //  of it at each end; without that the last mark sits past the last cycle.
    m.style.left = `calc(7px + ${(c / max) * 100}% - ${(c / max) * 14}px)`;
    m.title = returns.has(c)
      ? `cycle ${c} — a state the run has been in before`
      : `cycle ${c} — something changed`;
    if (returns.has(c)) m.className = 'returns';
    m.addEventListener('click', () => setCycle(c));
    return m;
  }));
}

/* ---- panes --------------------------------------------------------------- */

/*  Consistent case, and two names that are not near-homophones: "state changes"
 *  and "state transitions" sat next to each other and are a table of diffs and
 *  a state machine, which is not a distinction those two phrases carry. */
const PANES = [
  ['timeline', 'Timeline'],
  ['changes', 'Changes'],
  ['automaton', 'Automaton'],
  ['comic', 'Comics'],
  ['scene', '2D'],
  ['scene3d', '3D'],
  ['internal', 'Internal'],
];

//  Which section of the manual each pane is described in, for the `?` in the
//  pane header.
const PANE_HELP = {
  timeline: '/docs/user/guide/ide#timeline',
  changes: '/docs/user/guide/ide#changes',
  automaton: '/docs/user/guide/ide#automaton',
  comic: '/docs/user/guide/ide#comics',
  scene: '/docs/user/guide/ide#2d',
  scene3d: '/docs/user/guide/ide#3d',
  internal: '/docs/user/guide/ide#internal',
};

function selectPane(id) {
  state.pane = id; store.set('pane', id);
  for (const b of document.querySelectorAll('#tabs button')) b.classList.toggle('on', b.dataset.pane === id);
  for (const p of document.querySelectorAll('.pane')) p.classList.toggle('on', p.id === 'pane-' + id);
  const h = $('pane-help');
  if (h) { h.href = PANE_HELP[id] || '/docs/user/guide/ide'; h.title = `What the ${id} pane shows`; }
  markPaneAvailability();
  syncPaneHeader();
}

/*  The header carries controls that only some panes can act on, and it used to
 *  show all of them all the time: a transport, a slider reading "cycle 0" and
 *  "right-click anything to ask why it happened", stacked above the words "Run
 *  a program first" — three claims, two of them false. The internal-syntax pane
 *  is a static text dump and has neither cycles nor anything askable in it. */
const PANE_USES_CYCLES = { timeline: 1, changes: 1, automaton: 1, comic: 1, scene: 1, scene3d: 1 };
const PANE_IS_ASKABLE = { timeline: 1, changes: 1, automaton: 1, comic: 1, scene: 1, scene3d: 1 };

function syncPaneHeader() {
  const id = state.pane;
  const ran = !!state.session || !!state.live;
  const t = $('transport');
  //  A live session has no cycles to scrub: it is at whichever one it is at.
  if (t) t.style.display = (PANE_USES_CYCLES[id] && ran && !state.live) ? '' : 'none';
  const hint = $('pane-hint');
  if (hint) hint.style.display = (PANE_IS_ASKABLE[id] && ran) ? '' : 'none';
  const badge = $('pane-live');
  if (badge) badge.style.display = state.live ? '' : 'none';
}

/*  Which panes have something to show for *this* program, marked before the
 *  reader clicks through all six. 2D and 3D need display clauses; the rest need
 *  a run.
 *
 *  Two states, not one, and the difference matters: **waiting** ("run the
 *  program first") is about to become available and is worth nothing but a
 *  hint, while **empty** ("this program declares no display/2") will not change
 *  however many times you press Run. They used to share one grey and one
 *  tooltip.
 *
 *  And it must be called when the *facts* change, not when a tab is clicked.
 *  It was wired only to selectPane, so after a successful run every tab still
 *  read "run the program first" at 45% opacity — including `timeline`, which
 *  was drawing a timeline at that moment — until you visited it. The whole
 *  strip told a new user that nothing worked, precisely when everything did.
 */
//  Why a pane has nothing in it yet: because nothing has been run, or because
//  the last attempt to run was refused and said why.
const waitingWhy = () =>
  (state.runFailed ? `the last run did not finish — ${state.runFailed}` : 'run the program first');

export function markPaneAvailability() {
  const p = state.profile;
  const ran = !!state.session || !!state.live;
  for (const b of document.querySelectorAll('#tabs button')) {
    const id = b.dataset.pane;
    let why = '', cls = '';
    if (id === 'scene' || id === 'scene3d') {
      const decl = id === 'scene3d' ? 'display3d' : 'display';
      if (p && !p[decl]) {
        why = `this program declares no ${decl}/2 clauses — the pane offers to write them`;
        cls = 'empty-pane';
      } else if (!ran) { why = waitingWhy(); cls = 'waiting'; }
    } else if (id !== 'internal' && !ran) {
      why = waitingWhy(); cls = 'waiting';
    }
    b.classList.toggle('waiting', cls === 'waiting');
    b.classList.toggle('empty-pane', cls === 'empty-pane');
    b.classList.toggle('unavailable', !!why);
    b.title = why || `${b.textContent} for ${state.fileName}`;
  }
}

/*  The right-hand side before anything has been run. It is the largest empty
 *  area on the screen and the first thing a new reader looks at, so it says
 *  what to do rather than what has not been done — and each step carries the
 *  control that performs it, so nothing has to be found first.
 *
 *  Step one changes depending on whether a program is already open: telling
 *  somebody to open a file they have open is how a set of instructions loses
 *  its reader. */
/*  A live session is running, and this pane has nothing of its own to show.
 *  Saying "nothing has been run yet" here is false and reads as a fault: the
 *  header says LIVE at the same moment. Only the two scene panes follow a
 *  session; the rest are readings of a finished run. */
function nothingForLiveSession(pane) {
  pane.replaceChildren(el('div', { class: 'start-here' },
    el('h2', { text: 'A live session is running' }),
    el('p', { text: 'This pane reads a finished run, and there is not one.' }),
    el('ol', {},
      el('li', {}, el('div', { class: 'what', text: 'What the session is doing is in the Live panel, below the editor.' })),
      el('li', {}, el('div', { class: 'what', text: 'The 2D and 3D panes follow the session as it goes.' })),
      el('li', {},
        el('div', { class: 'what', text: 'Stop the session and press Run for a timeline of a fixed number of cycles.' })))));
}

function startHere(pane) {
  if (state.live) return nothingForLiveSession(pane);
  const hasText = !!state.editor?.getValue().trim();
  const step = (what, control, why) => {
    const li = el('li', {}, el('div', { class: 'what', text: what }));
    if (control) li.appendChild(control);
    if (why) li.appendChild(el('p', { class: 'why', text: why }));
    return li;
  };
  const button = (label, onclick, keys) => {
    const wrap = el('div', {}, el('button', { class: 'primary', text: label, onclick }));
    if (keys) wrap.appendChild(el('span', { class: 'keys', text: keys }));
    return wrap;
  };

  /*  A story — a Logical English document that includes the interactive-
   *  fiction library — can be run (it replays its own scenario) or played,
   *  and playing is the point of it. */
  const playPanel = window.LPS?.play;
  const story = !!playPanel?.isStory?.();
  const playStep = story
    ? [step('Or play it.',
        button('Play', () => playPanel.open()),
        'This document is a story: it includes the interactive-fiction library. '
        + 'Play opens the play panel below the editor and starts the story; type what '
        + 'a player types, or press Commands to see what would work. Run, instead, '
        + 'replays the scenario written in the document.')]
    : [];
  pane.replaceChildren(el('div', { class: 'start-here' },
    el('h2', { text: 'Nothing has been run yet' }),
    el('p', { text: story ? 'Three steps, or two. The results appear here.' : 'Three steps. The results of the run appear here.' }),
    el('ol', {},
      hasText
        ? step('You have a program open in the editor on the left.',
          button('Open a different example', openExamples),
          'File ▸ Open example from server, or File ▸ Open, do the same thing.')
        : step('Open a program.',
          button('Browse the examples', openExamples),
          'There are about a hundred, from a three-line thermostat to the wolf, '
          + 'goat and cabbage puzzle. File ▸ Open opens one of your own.'),
      step('Run it.',
        button('Run', () => runProgram(), 'or Ctrl/Cmd + Enter'),
        'The program runs a fixed number of cycles, which the tab above sets. '
        + 'Ctrl/Cmd + . runs one cycle more than last time.'),
      ...playStep,
      step('Read what happened.', null,
        'Timeline shows which facts were true in which cycles, which events '
        + 'came from outside and which actions the program did. Changes lists what each cycle started and stopped. 2D draws '
        + 'the state, for a program that says how it should be drawn. And a '
        + 'right-click on anything in those panes asks why it happened.'))));
}

/*  The timeline of a run, fetched once. Laying out a run of three thousand
 *  cycles takes the server several seconds, and Run, the pane and the
 *  fired-clause marks each asked for it afresh — three waits for one answer. */
const timelineCache = new Map();
async function timelineOf(session) {
  if (!timelineCache.has(session)) {
    timelineCache.set(session, api.timeline(session).catch((e) => { timelineCache.delete(session); throw e; }));
    if (timelineCache.size > 8) timelineCache.delete(timelineCache.keys().next().value);
  }
  return timelineCache.get(session);
}

async function refreshPane() {
  const pane = $('pane-' + state.pane);
  if (!pane) return;
  wireWhy(pane);
  if (state.pane === 'internal') {
    /*  For a Logical English document this pane is the *generated* program,
     *  and every line of it knows which English sentence produced it. That
     *  makes the two texts navigable in both directions, which is the most
     *  convincing thing about compiling English: you can point at a term and
     *  see the sentence that asked for it. */
    if (tabs.syntaxOf(state.fileName) === 'le' && state.le?.lps) {
      return renderGenerated(pane, state.le, (line) => goToLine(line));
    }
    if (!state.program) return startHere(pane);
    const d = await api.dump(state.program);
    return renderInternal(pane, d.dump, (name) => findInSource(name));
  }
  /*  While a session is running, the 2D and 3D panes follow *it* — before
   *  the question of a finished run is asked at all. Asking it first left
   *  those two panes on a placeholder that itself said "the 2D and 3D panes
   *  follow the session as it goes", whenever no Run had preceded Start. */
  if (state.live && (state.pane === 'scene' || state.pane === 'scene3d') && !splitScenes()) {
    try {
      const s = await api.api({ operation: 'live_scene', live: state.live, kind: state.pane === 'scene' ? '2d' : '3d' });
      const r = state.pane === 'scene' ? renderScene2d(pane, s, s.cycle ?? state.cycle) : renderScene3d(pane, s, s.cycle ?? state.cycle);
      liveMouse(pane, s, state.pane === 'scene' ? '2d' : '3d');
      return r;
    } catch (e) { return empty(pane, e.message); }
  }
  if (!state.session) return startHere(pane);
  try {
    switch (state.pane) {
      case 'timeline': {
        //  A long run takes seconds to lay out on the server, and a pane
        //  that stays blank meanwhile reads as "nothing to show".
        if (!pane.querySelector('svg')) empty(pane, 'drawing the timeline…');
        const t = await timelineOf(state.session);
        //  The composite events box shows only for a run that has some.
        const cpBox = $('tl-composites');
        cpBox.closest('.tl-opts').classList.toggle('has-cp', hasComposites(t));
        //  The Logical English box shows only for a run that has sentences
        //  for its labels: a program written in Logical English.
        const leBox = $('tl-english');
        leBox.closest('.tl-opts').classList.toggle('has-le', hasEnglish(t));
        //  The refused actions box shows only for a run in which a
        //  constraint refused an action of the program.
        const raBox = $('tl-refused');
        raBox.closest('.tl-opts').classList.toggle('has-ra', hasRefusedActions(t));
        return renderTimeline(pane, t, state.cycle, (c) => setCycle(c), { composites: cpBox.checked, english: leBox.checked, refusedActions: raBox.checked });
      }
      case 'changes': {
        const c = await api.changes(state.session, Math.max(1, state.cycle));
        const empty = !(c.initiated?.length || c.terminated?.length || c.updated?.length);
        /*  Both directions, not only forward. After a run the panes land on the
         *  *last* cycle, which for `goat_declarative` is one of the four in
         *  which nothing happens — so the first thing the pane ever said was
         *  "Nothing changed at cycle 10", with a forward link to nowhere. */
        const near = empty ? nearestChangedCycles(state.cycle) : { prev: null, next: null };
        /*  `changedCycles` is filled by decorateFired, which runs *after* the
         *  first refresh of a run — so an empty array and "not walked yet" are
         *  different states, and treating them alike would tell the reader that
         *  nothing ever changed one beat before the ticks appeared saying it
         *  had. Only an array that exists is an answer. */
        const walked = tabs.activeTab()?.changedCycles;
        return renderChanges(pane, c, state.cycle, (n) => setCycle(n), near, goToLine,
          Array.isArray(walked) && walked.length === 0);
      }
      case 'automaton': {
        const a = await api.automaton(state.session, {
          abstract_numbers: $('dfa-abstract')?.checked || false,
          non_reflexive: $('dfa-nonreflexive')?.checked || false,
        });
        return renderAutomaton(pane, a, { onSeek: (c) => setCycle(c) });
      }
      case 'comic': return showComic(pane).catch((e) => empty(pane, `The story could not be drawn: ${e.message}`));
      /*  While a live session is running, these panes follow *it*.
       *
       *  They used to keep showing the last batch run — so a session ticking
       *  along at cycle 13 was watched through a picture of cycle 1 of
       *  something else, with nothing on screen to say so. The live scene is
       *  the same shape, so the renderers do not know the difference. */
      case 'scene': {
        if (splitScenes()) return renderStrip(pane, '2d');
        const s = state.live
          ? await api.api({ operation: 'live_scene', live: state.live, kind: '2d' })
          : await api.scene(state.session, state.cycle);
        const r = renderScene2d(pane, s, s.cycle ?? state.cycle);
        liveMouse(pane, s, '2d');
        return r;
      }
      case 'scene3d': {
        if (splitScenes()) return renderStrip(pane, '3d');
        const s = state.live
          ? await api.api({ operation: 'live_scene', live: state.live, kind: '3d' })
          : await api.scene3d(state.session, state.cycle);
        const r = renderScene3d(pane, s, s.cycle ?? state.cycle);
        liveMouse(pane, s, '3d');
        return r;
      }
    }
  } catch (e) {
    /*  The session is of a process that is gone: this deployment stops its
     *  machine when nobody is asking, and a page left open holds ids that
     *  died with it. Everything needed to make a new one is still here — the
     *  buffer — so redo the run once, land back on the cycle the reader was
     *  looking at, and show the pane they asked for. Before this they got the
     *  Prolog term `lps_no_such_session('s1-…')` in the middle of the pane. */
    if (await recoverStaleRun(e)) return;
    empty(pane, e.message);
  }
}

/* ---- the Comics pane ------------------------------------------------------ */

/*  The run as a comic strip (panes/comic.js). Two requests, and the pane does
 *  not wait for the second: `story` is computed from the trace and comes back
 *  at once, with a caption for each panel; `story_words` asks a small model
 *  for better words, and the strip is drawn again when they arrive. With no
 *  key for a model, or a model that fails, the strip keeps the computed words
 *  and says so at its foot.
 *
 *  The reader's three choices are kept in localStorage: the story (standard,
 *  or exploratory: also what did not happen), the actors (standard names for
 *  the latent actors, or names from the domain, by the model), and colour. */
const comicBoards = new Map();     // session|mode -> promise of the `story` reply
const comicWords = new Map();      // session|mode|actors -> { pending } | { words, status, stamp }
const comicAlts = new Map();       // session|mode -> the `story_what_if` reply on show
const comicChoice = () => ({
  mode: store.get('comic.mode', 'standard') === 'exploratory' ? 'exploratory' : 'standard',
  actors: store.get('comic.actors', 'standard') === 'diverse' ? 'diverse' : 'standard',
  colour: !!store.get('comic.colour', false),
});

/*  The clause that a line of the program belongs to. For a program in the
 *  older syntax the engine gives the line where the blank lines and comments
 *  before the clause begin: step over those. */
function comicClause(line) {
  const model = tabs.activeTab()?.model;
  let l = line;
  if (!(l >= 1)) return { line: null, text: '' };   // a clause of a library has no line in this document
  if (model) {
    const n = model.getLineCount();
    if (l > n) return { line: null, text: '' };
    while (l < n && /^\s*(%.*)?$/.test(model.getLineContent(l))) l++;
  }
  return { line: l, text: clauseText(null, l).replace(/\s*%.*$/gm, '').replace(/\n\s*\n/g, '\n') };
}

async function showComic(pane) {
  const session = state.session, choice = comicChoice();
  const bk = `${session}|${choice.mode}`, wk = `${bk}|${choice.actors}`;
  const got = comicWords.get(wk);
  const alt = choice.mode === 'exploratory' ? comicAlts.get(bk) : null;
  const key = `${wk}|${choice.colour}|${got?.stamp || 0}|${alt?.session || ''}`;
  if (pane.dataset.comicKey === key && pane.querySelector('.comic')) return markComicCycle(pane, state.cycle);
  if (!pane.querySelector('.comic')) empty(pane, 'drawing the story…');
  if (!comicBoards.has(bk)) {
    comicBoards.set(bk, api.api({ operation: 'story', session, mode: choice.mode }).catch((e) => { comicBoards.delete(bk); throw e; }));
    if (comicBoards.size > 8) comicBoards.delete(comicBoards.keys().next().value);
  }
  const [board, timeline] = await Promise.all([comicBoards.get(bk), timelineOf(session)]);
  if (state.session !== session || state.pane !== 'comic') return;
  const status = got?.status
    || 'The captions are computed from the run. A small language model is writing the words…';
  renderComic(pane, { board, words: got?.words || null, timeline, status, alt },
    { ...choice, cycle: state.cycle, name: state.fileName },
    { onSeek: (c) => setCycle(c), goToLine, clauseOf: comicClause,
      onWhatIf: (panel) => askWhatIf(panel, board, session, choice.mode),
      onCloseWhatIf: () => { comicAlts.delete(bk); refreshPane(); } });
  pane.dataset.comicKey = key;
  if (got) return;
  comicWords.set(wk, { pending: true, stamp: 0 });
  if (comicWords.size > 12) comicWords.delete(comicWords.keys().next().value);
  const clauses = {};
  for (const l of board.latent) if (Number.isInteger(l.line)) clauses[l.line] = comicClause(l.line).text.slice(0, 400);
  const done = (words, text) => {
    comicWords.set(wk, { words, status: text, stamp: Date.now() });
    if (state.pane === 'comic' && state.session === session) refreshPane();
  };
  api.api({ operation: 'story_words', session, mode: choice.mode, actors: choice.actors, clauses,
    api_keys: JSON.parse(localStorage.getItem('lps.keys') || '{}') })
    .then((r) => done(r.words, `Title, figures${choice.actors === 'diverse' ? ', names of the latent actors' : ''} and captions: ${r.model}, each caption checked against its panel. ${r.note || ''} What the figures say is the run itself.`))
    .catch((e) => done(null, `The captions are computed from the run, with no language model: ${e.message}.`));
}

/*  "What if?", asked of a panel of the exploratory story.
 *
 *  The reader says what is different at the panel's cycle: an event that the
 *  program observed there does not happen, or another event happens there.
 *  The server runs the program again from the start with that difference
 *  (`story_what_if`) and the pane draws the two runs side by side from the
 *  panel at which they part (panes/comic.js). An action of the program is
 *  listed and cannot be left out: the program decides it, and would decide it
 *  again. */
function askWhatIf(panel, board, session, mode) {
  const cycle = panel.kind === 'start' ? 2 : panel.to;
  const here = (panel.events || []).filter((e) => e.cycle === cycle);
  const observed = here.filter((e) => e.kind !== 'action'), actions = here.filter((e) => e.kind === 'action');
  const boxes = observed.map((e) => {
    const box = el('input', { type: 'checkbox' });
    box.dataset.term = e.term;
    return el('label', { class: 'whatif-row' }, box, el('span', { text: ` “${e.text}” does not happen` }));
  });
  //  An example of how an event is written, from the run itself.
  const example = board.panels.flatMap((p) => p.events || []).map((e) => e.text)[0] || '';
  const add = el('input', { type: 'text', class: 'whatif-add', placeholder: example ? `for example: ${example}` : 'an event of the program' });
  const problem = el('p', { class: 'whatif-problem' });
  const go = el('button', { class: 'primary', text: 'Show what happens' });
  const ask = async () => {
    const remove = boxes.map((l) => l.querySelector('input')).filter((b) => b.checked).map((b) => b.dataset.term);
    const added = add.value.trim() ? [add.value.trim()] : [];
    if (!remove.length && !added.length) { problem.textContent = 'Say what is different: leave an event out, or write an event that happens.'; return; }
    go.disabled = true; problem.textContent = 'running the program again…';
    try {
      const r = await api.api({ operation: 'story_what_if', session, mode, cycle, remove, add: added });
      comicAlts.set(`${session}|${mode}`, r);
      if (comicAlts.size > 8) comicAlts.delete(comicAlts.keys().next().value);
      closeDialog();
      refreshPane();
    } catch (e) {
      problem.textContent = e.message;
      go.disabled = false;
    }
  };
  go.addEventListener('click', ask);
  add.addEventListener('keydown', (e) => { if (e.key === 'Enter') ask(); });
  openDialog(`What if, at cycle ${cycle}?`,
    el('div', { class: 'why whatif' },
      el('p', { text: `The program runs again from the start, with a difference at cycle ${cycle}. Everything else is the same. The two runs are then shown side by side.` }),
      ...boxes,
      ...actions.map((e) => el('p', { class: 'muted', text: `“${e.text}” is an action of the program. The program decides it, so it cannot be left out.` })),
      el('label', { class: 'whatif-row' }, el('span', { text: `${observed.length ? 'And this' : 'This'} happens at cycle ${cycle}: ` }), add),
      el('p', { class: 'muted', text: board.english
        ? 'Write the event as a sentence of the document, or as a term.'
        : 'Write the event as a term of the program.' }),
      problem),
    [go, el('button', { text: 'Cancel', onclick: closeDialog })]);
  add.focus();
}

/*  The strip as a PDF file, with what the browser has already: its print
 *  window, which every browser can save as a PDF.
 *
 *  The strip is printed from a frame of its own, not from the page: the page
 *  is an editor with panes that scroll, and printing it prints one screen. The
 *  frame has the strip's own nodes (a copy), the page's stylesheets, and the
 *  width of the pane, so every balloon and every tail is where the pane has
 *  it. The copy is then scaled to the width of the paper, and a panel is not
 *  cut by the end of a sheet. Nothing is sent to a server. */
function printComic() {
  const strip = $('pane-comic')?.querySelector('.comic');
  if (!strip) { setStatus('run the program first: there is no strip to print'); return; }
  const width = strip.querySelector('.cx-page')?.getBoundingClientRect().width || strip.getBoundingClientRect().width;
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = `position:fixed;left:-10000px;top:0;width:${Math.ceil(width) + 40}px;height:800px;border:0;visibility:hidden`;
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  const styles = [...document.querySelectorAll('link[rel="stylesheet"], style')].map((n) => n.outerHTML).join('');
  //  A4 less the margins is 190 mm, which is 718 CSS pixels.
  const zoom = Math.min(1, 718 / width);
  const title = (state.fileName || 'comic').replace(/\.[a-z]+$/i, '');
  doc.open();
  doc.write(`<!doctype html><html><head><meta charset="utf-8"><base href="${document.baseURI}"><title>${title}</title>${styles}
    <style>
      @page { size: A4 portrait; margin: 10mm; }
      html, body { background: #fff !important; margin: 0; padding: 0; height: auto !important; overflow: visible !important; display: block !important; }
      * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      .comic { margin: 0 !important; padding: 0 !important; min-height: 0 !important; width: ${Math.ceil(width)}px; zoom: ${zoom.toFixed(4)}; }
      .cx-panel, .cx-fork, .cx-ribbon { break-inside: avoid; page-break-inside: avoid; }
      .cx-panel.now { outline: none !important; }
      .cx-whatif, .cx-whatif-close { display: none !important; }
    </style></head><body></body></html>`);
  doc.close();
  doc.body.appendChild(doc.importNode(strip, true));
  const done = () => setTimeout(() => frame.remove(), 500);
  const go = () => {
    frame.contentWindow.addEventListener('afterprint', done);
    frame.contentWindow.focus();
    frame.contentWindow.print();
    setStatus('the print window is open: choose “Save as PDF” there to make a PDF file');
  };
  //  The stylesheets and the font of the frame load first, or the first sheet
  //  is printed in the browser's own font.
  const ready = doc.fonts?.ready || Promise.resolve();
  const loaded = new Promise((res) => { if (doc.readyState === 'complete') res(); else frame.contentWindow.addEventListener('load', res); setTimeout(res, 1500); });
  Promise.all([ready, loaded]).then(() => setTimeout(go, 150));
}

function initComicControls() {
  $('comic-pdf').addEventListener('click', printComic);
  const c = comicChoice();
  $('comic-mode').value = c.mode; $('comic-actors').value = c.actors; $('comic-colour').checked = c.colour;
  $('comic-mode').addEventListener('change', (e) => { store.set('comic.mode', e.target.value); refreshPane(); });
  $('comic-actors').addEventListener('change', (e) => { store.set('comic.actors', e.target.value); refreshPane(); });
  $('comic-colour').addEventListener('change', (e) => { store.set('comic.colour', e.target.checked); refreshPane(); });
  $('comic-again').addEventListener('click', () => {
    const ch = comicChoice();
    comicWords.delete(`${state.session}|${ch.mode}|${ch.actors}`);
    refreshPane();
  });
}

//  One recovery at a time: runProgram refreshes the pane itself, and a server
//  that is down must not spin this into a loop.
let recoveringSession = false;

/*  Run the program again, once, because the run the page holds is gone.
 *  True when that was the problem and a new run was made. */
async function recoverStaleRun(e) {
  if (!(e && e.stale) || recoveringSession || state.live) return false;
  recoveringSession = true;
  const at = state.cycle;
  try {
    setStatus('the server restarted — running again…');
    await runProgram();
    if (at > 0 && at <= state.maxCycle) setCycle(at);
    return true;
  } catch { return false; /* the run said why */ }
  finally { recoveringSession = false; }
}

/*  The same answer for every other request that finds its run gone. The panes
 *  catch theirs (above); a request made from anywhere else — a button, a
 *  keypress, a timer — and left uncaught reached the reader as nothing at all
 *  and Sentry as an error nobody handled. */
window.addEventListener('unhandledrejection', (ev) => {
  if (!ev.reason?.stale) return;
  ev.preventDefault();
  recoverStaleRun(ev.reason);
});

/*  "Split into scenes" (AnimationPlan.md §7): the scene panes draw the whole
 *  run as a strip — one picture per moment at which the picture changes —
 *  rather than one canvas to scrub through. Remembered, because a reader who
 *  wants the strip wants it for the next program too, and it is a way of
 *  reading rather than a property of the program.
 *
 *  A LIVE session is the exception and always draws the single scene: there is
 *  no "the run" to lay out while it is still going on. */
const splitScenes = () => !state.live && store.get('splitScenes', false);

//  Where each strip was scrolled to, so that coming back from a frame comes
//  back to where the reader was rather than to the beginning of the run.
const stripScroll = { '2d': 0, '3d': 0 };

async function renderStrip(pane, kind) {
  const data = await api.scenes(state.session, kind);
  return renderSceneStrip(pane, data, {
    cycle: state.cycle,
    scroll: stripScroll[kind],
    onScroll: (x) => { stripScroll[kind] = x; },
    //  The strip is the map; the canvas is the place. Clicking a frame goes to
    //  that cycle and opens the picture there — so the toggle turns itself off
    //  rather than leaving the reader clicking a strip that never opens. The
    //  scene pane's own toolbar then says `◀ Scenes`, which is the way back.
    onZoom: (c) => { setSplitScenes(false, { from: 'strip' }); setCycle(c); },
    onSingle: () => setSplitScenes(false),
  });
}

/*  The one switch, owned here and reachable from two places: the scene panes'
 *  toolbars (`lps-split-scenes`) and the View menu. It was a checkbox in the
 *  assistant's dock, which is neither (R4). */
function setSplitScenes(on, { from } = {}) {
  store.set('splitScenes', !!on);
  //  Did the reader arrive at this single scene by clicking a frame? Then the
  //  toolbar's button is a way *back*, and says so.
  state.cameFromStrip = !on && from === 'strip';
  if (state.pane === 'scene' || state.pane === 'scene3d') refreshPane();
}

window.addEventListener('lps-split-scenes', (e) => setSplitScenes(e.detail?.on !== false));

/*  The nearest cycle either side of this one in which anything changed — so an
 *  empty "state changes" pane can point at an interesting one instead of
 *  shrugging. Read from the set decorateFired collected, so it costs nothing:
 *  the previous version asked the server once per cycle, forward only, every
 *  time you landed on a quiet cycle. */
function nearestChangedCycles(from) {
  const all = tabs.activeTab()?.changedCycles || [];
  const prev = all.filter((c) => c < from).pop() ?? null;
  const next = all.find((c) => c > from) ?? null;
  return { prev, next };
}

export function goToLine(line, file) {
  //  A line of another open file (the companion `.lps` of a Logical English
  //  document): show that tab first. A file that is not open, or `buffer`,
  //  means the program in front of the reader.
  if (file && file !== 'buffer' && file !== 'user') {
    const base = String(file).split('/').pop();
    const t = tabs.tabNamed(file) || tabs.tabNamed(base);
    if (t && t !== tabs.activeTab()) tabs.setActive(t.id);
  }
  const ed = state.editor;
  if (!(line >= 1 && line <= ed.getModel().getLineCount())) return;
  ed.revealLineInCenter(line);
  //  Select the whole clause, not just the line: a causal law is often three
  //  lines and the reader wants to see which one they landed in.
  const model = ed.getModel();
  let end = line;
  while (end < model.getLineCount() && !/\.\s*(%.*)?$/.test(model.getLineContent(end))) end++;
  ed.setSelection({ startLineNumber: line, startColumn: 1, endLineNumber: end, endColumn: model.getLineMaxColumn(end) });
  //  The selection ends at the end of the clause's last line, and Monaco
  //  scrolls to show it: a long `initially` line left the reader looking at
  //  the right half of the program, the clause's start out of sight.
  ed.setScrollLeft(0);
  ed.focus();
}

function findInSource(name) {
  const ed = state.editor;
  const lines = clauseHeads(ed.getModel(), name);
  if (!lines.length) { setStatus(`no clause for ${name} in this buffer`); return; }
  goToLine(lines[0]);
}

/*  Clicks in the pane, sent to the live session — the same wiring the pop-out
 *  window has. Attached once per pane per session, and detached when the
 *  session ends, so a finished run's picture stops pretending to be live. */
const mouseOff = { scene: null, scene3d: null };
function liveMouse(pane, sceneReply, kind) {
  const key = kind === '3d' ? 'scene3d' : 'scene';
  const kinds = state.live ? (sceneReply.mouse || []) : [];
  if (mouseOff[key]) { mouseOff[key](); mouseOff[key] = null; }
  if (!kinds.length) return;
  mouseOff[key] = wireMouse(pane, {
    api: api.api, live: state.live, kind, mouseKinds: kinds,
    onNote: (m) => setStatus(m),
  });
  pane.title = 'click me — this program handles '
    + kinds.map((k) => k.replace('lps_mouse', '')).join('/');
}

function setCycle(c) {
  const max = Number($('cycle-slider').max) || 0;
  state.cycle = Math.max(0, Math.min(max, c));
  $('cycle-slider').value = String(state.cycle);
  $('cycle-label').textContent = `cycle ${state.cycle}`;
  //  Whoever follows the cycle — the play panel marks the turn it fell in.
  window.dispatchEvent(new CustomEvent('lps-cycle', { detail: state.cycle }));
  syncToTab();
  refreshPane();
}

/*  The cycles worth a frame — `focus.keyframes` if the run has been asked for
 *  it, and otherwise the landmarks decorateFired collected. A picture only
 *  changes at these, so stepping through them is stepping through the run's
 *  story rather than through its clock. */
function keyframeCycles() {
  const kf = (state.focus?.keyframes || []).map((k) => k.cycle);
  if (kf.length) return kf;
  return (tabs.activeTab()?.changedCycles || []);
}

/*  Move to the next (or previous) cycle at which the picture is different.
 *  Fired by the scene panes' ◀ change / change ▶ buttons. */
function seekKeyframe(dir) {
  const ks = keyframeCycles().filter((c) => c <= state.maxCycle);
  if (!ks.length) return;
  const next = dir > 0 ? ks.find((c) => c > state.cycle) : [...ks].reverse().find((c) => c < state.cycle);
  if (next === undefined) return;
  setCycle(next);
}
window.addEventListener('lps-seek-keyframe', (e) => seekKeyframe(e.detail > 0 ? 1 : -1));

/*  Walking the cycles. The slider is the *display*; these are the controls,
 *  because reading a trace is stepping and a slider is dragging. Play is a
 *  timer over the same setCycle. */
let playTimer = null;
function stepCycle(d) { setCycle(state.cycle + d); }
function playCycles() {
  if (playTimer) return stopPlaying();
  if (state.cycle >= state.maxCycle) setCycle(0);
  $('cycle-play').textContent = '⏸';
  $('cycle-play').title = 'Pause';
  playTimer = setInterval(() => {
    if (state.cycle >= state.maxCycle) return stopPlaying();
    setCycle(state.cycle + 1);
  }, 700);
}
function stopPlaying() {
  clearInterval(playTimer); playTimer = null;
  $('cycle-play').textContent = '▶';
  $('cycle-play').title = 'Play through the cycles (space)';
}

/* ---- menus, files, dialogs ------------------------------------------------ */

function openDialog(title, body, actions) {
  $('dialog-title').textContent = title;
  $('dialog-body').replaceChildren(body);
  $('dialog-actions').replaceChildren(...(actions || [el('button', { text: 'Close', onclick: closeDialog })]));
  $('dialog').classList.add('on');
}
export function closeDialog() { $('dialog').classList.remove('on'); }

/*  The example picker, as a tree.
 *
 *  It used to be one flat list of two hundred names, which is a list you scroll
 *  rather than read. The landing page at `/` groups them by directory and
 *  remembers which folders you had open; this does the same, from the same
 *  `dirpath` the server now reports, so the two cannot disagree. Typing filters
 *  across the whole tree and opens whatever matches; the arrows walk the
 *  matches and Enter opens one, so the keyboard alone is enough.
 */
/*  `query` and `scopeWanted` come from the start page's search box
 *  (`/ide?examples=…&scope=…`): the dialog opens on that search. */
async function openExamples(query, scopeWanted) {
  const body = el('div', { class: 'examples' }, el('p', { class: 'empty', text: 'loading…' }));
  openDialog('Open example from server', body);
  let r;
  try {
    r = await api.listExamples();
  } catch (e) {
    /*  This used to be an unhandled rejection: the dialog sat on "loading…"
        for ever while the console carried the only account of what happened. */
    body.replaceChildren(el('p', { class: 'empty', text: e.message }));
    if (e.unauthorised) {
      const b = el('button', { class: 'primary', text: 'Enter the server token' });
      b.addEventListener('click', () => openTokenDialog(
        'This server was started with LPS_TOKEN set, so the example list was refused.',
        openExamples));
      body.appendChild(el('div', { class: 'empty-actions' }, b));
    }
    return;
  }

  /*  The directory names are this repository's, and this dialog is read by
   *  somebody who has never seen it: "corpus", "forTesting" and "CLOUT
   *  workshop" say nothing about what is inside them, and the counts (73, 63)
   *  are a reason not to open one. A sentence each: LPS2's own folders bring
   *  theirs from their README (`dirblurb`), the corpus's are here. */
  const GROUP_BLURB = {
    'LPS2': 'written for LPS2',
    'corpus': 'the original LPS examples, run unchanged',
    'CLOUT workshop': 'contracts and smart-contract examples from the CLOUT workshop',
    'forTesting': 'small programs the engine is tested against — one idea each',
    'simulation': 'programs that model something over time',
  };

  /*  A first visit does not want two hundred names. These five are the ones the
   *  documentation walks through, and between them they show each shape the IDE
   *  can draw: a plan, a tower, a picture you can click, and a program that
   *  never ends. */
  const START_HERE = [
    ['start/goat_declarative', 'a puzzle, stated rather than solved'],
    ['start/blocks', 'a tower rebuilt in reverse — and a 2D animation'],
    ['start/blocks3d', 'the same, in three dimensions'],
    ['start/lights', 'a picture you can click on (Live session)'],
    ['start/thermostat', 'a program that never ends, waiting for the world'],
    ['start/cafe', 'one coffee machine, three customers: which goal first, and why'],
  ];

  const folderOpen = (dir) => store.get('exOpen.' + dir, dir === 'examples/start');
  const setFolderOpen = (dir, v) => store.set('exOpen.' + dir, v);
  const byName = new Map(r.examples.map((x) => [x.name, x]));

  /*  The tree as rows for the panel (ui/static/examples-search.js, shared
   *  with the start page), filtered by name while a search is typed. Folders
   *  nest as on the landing page: a folder sits under the longest other
   *  folder its path starts with ("Migration twins" > "Daml twins" > one
   *  twin). LPS2's own `examples/` is not a parent: its folders stay at the
   *  top. In the server's order: a folder comes where its first program does. */
  const rowsFor = (query) => {
    const f = query.toLowerCase();
    const hits = r.examples.filter((x) => !f
      || x.name.toLowerCase().includes(f) || (x.title || '').toLowerCase().includes(f));
    const groups = new Map();
    for (const x of hits) {
      const k = x.dirpath || x.dir || '';
      if (!groups.has(k)) groups.set(k, { label: x.dir || k, blurb: x.dirblurb, items: [] });
      groups.get(k).items.push(x);
    }
    const out = [];
    if (!f) {
      out.push({ kind: 'folder', label: 'Start here', open: true, depth: 0 });
      for (const [name, blurb] of START_HERE) {
        const x = r.examples.find((e) => e.name === name || e.name.endsWith('/' + name));
        if (x) out.push({ kind: 'item', name: x.name, label: x.name, snippet: blurb, depth: 1 });
      }
    }
    const folders = new Map((r.folders || []).map((d) => [d.dirpath, d]));
    for (const [dir, g] of groups) if (!folders.has(dir)) folders.set(dir, { dirpath: dir, label: g.label, blurb: g.blurb });
    const parentOf = (dir) => {
      let best = null;
      for (const d of folders.keys()) {
        if (d !== dir && d !== 'examples' && dir.startsWith(d + '/') && (!best || d.length > best.length)) best = d;
      }
      return best;
    };
    const children = new Map();
    const tops = [];
    const seen = new Set();
    const place = (dir) => {
      if (seen.has(dir)) return;
      seen.add(dir);
      const p = parentOf(dir);
      if (p) {
        place(p);
        if (!children.has(p)) children.set(p, []);
        children.get(p).push(dir);
      } else tops.push(dir);
    };
    for (const dir of groups.keys()) place(dir);
    const countOf = (dir) => (groups.get(dir)?.items.length || 0)
      + (children.get(dir) || []).reduce((n, c) => n + countOf(c), 0);
    const walk = (dir, depth) => {
      const d = folders.get(dir);
      const g = groups.get(dir);
      //  A filter is a search, and a search that hides its results behind a
      //  closed folder is not one: filtering opens everything that matched.
      const open = f ? true : folderOpen(dir);
      out.push({ kind: 'folder', label: d.label, count: countOf(dir), blurb: d.blurb || GROUP_BLURB[d.label], depth, open,
                 toggle: () => setFolderOpen(dir, !open) });
      if (!open) return;
      for (const x of g?.items || []) out.push({ kind: 'item', name: x.name, label: x.name, snippet: x.title || '', depth: depth + 1 });
      for (const c of children.get(dir) || []) walk(c, depth + 1);
    };
    //  The pinned list above *is* the Start-here folder; drawing the folder
    //  again under it showed the same six programs twice.
    for (const dir of tops) { if (!f && folders.get(dir)?.label === 'Start here') continue; walk(dir, 0); }
    return out;
  };

  const openIt = async (name) => {
    const x = byName.get(name) || { name };
    let e;
    try { e = await api.example(x.name); }
    catch (err) { reportApiError(err, `opening ${x.name}`, () => openIt(name)); return; }
    openExample(e);
    if (e.diagnostics?.length) {
      setStatus(`${e.name}: ${e.diagnostics.length} conversion note(s) — see the comments at the top`);
    }
    closeDialog();
  };

  const root = el('div', { class: 'examples-panel' });
  body.replaceChildren(root);
  const panel = window.ExamplesSearch.mount({
    root,
    query: query ?? store.get('exFilter', ''),
    scope: scopeWanted || store.get('exScope', 'all'),
    onQuery: (q) => store.set('exFilter', q),
    onScope: (s) => store.set('exScope', s),
    scopes: [
      { value: 'all', label: 'everywhere' }, { value: 'name', label: 'in names' },
      { value: 'templates', label: 'in declarations' }, { value: 'text', label: 'in the text' }],
    idle: rowsFor,
    previewLines: 40,
    search: async (q, s) => {
      const a = await api.searchExamples(q, s);
      if (!Array.isArray(a.hits)) throw new Error(a.error || 'the search failed');
      return a.hits;
    },
    preview: async (name) => { const e = await api.example(name); return e.source; },
    open: openIt,
  });
  panel.focus();
}

function loadSource(text, name, opts) {
  const t = tabs.openOrReuse(text, name || 'untitled.lps', opts);
  syncFromTab(t);
  return t;
}

/*  An example from the server, in a tab. One that is already open — the
 *  reader edited it and followed a link to it, or restored it from the last
 *  visit — is brought to the front rather than opened a second time beside
 *  itself: two tabs named `goat_declarative.pl`, one with a dot, was the
 *  result, and nothing said which was which. An open copy that was not
 *  touched is refreshed from the server, so a link always shows the file. */
function openExample(e) {
  const name = e.name ? e.name.split('/').pop() : 'goat_declarative.pl';
  const have = tabs.tabNamed(name);
  if (have) {
    //  The fresh page's empty untitled tab has nothing to keep.
    const cur = tabs.activeTab();
    if (cur && cur !== have && !cur.dirty && !cur.session && /^untitled\./.test(cur.name) && cur.model.getValue().trim() === '') tabs.closeTab(cur.id);
    if (!have.dirty && !have.session && have.model.getValue() !== e.source) {
      tabs.closeTab(have.id);
      loadSource(e.source, name, e.converted_from ? { origin: e.converted_from, original: e.original } : undefined);
    } else {
      tabs.setActive(have.id);
      setStatus(have.dirty ? `${name} is already open, with your changes` : `${name} is already open`);
    }
  } else {
    loadSource(e.source, name, e.converted_from ? { origin: e.converted_from, original: e.original } : undefined);
  }
  //  Which example of the server the tab is: what File > Save as a readable
  //  document's Copy link names.
  const shown = tabs.activeTab();
  if (shown && shown.name === name && e.example) shown.example = e.example;
  //  The companion opens after the document, whose first analysis therefore
  //  ran without it — and a profile with no `display/2` left the live
  //  panel's Pop out 2D button hidden for badlight.le. Analyse the pair.
  if (openCompanion(e)) analyseNow();
  return tabs.activeTab();
}

/*  A Logical English example arrives with its `.lps` companion, and the
 *  companion gets a tab of its own — its own editor mode, its own diagnostics,
 *  its own place to be edited. It is not activated: the document is what was
 *  asked for.
 *
 *  Without this the IDE had half a program. `badlight.le` says in its own
 *  header that the picture lives in `badlight.lps`, and the 2D pane, seeing no
 *  `display/2` in the half it had, offered to write some — which is how an
 *  assistant came to append Prolog clauses to a document written in English. */
function openCompanion(e) {
  if (!e.companion || !e.companion_name) return null;
  if (tabs.tabNamed(e.companion_name)) return null;
  return tabs.openTab(e.companion, e.companion_name, { activate: false });
}

/*  PDDL and Drools are opened like any other file: the server converts them and
 *  hands back LPS with a header saying where it came from. §IV.4's point is
 *  that a front end is a *door*, not a fork, and the door should be the one
 *  everything else uses. */
/*  The other systems' files: those LPS2 converts itself (PDDL, Drools, Inform
 *  7) and those LE2's translators read (a Miniscript policy, a LegalRuleML or
 *  Daml file, a zipped source tree…). Their extensions and names come from the
 *  server, once: the file dialogs accept them and File ▸ Open's tooltip names
 *  them. */
const OWN_EXTS = ['lps', 'pl', 'lpsw', 'le', 'p', 'txt'];
//  What this server converts before the list below arrives. Drools is not in
//  it: its reader (src/syntax/lps_drools.pl) is for visitors who have signed
//  in, on a server with a sign-in (src/syntax/lps_plus.pl), so `.drl` and
//  `.wording` are added only when the server reports them.
let foreignExts = ['pddl', 'ni'];
let importFormats = [];
const foreignReady = api.api({ operation: 'import_formats' })
  .then((r) => {
    importFormats = [...(r.lps2_formats || []), ...(r.formats || [])];
    for (const f of importFormats) {
      for (const e0 of f.extensions) {
        const e = e0.toLowerCase();
        if (!OWN_EXTS.includes(e) && !foreignExts.includes(e)) foreignExts.push(e);
      }
    }
    const input = document.getElementById('file-input');
    if (input && input.accept) input.accept = Array.from(new Set([...input.accept.split(','), ...foreignExts.map((e) => '.' + e)])).join(',');
  })
  .catch(() => {});
/*  The translators a server may withhold from a request (Deploy as Solidity:
 *  src/syntax/lps_plus.pl says who may use it). Asked once; until the answer
 *  arrives the menu behaves as if they were there, which is what they are on
 *  one's own machine. */
const plus = { solidity: true, solidityWhy: '', hosted: false };
const capabilitiesReady = api.api({ operation: 'capabilities' })
  .then((r) => { plus.solidity = r.solidity !== false; plus.solidityWhy = r.solidity_why || ''; plus.hosted = !!r.hosted; })
  .catch(() => {});
/*  The sign-in corner. One sign-in serves this IDE and Logical English's
 *  editor (lpsPlus's accounts, src/syntax/lps_plus.pl); signing in opens
 *  the translators above, which are free. The server says who is signed
 *  in; a server without sign-in, or the static build, has no /whoami and the
 *  corner stays empty. */
(function signInCorner() {
  const box = document.getElementById('signin');
  if (!box) return;
  const back = encodeURIComponent(location.pathname + location.search);
  fetch('/whoami', { credentials: 'same-origin' })
    .then((r) => (r.ok ? r.json() : null))
    .then((me) => {
      if (!me) return;
      const a = document.createElement('a');
      if (me.loggedIn) {
        const who = document.createElement('span');
        who.textContent = me.email;
        const held = (me.licenses || []).map((l) => `${l.title} (until ${l.expires})`);
        who.title = held.length ? `Licences: ${held.join(', ')}` : 'No licence: the translators and the private examples are not offered.';
        a.href = `/logout?return=${back}`;
        a.textContent = 'Sign out';
        box.replaceChildren(who, ' ', a);
      } else {
        a.href = `/login?return=${back}`;
        a.textContent = 'Sign in';
        a.title = 'Sign in with Google, GitHub or an account we created: the same sign-in as Logical English';
        box.replaceChildren(a);
      }
    })
    .catch(() => {});
})();
const extOf = (name) => { const m = /\.([^.]+)$/.exec(name); return m ? m[1].toLowerCase() : ''; };
const isForeign = (name) => foreignExts.includes(extOf(name));
//  Read as bytes and sent as base64: an archive read as text arrives damaged.
const isBinaryUpload = (name) => ['zip', 'xlsx', 'docx'].includes(extOf(name));
const toBase64 = (buf) => {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};

/*  File ▸ Open's tooltip: what the dialog accepts, as the server reports it. */
function openTip() {
  const own = 'Open files from this computer: LPS programs (.lps, .pl, .P), Logical English programs (.le)';
  const seen = new Set();
  const kinds = [];
  for (const f of importFormats) {
    const exts = f.extensions.map((e) => e.toLowerCase()).filter((e) => !OWN_EXTS.includes(e));
    if (!exts.length) continue;
    const key = `${f.title}|${exts.join(',')}`;
    if (seen.has(key)) continue;
    seen.add(key);
    kinds.push(`${f.title} (${exts.map((e) => '.' + e).join(', ')})`);
  }
  if (!kinds.length) return `${own}. This server converts no other system's files (a PDDL domain with its problem, and an Inform 7 story, arrive converted once the server has reported what it reads).`;
  return `${own}, or a file of another system, converted on opening: ${kinds.join('; ')}. `
    + 'Files that belong together (a PDDL domain and its problem, a .drl and its .wording) are opened together, by selecting them all.';
}

/*  Every file chosen at once. Programs of LPS and LE open as they are; the
 *  others go to the server together, which pairs them the way the example
 *  picker does (a PDDL problem with its domain, a .drl with its .wording)
 *  and returns one program per group. Returns the tabs opened for files that
 *  were not converted, by file name. */
/*  Files of other systems that *some* LPS2 reads — one with Logical
 *  English's importers, for a visitor who may use them — and this one may not.
 *  Opened as text they are a syntax error on line 1 and nothing says why. */
const KNOWN_FOREIGN = {
  drl: 'a Drools rule base', wording: 'the wording file of a Drools rule base',
  sol: 'a Solidity contract', daml: 'a Daml module', l4: 'an L4 contract',
  miniscript: 'a Miniscript policy', lrml: 'a LegalRuleML document', xml: 'an XML document (LegalRuleML, Oracle)',
  blawx: 'a Blawx project', epilog: 'an Epilog rule base', zip: 'a zipped project', xlsx: 'a spreadsheet', docx: 'a Word document',
};

const SLOW_CONVERT = 4;
function estimateConvertSeconds(f) {
  const ext = extOf(f.name);
  const secs = (importFormats || [])
    .filter((x) => (x.extensions || []).map((e) => e.toLowerCase()).includes(ext) && typeof x.fixedSeconds === 'number')
    .map((x) => x.fixedSeconds + (x.secondsPerKB || 0) * f.size / 1024);
  return secs.length ? Math.max(...secs) : 0;
}
const durationText = (secs) => secs < 90 ? `${Math.max(1, Math.round(secs))} seconds` : `${Math.round(secs / 60)} minutes`;
function showConvertProgress(names, estimate, onCancel) {
  document.getElementById('convert-progress')?.remove();
  const elapsed = el('div', { class: 'muted' });
  const button = el('button', { id: 'convert-progress-cancel', text: 'Cancel' });
  const box = el('div', { id: 'convert-progress', class: 'convert-progress' },
    el('div', { text: estimate
      ? `Converting ${names}: this takes about ${durationText(estimate)}. You can cancel it.`
      : `Converting ${names} takes longer than expected. You can cancel it.` }),
    elapsed, button);
  box.style.cssText = 'position:fixed;top:60px;right:16px;max-width:460px;z-index:3001;background:var(--bg-2,#252526);'
    + 'color:inherit;border:1px solid #888;border-radius:6px;padding:10px 12px;font-size:12px;box-shadow:0 2px 8px rgba(0,0,0,.3)';
  button.style.marginTop = '8px';
  button.addEventListener('click', () => { onCancel(); box.remove(); });
  document.body.appendChild(box);
  const started = Date.now();
  const tick = () => {
    if (!box.isConnected) return;
    elapsed.textContent = `Time so far: ${durationText((Date.now() - started) / 1000 + (estimate ? 0 : SLOW_CONVERT))}`;
    setTimeout(tick, 1000);
  };
  tick();
  return box;
}

async function openLocalFiles(files) {
  await foreignReady;
  const opened = new Map();
  const foreign = [];
  const unreadable = [];
  for (const f of files) {
    if (isForeign(f.name)) foreign.push(f);
    else if (KNOWN_FOREIGN[extOf(f.name)]) unreadable.push(f);
    else opened.set(f.name, loadSource(await f.text(), f.name));
  }
  if (unreadable.length) {
    const items = unreadable.map((f) => el('li', { text: `${f.name}: ${KNOWN_FOREIGN[extOf(f.name)]}` }));
    openDialog('This server cannot read these files',
      el('div', { class: 'why' },
        el('ul', {}, ...items),
        el('p', { text: 'Reading them needs a translator that is not available here. The translators of other systems are part of Logical English, which is open source: this server reads these files when it has Logical English beside it. On a server with a sign-in, sign in first; the translators are free. The hosted service at lps2.logicalcontracts.com has them.' }),
        el('p', { class: 'muted', text: 'This server opens LPS programs (.lps, .pl), Logical English documents (.le), PDDL planning problems and Inform 7 stories.' })));
    setStatus(`${unreadable.length} file(s) this server cannot read`, 'has-errors');
  }
  if (!foreign.length) return opened;
  const names = foreign.map((f) => f.name).join(', ');
  setStatus(`converting ${names}…`);
  let r;
  const texts = new Map();
  //  A conversion expected to take more than SLOW_CONVERT seconds shows its
  //  estimate at once, with Cancel; a quicker one shows the box only if it
  //  is still running after SLOW_CONVERT seconds. The estimate is the rates
  //  that import_formats gives (LE2's le_import_time.pl): the slowest
  //  translator for each file's extension.
  const convertId = `cv${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const controller = new AbortController();
  let cancelled = false;
  const estimate = foreign.reduce((sum, f) => sum + estimateConvertSeconds(f), 0);
  const cancel = () => {
    cancelled = true;
    controller.abort();
    api.api({ operation: 'cancel_convert', convertId }).catch(() => {});
    setStatus(`the conversion of ${names} was cancelled`);
  };
  let box = null;
  const timer = estimate > SLOW_CONVERT
    ? (box = showConvertProgress(names, estimate, cancel), null)
    : setTimeout(() => { box = showConvertProgress(names, null, cancel); }, SLOW_CONVERT * 1000);
  try {
    const payload = [];
    for (const f of foreign) {
      if (isBinaryUpload(f.name)) payload.push({ name: f.name, base64: toBase64(await f.arrayBuffer()) });
      else { const text = await f.text(); texts.set(f.name, text); payload.push({ name: f.name, source: text }); }
    }
    r = await api.api({ operation: 'convert', files: payload, convertId }, { signal: controller.signal });
  } catch (e) {
    if (!cancelled) setStatus(`could not convert ${names}: ${e.message}`, 'has-errors');
    return opened;
  } finally {
    if (timer) clearTimeout(timer);
    box?.remove();
  }
  if (cancelled) return opened;
  const said = [];
  for (const p of r.programs || []) {
    if (!p.ok) {
      said.push(p.error);
      continue;
    }
    loadSource(p.source, p.name, { origin: p.origin, original: p.original });
    const n = p.diagnostics?.length || 0;
    said.push(n ? `${p.origin}: ${n} conversion note(s) — see the comments at the top` : `converted ${p.origin}`);
  }
  setStatus(said.join(' · '), (r.programs || []).some((p) => !p.ok) ? 'has-errors' : undefined);
  return opened;
}

async function fileOpen() {
  await foreignReady;
  if (window.showOpenFilePicker) {
    let hs;
    try {
      hs = await window.showOpenFilePicker({
        multiple: true,
        types: [{
          description: 'LPS, Logical English and the files of other systems',
          accept: { 'application/octet-stream': ['.lps', '.pl', '.lpsw', '.le', '.P', ...foreignExts.map((e) => '.' + e)] },
        }],
      });
    } catch { return; }
    const files = [];
    const handles = new Map();
    for (const h of hs) { const f = await h.getFile(); files.push(f); handles.set(f.name, h); }
    const opened = await openLocalFiles(files);
    for (const [name, t] of opened) if (t) { t.handle = handles.get(name); state.fileHandle = t.handle; }
    return;
  }
  $('file-input').click();
}

async function fileSave(saveAs) {
  const text = state.editor.getValue();
  if (!saveAs && state.fileHandle) {
    const w = await state.fileHandle.createWritable();
    await w.write(text); await w.close();
    state.dirty = false; syncToTab(); tabs.renderTabs(); setStatus('saved');
    return;
  }
  if (window.showSaveFilePicker) {
    try {
      const h = await window.showSaveFilePicker({ suggestedName: state.fileName });
      const w = await h.createWritable();
      await w.write(text); await w.close();
      state.fileHandle = h; state.fileName = h.name;
      const t = tabs.activeTab(); if (t) t.name = h.name;
      state.dirty = false; syncToTab(); tabs.renderTabs(); setStatus('saved');
      return;
    } catch { return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  a.download = state.fileName;
  a.click();
}

function copyShareLink() {
  const u = new URL(location.href);
  //  The name goes with the text: the extension is what says whether the
  //  document is Logical English (.le) or the older LPS syntax.
  u.hash = '#p=' + encodeURIComponent(btoa(unescape(encodeURIComponent(state.editor.getValue()))))
    + (state.fileName ? '&n=' + encodeURIComponent(state.fileName) : '');
  navigator.clipboard?.writeText(u.toString());
  setStatus('link copied');
}

/*  The name of the tab a shared link opens. A link made before the name
 *  travelled with the text has none; such a link opened every document as
 *  `shared.lps`, so a Logical English document showed an error on its first
 *  line. Its text then decides: a Logical English document starts by naming
 *  its target language. */
function sharedName(hash, text) {
  const n = /[#&]n=([^&]+)/.exec(hash);
  if (n) {
    try {
      const name = decodeURIComponent(n[1]).split(/[\\/]/).pop();
      if (name) return name;
    } catch { /* a damaged name: fall back to the text */ }
  }
  return tabs.freshName(/^\s*the target language is\b/i.test(text) ? 'le' : 'lps', 'shared');
}

function loadFromHash() {
  const m = /#p=([^&]+)/.exec(location.hash);
  if (!m) return false;
  try {
    const text = decodeURIComponent(escape(atob(decodeURIComponent(m[1]))));
    loadSource(text, sharedName(location.hash, text));
    return true;
  } catch { return false; }
}

function setTheme(t) {
  monaco.editor.setTheme(t);
  store.set('theme', t);
  document.body.dataset.theme = t === 'lps-light' ? 'light' : 'dark';
  //  The 3D pane bakes its labels into canvas textures, so a theme switch has
  //  to redraw the scene or they keep the old ink.
  refreshPane();
}

function setFontSize(n) {
  state.editor.updateOptions({ fontSize: n });
  store.set('fontSize', n);
}

/*  File > New. The Logical English one is an LE program for LPS (the IDE's
 *  kind of .le): small, runnable, and showing each part once. */
const NEW_LPS = 'maxTime(10).\n\n';
const NEW_LE = `the target language is: lps.

the maximum time is 5.

the actions are:
    *a person* enters the room.

the fluents are:
    *a person* is inside.
    the room is closed.

the knowledge base new program includes:

when a person enters the room from a time to a second time
then the person is inside.

% nobody enters the room while it is closed
it must not be true that
    a person enters the room from a time to a second time
    and the room is closed at the time.

scenario one is:
    alice enters the room from 1 to 2.
`;

function buildMenus() {
  const menu = (name, items) => {
    const d = el('div', { class: 'menu' }, el('span', { class: 'menu-title', text: name }));
    const drop = el('div', { class: 'dropdown' });
    //  Every item says what it does in its tooltip (`tip`); an item that
    //  needs something the IDE may not have (`when`: an LE program open,
    //  LE2 reachable) is greyed out, with its tooltip saying why, each time
    //  the menu opens.
    const refresh = [];
    for (const it of items) {
      if (it === '-') { drop.appendChild(el('div', { class: 'sep' })); continue; }
      //  The documents, from the documentation's table of contents
      //  (docs/user/nav.json): those it gives a menu label.
      if (it.docs) {
        const box = el('div', { class: 'docs-items' });
        drop.appendChild(box);
        Promise.all([fetch('/docs/user/nav.json').then((r) => (r.ok ? r.json() : null)), capabilitiesReady]).then(([nav]) => {
          if (!nav) return;
          for (const section of nav.sections) {
            for (const doc of section.items) {
              if (!doc.menu) continue;
              //  A document about the hosted service (its privacy notice)
              //  has no place in the Help menu of a server that is not it.
              if (doc.hosted && !plus.hosted) continue;
              const a = el('a', { class: 'item', href: `/docs/user/${doc.path}`, target: '_blank', rel: 'noopener', text: doc.menu });
              if (doc.menuTip) a.title = doc.menuTip;
              box.appendChild(a);
            }
          }
        }).catch(() => {});
        continue;
      }
      let node;
      //  A label may be a function: an item that reports its own state (✓ …)
      //  re-reads it each time the menu opens, with `when` and for the same
      //  reason.
      const labelOf = () => (typeof it.label === 'function' ? it.label() : it.label);
      if (it.href) {
        node = el('a', { class: 'item', href: it.href, target: '_blank', rel: 'noopener', text: labelOf() });
      } else {
        node = el('div', { class: 'item', text: labelOf(), onclick: () => {
          if (node.classList.contains('disabled')) return;
          it.run(); d.classList.remove('open');
        } });
      }
      if (it.tip) node.title = it.tip;
      if (typeof it.label === 'function') refresh.push(() => { node.textContent = it.label(); });
      if (it.when) refresh.push(() => {
        const why = it.when();          // true, or the reason it does not apply
        node.classList.toggle('disabled', why !== true);
        node.title = why === true ? (it.tip || '') : `${it.tip || ''}\n\n(${why})`;
      });
      drop.appendChild(node);
    }
    d.appendChild(drop);
    d.addEventListener('click', (e) => {
      if (e.target.closest('.dropdown')) return;
      const open = d.classList.contains('open');
      for (const o of document.querySelectorAll('.menu.open')) o.classList.remove('open');
      if (!open) for (const f of refresh) f();
      d.classList.toggle('open', !open);
    });
    return d;
  };
  const activeName = () => tabs.activeTab()?.name || '';
  const isLeTab = () => /\.le$/i.test(activeName());
  const isLpsTab = () => /\.(lps|pl)$/i.test(activeName());
  const leLpsTab = () => {
    if (!isLeTab()) return 'the active file is not a Logical English (.le) program';
    return /the target language is\s*:?\s*lps\b/i.test(state.editor.getValue())
      || 'the program does not declare "the target language is: lps."';
  };
  const needsLe = () => state.leAvailable !== false
    || 'Logical English needs LE2 on this server (LPS_LE2_LIB, LPS_LE2_URL or LPS_LE2_DIR)';
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.menu')) for (const o of document.querySelectorAll('.menu.open')) o.classList.remove('open');
  });

  const ed = () => state.editor;
  $('menubar').replaceChildren(
    menu('File', [
      { label: 'New LPS program (.lps)', run: () => tabs.openTab(NEW_LPS, tabs.freshName('lps')),
        tip: 'A new tab with an empty LPS program in the internal (Prolog-like) syntax' },
      { label: 'New Logical English program (.le)', run: () => tabs.openTab(NEW_LE, tabs.freshName('le')),
        tip: 'A new tab with a small Logical English program for LPS (the target language is: lps): events, fluents, a law and a scenario to start from',
        when: needsLe },
      { label: 'Open…', run: fileOpen,
        get tip() { return openTip(); }, when: () => true },
      { label: 'Open example from server…', run: openExamples,
        tip: 'Pick one of the example programs this server keeps, grouped by folder' },
      '-',
      { label: 'Save', run: () => fileSave(false),
        tip: 'Save the active file: back to the file it was opened from when the browser allows it, otherwise asking where' },
      { label: 'Save As…', run: () => fileSave(true),
        tip: 'Save the active file under a new name' },
      '-',
      { label: 'Save as a readable document…', run: readableDocument,
        tip: 'Make a document of this program for a person to read without the IDE — every statement exactly as written, each sentence linked to where it is defined, with contents and an index of the templates — and open or save it as a web page, a PDF, a Word document or Markdown. An .lps program is first written as Logical English. The comments are left out unless you include them',
        when: needsLe },
      '-',
      { label: 'Close file', run: () => tabs.closeTab(tabs.activeTab()?.id),
        tip: 'Close the active tab (asking first if it has unsaved changes)' },
      '-',
      { label: 'Copy share link', run: copyShareLink,
        tip: 'Copy a link that carries this program\'s text as it is now: following it opens the program in this IDE' },
    ]),
    menu('Edit', [
      { label: 'Undo', run: () => ed().trigger('menu', 'undo'), tip: 'Undo the last change (Ctrl/Cmd+Z)' },
      { label: 'Redo', run: () => ed().trigger('menu', 'redo'), tip: 'Redo the change just undone (Ctrl/Cmd+Shift+Z)' },
      '-',
      { label: 'Find', run: () => ed().trigger('menu', 'actions.find'), tip: 'Find text in the active file (Ctrl/Cmd+F)' },
      { label: 'Replace', run: () => ed().trigger('menu', 'editor.action.startFindReplaceAction'),
        tip: 'Find text and replace it (Ctrl/Cmd+H)' },
      { label: 'Go to line…', run: () => ed().trigger('menu', 'editor.action.gotoLine'),
        tip: 'Move the cursor to a line by its number (Ctrl+G)' },
      '-',
      { label: 'Toggle line comment', run: () => ed().trigger('menu', 'editor.action.commentLine'),
        tip: 'Comment out the selected lines, or uncomment them (Ctrl/Cmd+/)' },
      { label: 'Toggle block comment', run: () => ed().trigger('menu', 'editor.action.blockComment'),
        tip: 'Wrap the selection in a block comment, or unwrap it' },
      '-',
      { label: 'Collapse all clauses', run: foldAllClauses,
        tip: 'Fold every clause to its first line, to see the program\'s outline' },
      { label: 'Expand all', run: () => ed().trigger('menu', 'editor.unfoldAll'), tip: 'Unfold everything folded' },
      '-',
      { label: 'Next problem (F8)', run: () => ed().trigger('menu', 'editor.action.marker.next'),
        tip: 'Go to the next error or warning the checker found in the file' },
      '-',
      { label: 'Insert a construct…', run: showSnippets,
        tip: 'Insert a ready-made piece of program (a reactive rule, a causal law, a constraint…) at the cursor' },
      { label: 'Say it in English…', run: englishToLe,
        tip: 'Write a sentence in plain English and have an LLM turn it into Logical English with the document\'s own templates, checked against the program: it is shown for you to copy, never inserted',
        when: () => (isLeTab() || 'the active file is not a Logical English (.le) document') === true ? needsLe() : 'the active file is not a Logical English (.le) document' },
    ]),
    menu('View', [
      { label: 'The original this was converted from', run: showOriginal,
        tip: 'Show the file this program was converted from (a Solidity contract, a Drools or PDDL file…): the one opened in this session, or the sources folder beside a program opened from the server' },
      { label: 'Legal view: who may do what (Logical English)', run: showLegalView,
        tip: 'The legal view of this Logical English LPS program, computed from it and from its run: who may do what, when, and with which effect — each action\'s integrity constraints as one permission rule, each causal law as an effect, a scenario with the state before each call of the program\'s scenario. It is an ordinary Logical English program: its queries are answered in the Logical English editor.',
        when: () => {
          const w = leLpsTab(); if (w !== true) return w;
          //  A view is about who may perform the actions. A document whose
          //  happenings are all events (the L4 twins: a party's acts arrive
          //  on a day, nobody performs them) has nobody to permit, and its
          //  view was a comment saying so. Say it here instead.
          if (state.profile && !(state.profile.actions || []).length) {
            return 'this document declares no actions: its events happen, nobody performs them, so there is nobody to permit (declare what an agent does under "the actions are:")';
          }
          return needsLe();
        } },
      { label: 'Compare with the previous run', run: showRunDiff,
        tip: 'Show what each cycle changed (fluents initiated, terminated, updated) in this run and in the previous one, side by side' },
      { label: () => (splitScenes() ? '✓ Split the run into scenes' : 'Split the run into scenes'),
        run: () => setSplitScenes(!splitScenes()),
        tip: 'Draw the run in the 2D and 3D panes as a strip of scenes — one picture per moment at which the picture changes, with what moved the story on between them — instead of a single scene to scrub through' },
      '-',
      { label: 'Documentation beside the editor', run: toggleDocPane,
        tip: 'Open or close the documentation pane to the right of the editor' },
      '-',
      { label: 'Assistant panel', run: () => toggleDock('assistant'),
        tip: 'Open or close the assistant: ask an LLM about the program, or to change it' },
      { label: 'Live execution panel', run: () => toggleDock('live'),
        tip: 'Open or close the live panel: run the program cycle by cycle and inject events while it runs' },
      { label: 'Play panel (interactive fiction)', run: () => toggleDock('play'),
        tip: 'Open or close the play panel: play a program written as an interactive story by typing commands' },
    ]),
    menu('Misc', [
      { label: 'Theme: dark', run: () => setTheme('lps-dark'), tip: 'Light text on a dark background' },
      { label: 'Theme: light', run: () => setTheme('lps-light'), tip: 'Dark text on a light background' },
      { label: 'Theme: high contrast', run: () => setTheme('lps-hc'), tip: 'Maximum contrast, for low vision or bright rooms' },
      '-',
      { label: 'Font: small', run: () => setFontSize(11), tip: 'The editor\'s text at 11 pixels' },
      { label: 'Font: medium', run: () => setFontSize(13), tip: 'The editor\'s text at 13 pixels' },
      { label: 'Font: large', run: () => setFontSize(16), tip: 'The editor\'s text at 16 pixels' },
      '-',
      { label: 'API keys, models & Assistant settings…', run: () => window.dispatchEvent(new Event('lps-open-settings')),
        tip: 'The LLM providers\' API keys and the models the assistant and "Say it in English" use (kept in this browser)' },
      { label: 'Server token…', run: () => openTokenDialog(),
        tip: 'The token this server asks for (LPS_TOKEN), when it was started with one' },
      '-',
      { label: 'Deploy as WASM…', run: () => window.dispatchEvent(new Event('lps-deploy-wasm')),
        tip: 'Bundle the program with SWI-Prolog\'s WebAssembly runtime into a page that runs it in a browser, without this server' },
      { label: 'Deploy as Solidity…', run: () => window.dispatchEvent(new Event('lps-deploy-solidity')),
        tip: 'Check whether the program can be written as a Solidity smart contract (and say why not if it cannot); if it can, show the contract to copy and open it in the Remix online IDE',
        when: () => plus.solidity || plus.solidityWhy || 'this server has no Solidity translator' },
      { label: 'Convert to Logical English…', run: convertToLe,
        tip: 'Write this LPS program as a Logical English document — the same program in sentences — in a new tab named after it, with the .le ending. Anything the conversion could not carry over is listed first',
        when: () => (isLpsTab() || 'the active file is not an LPS program (.lps)') === true ? needsLe() : 'the active file is not an LPS program (.lps)' },
      { label: 'Export to another system…', run: () => window.dispatchEvent(new Event('lps-export')),
        when: () => {
          if (!isLeTab()) return 'the active file is not a Logical English (.le) document';
          const t = tabs.activeTab();
          if (t && Array.isArray(t.exportFormats) && !t.exportFormats.length) return 'no exporter of the Logical English installation can write this document in another system\'s format';
          return needsLe();
        },
        tip: 'Write this Logical English document in another system\'s format with an exporter of the Logical English installation (a Miniscript policy, LegalRuleML, Daml…): shown to copy or save, with a link to a public sandbox where there is one',
        when: () => (isLeTab() || 'the active file is not a Logical English (.le) document') === true ? needsLe() : 'the active file is not a Logical English (.le) document' },
    ]),
    menu('Help', [
      { label: 'All the examples (the start page)', href: '/', tip: 'The start page, with every example program this server keeps' },
      { label: 'Keyboard shortcuts…', run: showShortcuts, tip: 'The keys the editor responds to' },
      '-',
      { docs: true },
      { label: 'Search the documentation…', href: '/docs/search',
        tip: 'Search the text of every document of this documentation (words that must all occur, or a phrase in quotes); right-click in the program for the documentation about what is under the cursor' },
      '-',
      { label: 'About the icons, fills and objects…', run: showIcons, tip: 'What a picture can be made of: the icons, the fills for a surface and the 3D objects, searchable by name or meaning' },
      { label: 'About LPS2…', run: showAbout, tip: 'What LPS2 is, where the language comes from, the licences of the libraries it uses, and the build' },
    ]),
  );
}

/*  "Collapse all" used to call `editor.foldAll`, which folds Monaco's own
 *  ranges — and Monaco's ranges come from indentation, which a Prolog file
 *  mostly does not have. So it appeared to do nothing. Folding *clauses* is
 *  what was meant: fold every region that starts on a clause head. */
function foldAllClauses() {
  const ed = state.editor, model = ed.getModel();
  const lines = [];
  const head = /^[a-z'][^%]*?(\(|\s)/;
  const text = model.getLinesContent();
  text.forEach((l, i) => {
    if (!head.test(l)) return;
    //  A clause worth folding spans more than one line.
    let j = i;
    while (j < text.length && !/\.\s*(%.*)?$/.test(text[j])) j++;
    if (j > i) lines.push(i + 1);
  });
  if (!lines.length) { ed.trigger('menu', 'editor.foldAll'); setStatus('nothing multi-line to fold'); return; }
  ed.trigger('lps', 'editor.fold', { selectionLines: lines });
  setStatus(`folded ${lines.length} clause(s)`);
}

/*  The rule forms, as a palette. The syntax is the first barrier — a reader who
 *  knows what they want to say still has to remember whether it is `initiates`
 *  or `initiate` — and completion only helps if you already know the word. */
const CONSTRUCTS = [
  ['a reactive rule', 'if   Condition at T\nthen action from T to T2.'],
  ['a causal law (initiates)', 'event initiates fluent.'],
  ['a causal law (terminates)', 'event terminates fluent.'],
  ['a causal law (updates)', 'event updates Old to New in fluent(Old).'],
  ['a constraint', 'false condition1 at T, condition2 at T.'],
  ['declarations', 'fluents f(_).\nevents  e(_).\nactions a(_).'],
  ['the initial state', 'initially f(a), f(b).'],
  ['an observation', 'observe e(x) from 1 to 2.'],
  ['a goal to plan for', 'achieve f(a), f(b).'],
  ['an intensional fluent', 'derived(X) at T if base(X) at T.'],
  ['a composite event', 'together(X) from T1 to T2 if first(X) from T1 to T, second(X) from T to T2.'],
  ['a 2D drawing rule', 'display(fluent(X),\n\t[type:circle, point:[X, 0], radius:20, fillColor:green]).'],
  ['a 3D drawing rule', 'display3d(fluent(X),\n\t[type:box, position:[X, 0, 0], size:[1,1,1], color:green]).'],
  ['the planning directive', ':- lps_engine(planning, [search(auto), horizon(12), max_concurrency(1)]).'],
];

function showSnippets() {
  const list = el('div', { class: 'list' }, ...CONSTRUCTS.map(([label, text]) => {
    const row = el('div', { class: 'row' },
      el('span', { class: 'ex-name', text: label }),
      el('code', { class: 'ex-title', text: text.split('\n')[0] }));
    row.addEventListener('click', () => {
      const ed2 = state.editor, pos = ed2.getPosition();
      ed2.executeEdits('snippet', [{
        range: { startLineNumber: pos.lineNumber, startColumn: pos.column, endLineNumber: pos.lineNumber, endColumn: pos.column },
        text: text + '\n',
      }]);
      closeDialog(); ed2.focus();
    });
    return row;
  }));
  openDialog('Insert a construct', list);
}

/*  The file this buffer was converted from. A `.pddl` opens as LPS, and the
 *  first question anyone has about a translation is what the original said. */
function showOriginal() {
  const t = tabs.activeTab();
  if (!t?.original) {
    setStatus(t?.origin ? 'the original was not kept for this file' : 'this file was not converted from anything');
    return;
  }
  openOriginalWindow(t.origin, t.name, t.original);
}

/*  In a window of its own, beside the program rather than over it: the
 *  original and its translation are read side by side, and a modal dialog
 *  hid the very file it was being compared with. The title names the file it
 *  became, since several originals may be open at once. */
function openOriginalWindow(origin, name, text) {
  const title = `Original that was converted into ${name}`;
  const w = window.open('', '_blank', 'width=820,height=900');
  if (!w) {
    //  A blocked popup still shows the original, as before.
    openDialog(`${origin} — ${title}`, el('pre', { class: 'internal', text }));
    return;
  }
  const d = w.document;
  d.title = title;
  const style = d.createElement('style');
  style.textContent = ':root { color-scheme: light dark; } body { margin: 0; font: 13px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }'
    + ' header { padding: 10px 16px; border-bottom: 1px solid rgba(127,127,127,.3); }'
    + ' header b { font-weight: 600; } header span { opacity: .65; }'
    + ' pre { margin: 0; padding: 12px 16px; font: 12px/1.4 ui-monospace, Menlo, monospace; white-space: pre; }';
  d.head.appendChild(style);
  const header = d.createElement('header');
  const b = d.createElement('b');
  b.textContent = title;
  const s = d.createElement('span');
  s.textContent = ` — ${origin}`;
  header.append(b, s);
  const pre = d.createElement('pre');
  pre.textContent = text;
  d.body.replaceChildren(header, pre);
}

/*  The legal view of a Logical English LPS document (LE2's le_lps_legal.pl):
 *  each action's integrity constraints as one permission rule, each causal
 *  law as an effect — a timeless LE program, opened in a tab of its own. Its
 *  queries are answered by LE2's editor, not by this engine, so the status
 *  line says where to run them. */
async function showLegalView() {
  const t = tabs.activeTab();
  if (!t || !/\.le$/i.test(t.name || '')) {
    setStatus('the legal view is drawn from a Logical English LPS document (.le)');
    return;
  }
  setStatus('drawing the legal view…');
  try {
    const r = await api.api({ operation: 'le_legal_view', source: state.editor.getValue(), name: t.name });
    if (!r.ok) { setStatus(r.error || r.message || 'no legal view'); return; }
    const stem = (t.name || 'program.le').replace(/\.le$/i, '');
    const v = loadSource(r.source, `${stem}_legal_view.le`);
    if (v) v.legalView = true;
    setStatus('the legal view is an ordinary Logical English program: run its queries in the Logical English editor');
  } catch (e) {
    setStatus(`no legal view: ${e.message}`);
  }
}

/*  File > Save as a readable document (operation readable_document, LE2's
 *  le_readable.pl). A PDF is the web page printed by the browser: it opens
 *  in a new tab with the print dialog. */
async function readableDocument() {
  const t = tabs.activeTab();
  if (!t) return;
  const sel = (opts) => el('select', {}, ...opts.map(([v, txt]) => el('option', { value: v, text: txt })));
  const format = sel([['html', 'Web page (HTML)'], ['pdf', 'PDF (printed from the browser)'],
                      ['docx', 'Word (.docx)'], ['md', 'Markdown']]);
  const style = sel([['plain', 'Plain'], ['compact', 'Compact'], ['legal', 'Legal'],
                     ['cute', 'Colourful'], ['editor', 'Editor colours']]);
  const comments = el('input', { type: 'checkbox' });
  const status = el('p', { class: 'empty', text: '' });
  const row = (label, control, extra) => el('label', { style: 'display:flex;gap:8px;align-items:center;margin:6px 0' },
    el('span', { text: label, style: 'min-width:7em' }), control, ...(extra ? [extra] : []));
  const body = el('div', { class: 'readable' },
    el('p', { text: 'A document of the program for a person to read without the IDE: every statement exactly as written, with contents, links from each sentence to where it is defined, and an index of the templates.' }),
    row('Format', format), row('Style', style),
    row('Comments', comments, document.createTextNode(' Include the comments of the program')),
    el('p', { class: 'empty', text: 'The comments are the author\'s notes and can be private, so they are left out unless you include them. A comment that starts with Copyright, Licence or Disclaimer is a notice: it is always kept, at the start of the document.' }),
    status);
  const make = async () => {
    status.textContent = 'making the document…';
    //  A long program takes some seconds: a wait cursor, and no second
    //  request while the first runs.
    const busy = (on) => {
      for (const x of [document.body, body]) x.style.cursor = on ? 'wait' : '';
      for (const b of [open, save, link]) b.disabled = on;
      if (!on) sync();
    };
    busy(true);
    let r;
    try {
      r = await api.api({ operation: 'readable_document', source: state.editor.getValue(), name: t.name,
                          format: format.value, style: style.value, comments: comments.checked,
                          linkBase: window.LPS_WASM ? null : location.origin });
    } catch (e) {
      status.textContent = e.message || 'The server did not answer, so the document was not made. Try again.';
      return null;
    } finally { busy(false); }
    status.textContent = '';
    let blob;
    if (r.encoding === 'base64') {
      const bin = atob(r.content);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      blob = new Blob([bytes], { type: r.mime });
    } else blob = new Blob([r.content], { type: r.mime });
    return { blob, fileName: r.fileName || 'program.html' };
  };
  const open = el('button', { class: 'primary', text: 'Open', title: 'Open the document in a new tab of the browser' });
  const save = el('button', { text: 'Save…', title: 'Save the document as a file on your computer' });
  //  Copy link: the address of the document on this server's /readable/
  //  route, which makes it for signed-in visitors only and sends anybody else
  //  to sign in first. Only an example of the server has one, and the link
  //  shows the server's copy, not the text in the editor.
  const link = el('button', { text: 'Copy link' });
  link.addEventListener('click', async () => {
    const q = new URLSearchParams({ format: format.value });
    if (format.value === 'html' || format.value === 'pdf') q.set('style', style.value);
    if (comments.checked) q.set('comments', 'true');
    const url = `${location.origin}/readable/${encodeURI(t.example)}?${q.toString()}`;
    let copied = true;
    try { await navigator.clipboard.writeText(url); } catch { copied = false; }
    status.textContent = (copied ? 'Link copied. ' : `${url} — `)
      + 'The link opens the document only for people who are signed in to this server; anybody else is asked to sign in first.'
      + (t.dirty ? ' It shows the program as the server keeps it, without your unsaved changes.' : '');
  });
  const sync = () => {
    const web = format.value === 'html' || format.value === 'pdf';
    style.disabled = !web; open.disabled = !web; save.disabled = format.value === 'pdf';
    link.disabled = !!window.LPS_WASM || !t.example;
    link.title = window.LPS_WASM
      ? 'This version of the IDE runs in the browser and has no server, so a document has no address to share.'
      : !t.example
      ? 'Only a program that the server keeps has a link: open the program from the server\'s examples.'
      : 'Copy the address of this document, to send to somebody. It opens only for people who are signed in to this server.';
    status.textContent = format.value === 'pdf' ? 'The document opens in a new tab with the print dialog: choose "Save as PDF" there.' : '';
  };
  format.addEventListener('change', sync);
  open.addEventListener('click', async () => {
    const w = window.open('', '_blank');
    const r = await make();
    if (!r) { w?.close(); return; }
    const url = URL.createObjectURL(r.blob);
    if (w) w.location.href = url; else window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    closeDialog();
  });
  save.addEventListener('click', async () => {
    const r = await make();
    if (!r) return;
    const a = el('a', { href: URL.createObjectURL(r.blob) });
    a.download = r.fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    closeDialog();
  });
  openDialog('Save as a readable document', body,
             [link, open, save, el('button', { text: 'Cancel', onclick: closeDialog })]);
  sync();
}

/*  Two runs of the same file, side by side. Change one rule and the question is
 *  what that changed; without this the only way to answer it is to remember. */
async function showRunDiff() {
  const t = tabs.activeTab();
  if (!t?.prevRun || !t?.thisRun) { setStatus('run this file twice to compare'); return; }
  const body = el('div', { class: 'rundiff' }, el('p', { class: 'empty', text: 'reading both traces…' }));
  openDialog('This run against the previous one', body);
  const read = async (r) => {
    const out = [];
    for (let c = 1; c <= r.cycle; c++) {
      try {
        const ch = await api.changes(r.session, c);
        const bits = [...(ch.initiated || []).map((x) => '+' + x.fluent),
          ...(ch.terminated || []).map((x) => '-' + x.fluent),
          ...(ch.updated || []).map((x) => '~' + x.fluent)];
        out.push(`${c}: ${bits.join(' ') || '—'}`);
      } catch { out.push(`${c}: (gone)`); }
    }
    return out;
  };
  const [a, b] = await Promise.all([read(t.prevRun), read(t.thisRun)]);
  const rows = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const same = a[i] === b[i];
    rows.push(el('div', { class: 'diffrow' + (same ? '' : ' differs') },
      el('code', { text: a[i] || '' }), el('code', { text: b[i] || '' })));
  }
  body.replaceChildren(
    el('div', { class: 'diffrow head' },
      el('b', { text: `previous — ${t.prevRun.status} after ${t.prevRun.cycle}` }),
      el('b', { text: `this run — ${t.thisRun.status} after ${t.thisRun.cycle}` })),
    ...rows);
}

/*  The documents open in a new tab, which loses the workspace. This docks one
 *  beside the editor instead — the same page, in an iframe, so there is one
 *  renderer and no second copy of the markdown. */
function toggleDocPane() {
  let f = document.getElementById('docpane');
  if (f) { f.remove(); window.dispatchEvent(new Event('lps-dock')); return; }
  f = el('iframe', { id: 'docpane', src: '/docs/user/guide/ide', title: 'documentation' });
  document.getElementById('right').appendChild(f);
  window.dispatchEvent(new Event('lps-dock'));
}

const SHORTCUTS = [
  ['Ctrl/Cmd + Enter', 'run the program'],
  ['Ctrl/Cmd + .', 'run one more cycle'],
  ['← →', 'previous / next cycle'],
  ['Home / End', 'first / last cycle'],
  ['space', 'play or pause the cycles'],
  ['F8', 'next problem'],
  ['Ctrl/Cmd + F', 'find'],
  ['Ctrl/Cmd + H', 'replace'],
  ['Ctrl/Cmd + F12', 'show definition'],
  ['right-click in a pane', 'why did this happen?'],
  ['right-click in the editor', 'the LPS actions: run, internal syntax, why, observe'],
  ['double-click a scene', 'fit it to the pane'],
  ['Esc', 'close a dialog'],
];

function showShortcuts() {
  openDialog('Keyboard shortcuts',
    el('table', { class: 'changes' }, el('tbody', {},
      ...SHORTCUTS.map(([k, what]) => el('tr', {},
        el('td', {}, el('code', { text: k })), el('td', { text: what }))))));
}

/*  English in, Logical English out — LE2's `nl_to_le`, which asks a model for a
 *  fragment and then verifies it against this program before offering it.
 *
 *  Shown, never inserted: a mistranslated sentence is a sentence the author did
 *  not write, and the point of Logical English is that what is written is what
 *  is meant. */
async function englishToLe() {
  /*  Both refusals used to be a line in the status bar, which from a menu item
   *  reads as the item doing nothing: the bar is one line at the foot of the
   *  window, nowhere near the click, and the file it refuses is nearly always
   *  an ordinary `.lps` one, since Logical English documents live in LE2. Say
   *  it where every other menu item's answer appears. */
  if (tabs.syntaxOf(state.fileName) !== 'le') {
    openDialog('Say it in English',
      el('div', { class: 'why' },
        el('p', { text: `This translates a sentence into Logical English, using only the `
          + `templates a Logical English document declares — and ${state.fileName} is an LPS `
          + `program, which declares none.` }),
        el('p', { class: 'muted', text: 'Open a ".le" document, or save this one under that '
          + 'extension, and the item works on it.' })));
    return;
  }
  const le = await checkLeAvailable();
  if (!le.available) {
    openDialog('Say it in English',
      el('div', { class: 'why' },
        el('p', { text: le.message || 'Logical English needs LE2 loaded into this server.' }),
        el('p', { class: 'muted', text: 'Start it with LPS_LE2_LIB pointing at an LE2 checkout.' })));
    return;
  }
  const input = el('input', { class: 'filter', placeholder: 'e.g. the wolf is at the north bank' });
  const kind = el('select', {},
    el('option', { value: 'facts', text: 'facts, for a scenario' }),
    el('option', { value: 'query', text: 'a query' }));
  const out = el('div', { class: 'why-answer' });
  //  The translation is a language model's: with no key, from the server's
  //  environment or this browser, Translate can only fail. Say so first, as
  //  the assistant panel does, with the button that sets one.
  let noKey = null;
  try {
    const m = await api.api({ operation: 'assistant_models', api_keys: JSON.parse(localStorage.getItem('lps.keys') || '{}') });
    if (!(m.models || []).length) {
      noKey = el('p', { class: 'muted' },
        el('span', { text: 'This needs a key from an LLM provider, and none is set. ' }),
        el('button', { text: 'Set one', onclick: () => { closeDialog(); window.dispatchEvent(new Event('lps-open-settings')); } }));
    }
  } catch { /* the server will say */ }
  const go = async () => {
    const t = input.value.trim();
    if (!t) return;
    out.replaceChildren(el('p', { class: 'empty', text: 'asking, and checking the answer against this program…' }));
    try {
      const r = await api.api({
        operation: 'le_nl', sentence: t, source: state.editor.getValue(),
        kind: kind.value,
        model: document.getElementById('assistant-model')?.value || null,
        api_keys: JSON.parse(localStorage.getItem('lps.keys') || '{}'),
      });
      if (!r.ok) { out.replaceChildren(el('p', { class: 'empty', text: r.error || 'no answer' })); return; }
      const insert = el('button', { class: 'primary', text: 'Insert at the cursor' });
      insert.addEventListener('click', () => {
        const ed = state.editor, pos = ed.getPosition();
        ed.executeEdits('le-nl', [{
          range: { startLineNumber: pos.lineNumber, startColumn: pos.column,
            endLineNumber: pos.lineNumber, endColumn: pos.column },
          text: r.le,
        }]);
        closeDialog(); ed.focus();
      });
      out.replaceChildren(
        el('pre', { class: 'internal', text: r.le }),
        (r.issues || []).length
          ? el('p', { class: 'muted', text: `${r.issues.length} issue(s) the check could not clear — read it before inserting` })
          : el('p', { class: 'muted', text: 'verified against this program: no new issues' }),
        insert);
    } catch (e) { out.replaceChildren(el('p', { class: 'empty', text: e.message })); }
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  openDialog('Say it in English',
    el('div', { class: 'why' },
      noKey,
      el('div', { class: 'why-notrow' }, kind, input,
        el('button', { text: 'Translate', onclick: go })),
      out,
      el('p', { class: 'muted why-forms', text: 'LE2 turns the sentence into Logical English using only the templates this document declares, then checks the result against the program and refines it. Nothing is inserted until you say so.' })));
  input.focus();
}

/*  The token dialog, which is also the recovery path.
 *
 *  A deployment started with `LPS_TOKEN` refuses every operation, so without
 *  this the IDE is a text editor that cannot compile, list an example or run
 *  anything — and says nothing about why. `onSaved` is what the caller wanted
 *  to do; it runs again once there is a token to do it with. */
function openTokenDialog(why, onSaved) {
  const inp = el('input', { type: 'password', value: api.getToken(), placeholder: 'LPS_TOKEN' });
  const save = () => {
    api.setToken(inp.value.trim());
    closeDialog();
    if (onSaved) onSaved();
  };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
  openDialog('Server token',
    el('div', {},
      el('p', { text: why || 'Required when the server was started with LPS_TOKEN set.' }),
      inp,
      el('p', { class: 'muted', text: 'It is kept in this browser. A link can carry it as ?token=… — '
        + 'the IDE stores that and takes it back out of the address bar.' })),
    [
      el('button', { text: 'Cancel', onclick: closeDialog }),
      el('button', { class: 'primary', text: 'Save', onclick: save }),
    ]);
  setTimeout(() => inp.focus(), 50);
}

/*  Every path that talks to the server funnels its failures through here, so
 *  "unauthorised" is answered with the dialog that fixes it rather than with a
 *  status line nobody reads or, worse, silence. */
function reportApiError(e, what, retry) {
  if (e && e.unauthorised) {
    setStatus('this server needs a token');
    openTokenDialog(`This server was started with LPS_TOKEN set, so ${what} was refused. `
      + 'Paste the token to continue.', retry);
    return true;
  }
  setStatus(`${what} failed: ${e.message}`);
  return false;
}

/*  The index is *bundled*, not fetched: ui/fetch-icons.mjs generates
 *  src/generated/icon-index.js at build time and the icon files are served
 *  beside it. An earlier version of this dialog fetched
 *  `/assets/icons/manifest.json`, which is not a route — the 404 body parsed
 *  as JSON, `m.icons` was undefined, and it reported a library of nought. */
function showIcons() {
  const filter = el('input', { class: 'filter', placeholder: 'filter by name or meaning…' });
  const list = el('div', { class: 'iconlist' });
  const draw = () => {
    const f = filter.value.trim().toLowerCase();
    const shown = ICONS.filter((i) => !f || i.name.includes(f)
      || (i.desc || '').toLowerCase().includes(f)
      || (i.concepts || []).some((c) => c.includes(f)));
    list.replaceChildren(...shown.map((i) => el('span', {
      class: 'icontag', title: `${i.desc || i.name}  ·  ${i.set}`,
    },
    el('img', { src: iconUrl(i.name), alt: i.name, loading: 'lazy' }),
    el('code', { text: i.name }))));
    count.textContent = `${shown.length} of ${ICONS.length}`;
  };
  const count = el('span', { class: 'muted' });
  filter.addEventListener('input', draw);

  openDialog('What a picture can be made of: icons, fills and objects',
    el('div', { class: 'about' },
      el('p', {}, el('span', { text: 'A ' }), el('b', { text: `${ICONS.length}-icon library` }),
        el('span', { text: ' is checked into this repository and served from this server, so a deployment with no internet still animates. Reach one from a program with ' }),
        el('code', { text: '[type:raster, icon:NAME]' }), el('span', { text: '.' })),
      el('p', { class: 'muted', text: 'The set was chosen by a functor census over the corpus — finance and contracts, legal and governance, puzzles and games, places and motion — so the names are the words a fluent or an action is likely to be called.' }),
      el('h4', { text: 'Where they come from' }),
      el('ul', {}, ...Object.entries(ICON_LICENSES).map(([k, v]) =>
        el('li', {}, el('b', { text: k }), el('span', { text: ` — ${v.license}, ${v.attribution}` })))),
      el('h4', {}, el('span', { text: 'The names ' }), count),
      filter, list,
      /*  The other two libraries a scene draws from. They are here rather
       *  than in dialogs of their own because a reader looking for "what can
       *  a picture be made of" is looking for one list, and because both
       *  answer the same question the icons do: what do I name in a
       *  display clause to get a thing that looks like the thing. */
      el('h4', { text: `Fills for a surface (${FILLS.length})` }),
      el('p', { class: 'muted' },
        el('span', { text: 'A fill says what a surface is LIKE where an icon says what a thing IS. Name one with ' }),
        el('code', { text: 'pattern:NAME' }),
        el('span', { text: ' on any shape, in two dimensions or three — it takes the shape\'s own colour, so it never fights the palette. These are drawn by this repository: no licence, no attribution, no network.' })),
      el('div', { class: 'iconlist' }, ...FILLS.map((f) => el('span', {
        class: 'icontag', title: `${f.desc}  ·  ${(f.concepts || []).join(', ')}`,
      },
      el('img', { src: patternUrl(f.name, '#cfd6e4', '#2a2f3a'), alt: f.name, loading: 'lazy' }),
      el('code', { text: f.name })))),
      el('h4', { text: `Objects for a 3D scene (${OBJECTS.length})` }),
      el('p', { class: 'muted' },
        el('span', { text: 'Named objects a 3D scene can put on its floor: ' }),
        el('code', { text: '[type:model, model:NAME]' }),
        el('span', { text: ', or ' }), el('code', { text: 'model:NAME' }),
        el('span', { text: ' on a member of a plan. Each is built from primitives in the object\'s own colour, so it loads instantly and cannot rot. (The CC0 mesh libraries — Kenney, Quaternius, Poly Pizza — are the alternative if photoreal objects are ever wanted.)' })),
      el('div', { class: 'objlist' }, ...OBJECTS.map((m) => el('span', {
        class: 'objtag', title: `${m.desc}  ·  ${(m.concepts || []).join(', ')}`,
      }, el('code', { text: m.name }))))));
  draw();
}

function showAbout() {
  const link = (href, text) => el('a', { href, target: '_blank', rel: 'noopener', text });
  openDialog('LPS2', el('div', { class: 'about' },
    el('p', { text: 'A reimplementation of the LPS engine in SWI-Prolog, held to LPS1’s own corpus trace-for-trace.' }),
    //  Where the language came from, and who is behind it. A reimplementation
    //  should say what it is a reimplementation *of*.
    el('p', {},
      el('span', { text: 'The language is Kowalski and Sadri’s: ' }),
      link('http://lps.doc.ic.ac.uk', 'lps.doc.ic.ac.uk'),
      el('span', { text: ' at Imperial College. LPS is developed commercially by ' }),
      link('https://logicalcontracts.com', 'Logical Contracts'),
      el('span', { text: '.' })),
    el('p', {}, el('span', { text: 'Monaco, Konva, three.js and dagre are MIT. Icon licences are in ' }),
      el('b', { text: 'Help ▸ About the icons, fills and objects' }), el('span', { text: '.' })),
    el('p', { class: 'muted', text: 'Build ' + (window.LPS_BUILD || 'dev') })));
}

/* ---- splitters ----------------------------------------------------------- */

function makeSplitter() {
  const sp = $('splitter'), root = $('workbench');
  let drag = null;
  const setPct = (pct) => {
    const p = Math.max(15, Math.min(85, pct));
    root.style.gridTemplateColumns = `${p}% 6px 1fr`;
    store.set('split', p);
  };
  setPct(store.get('split', 50));
  sp.addEventListener('pointerdown', (e) => {
    drag = true; sp.setPointerCapture(e.pointerId); document.body.classList.add('dragging');
  });
  sp.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const r = root.getBoundingClientRect();
    setPct(((e.clientX - r.left) / r.width) * 100);
  });
  const stop = (e) => {
    if (!drag) return;
    drag = false; document.body.classList.remove('dragging');
    try { sp.releasePointerCapture(e.pointerId); } catch { /* gone */ }
  };
  sp.addEventListener('pointerup', stop);
  sp.addEventListener('pointercancel', stop);
  sp.addEventListener('dblclick', () => setPct(50));
}

/*  Open or close one of the two docks. There are three ways in — View ▸ …panel,
 *  the Live button in the bar, and a panel's own × — and they are all this:
 *  flip `collapsed`, then let `makeDockSplitters` re-lay the column out. */
export function toggleDock(which) {
  $(which).classList.toggle('collapsed');
  window.dispatchEvent(new Event('lps-dock'));
}

/*  The left column is a grid of [tabs, editor, grip, assistant, grip, live].
 *  Both docks are resizable, and remember their height — an assistant you have
 *  to scroll to read is an assistant you stop reading.
 *
 *  A closed dock now leaves nothing behind: no toolbar, no title, and no grip
 *  either. Its row and its grip's row both go to zero, so the editor has the
 *  whole column, and the only trace of the panel is its item in View, or the
 *  lit or unlit Live button. */
function makeDockSplitters() {
  const left = $('left');
  const sizes = { assistant: store.get('h.assistant', 220), live: store.get('h.live', 220),
                  play: store.get('h.play', 260) };
  const apply = () => {
    const open = { assistant: !$('assistant').classList.contains('collapsed'),
                   live: !$('live').classList.contains('collapsed'),
                   play: !$('play').classList.contains('collapsed') };
    const a = open.assistant ? sizes.assistant : 0;
    const l = open.live ? sizes.live : 0;
    const p = open.play ? sizes.play : 0;
    left.style.gridTemplateRows =
      `auto 1fr ${a ? '4px' : '0px'} ${a}px ${l ? '4px' : '0px'} ${l}px ${p ? '4px' : '0px'} ${p}px`;
    //  A panel that has a button in the top bar — Live and Play do, the
    //  assistant is reached from View — shows there whether it is open.
    for (const which of ['assistant', 'live', 'play']) {
      const b = $(which + '-toggle');
      if (b) b.setAttribute('aria-pressed', open[which] ? 'true' : 'false');
    }
  };
  apply();
  window.addEventListener('lps-dock', apply);
  for (const which of ['assistant', 'live', 'play']) {
    const grip = $('hsplit-' + which);
    let from = null;
    grip.addEventListener('pointerdown', (e) => {
      if ($(which).classList.contains('collapsed')) return;
      from = { y: e.clientY, h: sizes[which] };
      grip.setPointerCapture(e.pointerId); document.body.classList.add('dragging');
    });
    grip.addEventListener('pointermove', (e) => {
      if (!from) return;
      sizes[which] = Math.max(80, Math.min(window.innerHeight - 220, from.h + (from.y - e.clientY)));
      store.set('h.' + which, sizes[which]);
      apply();
    });
    const stop = (e) => {
      if (!from) return;
      from = null; document.body.classList.remove('dragging');
      try { grip.releasePointerCapture(e.pointerId); } catch { /* gone */ }
    };
    grip.addEventListener('pointerup', stop);
    grip.addEventListener('pointercancel', stop);
  }
}

/* ---- status -------------------------------------------------------------- */

export function setStatus(msg, cls) {
  const s = $('status');
  s.textContent = msg;
  s.title = (state.planTip && msg === state.lastRun) ? state.planTip : '';
  s.classList.remove('has-errors', 'has-warnings');
  if (cls) s.classList.add(cls);
}

/* ---- boot ---------------------------------------------------------------- */

async function boot() {
  //  An old copy of the page with this script: the page is loaded again (build-check.js).
  if (!pageIsOfThisBuild()) return;
  /*  First of all, and not waited for: the status call tells api.js which
   *  origin the server answers from, and a page on another one moves there
   *  (api.js). Asking now rather than where its answer is read, below, means
   *  the move happens before much has been built on the wrong origin — and
   *  the editor still appears at once if the server is slow to answer. */
  api.serverStatus();

  makeEditor();
  buildMenus();
  makeSplitter();
  makeDockSplitters();

  $('tabs').replaceChildren(...PANES.map(([id, label]) => el('button', {
    'data-pane': id, text: label, onclick: () => { selectPane(id); refreshPane(); },
  })));
  selectPane(state.pane);

  initWhy({ state, api, openDialog, closeDialog, setStatus, renderExplanation, goToLine, clauseText });

  $('run').addEventListener('click', () => runProgram());
  $('max-time').addEventListener('input', (e) => {
    //  Once it has been typed in, the analysis stops overwriting it — and
    //  clearing it hands it back.
    if (e.target.value.trim()) e.target.dataset.edited = '1';
    else delete e.target.dataset.edited;
  });
  $('status').addEventListener('click', () => state.editor.trigger('status', 'editor.action.marker.next'));
  $('cycle-slider').addEventListener('input', (e) => setCycle(Number(e.target.value)));
  $('cycle-prev').addEventListener('click', () => stepCycle(-1));
  $('cycle-next').addEventListener('click', () => stepCycle(1));
  $('cycle-first').addEventListener('click', () => setCycle(0));
  $('cycle-last').addEventListener('click', () => setCycle(state.maxCycle));
  $('cycle-play').addEventListener('click', playCycles);

  /*  The arrow keys used to work only while the slider had focus, which meant
   *  clicking a 4-pixel-tall control before you could step. They now work
   *  anywhere outside a text field. */
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, .monaco-editor')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowLeft') { stepCycle(-1); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { stepCycle(1); e.preventDefault(); }
    else if (e.key === 'Home') { setCycle(0); e.preventDefault(); }
    else if (e.key === 'End') { setCycle(state.maxCycle); e.preventDefault(); }
    else if (e.key === ' ') { playCycles(); e.preventDefault(); }
  });
  $('file-input').addEventListener('change', async (e) => {
    await openLocalFiles(Array.from(e.target.files));
    e.target.value = '';
  });
  initComicControls();
  for (const id of ['dfa-abstract', 'dfa-nonreflexive']) {
    $(id)?.addEventListener('change', () => refreshPane());
  }
  //  Composite events on the timeline: off unless asked, as in LPS1, and the
  //  choice is remembered.
  try { $('tl-composites').checked = localStorage.getItem('lps.timeline.composites') === '1'; } catch { /* no storage */ }
  $('tl-composites').addEventListener('change', (e) => {
    try { localStorage.setItem('lps.timeline.composites', e.target.checked ? '1' : '0'); } catch { /* no storage */ }
    refreshPane();
  });
  //  The actions that a constraint refused: off unless asked, and the choice
  //  is remembered.
  try { $('tl-refused').checked = localStorage.getItem('lps.timeline.refusedActions') === '1'; } catch { /* no storage */ }
  $('tl-refused').addEventListener('change', (e) => {
    try { localStorage.setItem('lps.timeline.refusedActions', e.target.checked ? '1' : '0'); } catch { /* no storage */ }
    refreshPane();
  });
  //  The labels of the timeline: sentences of Logical English unless the
  //  reader asks for the terms, which are shorter. The choice is remembered.
  try { $('tl-english').checked = localStorage.getItem('lps.timeline.english') !== '0'; } catch { /* no storage */ }
  $('tl-english').addEventListener('change', (e) => {
    try { localStorage.setItem('lps.timeline.english', e.target.checked ? '1' : '0'); } catch { /* no storage */ }
    refreshPane();
  });
  $('dialog-close').addEventListener('click', closeDialog);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDialog(); });

  /*  A panel is closed from its own × as well as from where it was opened.
   *  View (and, for Live, the button in the bar) is where you go to open one;
   *  the × is where your hand already is when you want it gone. */
  for (const b of document.querySelectorAll('.dock-close')) {
    b.addEventListener('click', () => {
      $(b.dataset.dock).classList.add('collapsed');
      window.dispatchEvent(new Event('lps-dock'));
    });
  }

  /* "Deploy as WASM" (M11): the server bundles the engine's core sources and
   * this program into one page that runs in a browser with no server at all.
   * It opens in a new tab and can be saved. */
  /* "Deploy as Solidity": the program in the editor as a Solidity contract
   * (src/syntax/lps_solidity.pl, loaded by src/syntax/lps_plus.pl — a server
   * that withholds it says so, and the menu item is disabled) — or, when something
   * in it has no straight
   * translation, the list of those things, each a link to its line. The
   * contract can be copied, or opened in a public sandbox (Remix IDE, whose
   * address carries the source) to compile, deploy on its in-browser chain
   * and call. The server names the sandbox, so its address lives in one place. */
  window.addEventListener('lps-deploy-solidity', async () => {
    setStatus('translating to Solidity…');
    let r;
    try {
      r = await api.api({ operation: 'to_solidity', source: state.editor.getValue(), name: state.fileName });
    } catch (e) {
      setStatus(`Deploy as Solidity: ${e.message}`, 'has-errors');
      return;
    }
    const lineOf = (d) => d.source?.line || 0;
    const jump = (line) => { closeDialog(); if (line) goToLine(line); };
    if (!r.compatible) {
      const problems = r.problems || [];
      const list = el('ul', { class: 'sol-problems' },
        ...problems.map((d) => {
          const line = lineOf(d);
          const text = line ? (state.editor.getModel().getLineContent(line) || '').trim() : '';
          return el('li', {},
            line ? el('a', { href: '#', class: 'sol-line', text: `line ${line}`, onclick: (e) => { e.preventDefault(); jump(line); } })
                 : el('span', { class: 'muted', text: 'the program' }),
            el('span', { text: ' — ' }), el('b', { text: d.code }), el('span', { text: `: ${d.message}` }),
            text ? el('pre', { class: 'code sol-src', text }) : el('span'));
        }));
      openDialog('Deploy as Solidity — not translatable',
        el('div', { class: 'sol-dialog' },
          el('p', {}, el('span', { text: r.compiled === false
            ? 'The program does not compile, so there is nothing to translate yet:'
            : `${problems.length} thing(s) in this program have no straight translation to Solidity. A contract only answers calls, holds one value per key, and has integers only; nothing was written, rather than a contract that means something else:` })),
          list));
      setStatus(`not translatable to Solidity: ${problems.length} problem(s)`, 'has-errors');
      return;
    }
    const copy = el('button', { text: 'Copy source', onclick: async () => {
      try { await navigator.clipboard.writeText(r.solidity); setStatus('Solidity copied'); copy.textContent = 'Copied'; }
      catch { setStatus('the browser refused the clipboard: select the text and copy it', 'has-errors'); }
    } });
    const open = el('button', { class: 'primary', text: `Open in ${r.sandbox.name} ↗`, onclick: () => {
      window.open(r.sandbox.url, '_blank', 'noopener');
    } });
    const lines = r.solidity.split('\n').length;
    const notes = (r.notes || []).map((d) => el('li', { text: d.message }));
    openDialog(`Deploy as Solidity — contract ${r.contract}`,
      el('div', { class: 'sol-dialog' },
        el('p', {},
          el('span', { text: `${state.fileName} as a Solidity contract of ${lines} lines: fluents are state (with a has… flag where a value can be absent), actions are functions called by msg.sender, integrity constraints revert, causal laws write. ` }),
          el('b', { text: `Open in ${r.sandbox.name}` }),
          el('span', { text: ' loads it into a fresh workspace and compiles it; deploy it on the in-browser chain (Deploy & run ▸ Remix VM) and call its functions — the comment at the top lists the program’s own scenario as calls to make.' })),
        el('p', { class: 'muted', text: 'It is a contract of this program, not of a standard: functions are named after the actions and take the addresses first, then the values (Solidity’s convention, so transfer(to, value) has the ERC-20 selector); the public getters are named after the fluents (balance, not balanceOf). Where the program and a standard share their names, the interfaces agree; check before handing it to a wallet.' }),
        notes.length ? el('ul', { class: 'muted' }, ...notes) : el('span'),
        el('pre', { class: 'code sol-code', text: r.solidity })),
      [copy, open, el('button', { text: 'Close', onclick: closeDialog })]);
    setStatus(`Solidity: contract ${r.contract}, ${lines} lines`);
  });

  /* "Export to another system": the Logical English document written by an
   * exporter of the LE installation (le_import.pl's registry, reached through
   * le_service) — only those that can write it are offered. The result is
   * shown to copy or save, with the exporter's notes and its links (a public
   * sandbox the result opens in). */
  window.addEventListener('lps-export', async () => {
    const source = state.editor.getValue();
    let formats = [];
    try { formats = (await api.api({ operation: 'export_formats', source, name: state.fileName })).formats || []; }
    catch (e) { setStatus(`Export: ${e.message}`, 'has-errors'); return; }
    if (!formats.length) {
      openDialog('Export to another system', el('p', { text: 'No exporter on this server can write this document in another system\'s format.' }));
      return;
    }
    //  partial: the reader chose "Write anyway, with residues" on a refusal:
    //  what can be translated is written, and each part that could not be
    //  is a comment at the end with its line and the reason (le_import.pl,
    //  "Partial exports").
    const run = async (f, partial = false) => {
      closeDialog();
      setStatus(`writing ${f.title}${partial ? ', with residues' : ''}…`);
      let r;
      //  A refusal comes back as ok:false, which api() throws as an ApiError
      //  carrying the reply: it is an answer to show (its problems, and
      //  "Write anyway"), not a failure. Before 3 December 2026 it was shown
      //  as one line in the status bar, with neither.
      try { r = await api.api({ operation: 'export', source, name: state.fileName, exporter: f.id, ...(partial ? { partial: true } : {}) }); }
      catch (e) {
        if (e.reply && Array.isArray(e.reply.problems)) r = e.reply;
        else { setStatus(`Export: ${e.message}`, 'has-errors'); return; }
      }
      if (!r.ok && Array.isArray(r.problems)) {
        //  Refused: the program uses something the target cannot say, and
        //  nothing was written. Each problem links to its line.
        const jump = (line) => { closeDialog(); if (line) goToLine(line); };
        openDialog(`Export as ${r.exporter || f.title} — not translatable`,
          el('div', { class: 'sol-dialog' },
            el('p', { text: r.error }),
            el('ul', { class: 'sol-problems export-problems' },
              ...r.problems.map((p) => el('li', {},
                p.line ? el('a', { href: '#', class: 'sol-line', text: `line ${p.line}`, onclick: (e) => { e.preventDefault(); jump(p.line); } })
                       : el('span', { class: 'muted', text: 'the program' }),
                el('span', { text: ` — ${p.message}` }),
                p.text ? el('pre', { class: 'code sol-src', text: p.text }) : el('span')))),
            r.partial_impossible ? el('p', { class: 'muted', text: r.partial_impossible })
              : el('p', { class: 'muted', text: 'Write anyway writes the parts that can be translated. Each part that cannot be translated, and each part that uses one, is added at the end as a comment, with its line and the reason.' })),
          [ ...(r.partial_impossible || partial ? [] : [el('button', { class: 'primary', text: 'Write anyway, with residues', onclick: () => run(f, true) })]),
            el('button', { text: 'Close', onclick: closeDialog }) ]);
        setStatus(`not translatable to ${r.exporter || f.title}: ${r.problems.length} problem(s)`, 'has-errors');
        return;
      }
      if (!r.ok) { setStatus(`Export: ${r.error}`, 'has-errors'); return; }
      const copy = el('button', { text: 'Copy', onclick: async () => {
        try { await navigator.clipboard.writeText(r.document); copy.textContent = 'Copied'; }
        catch { setStatus('the browser refused the clipboard: select the text and copy it', 'has-errors'); }
      } });
      const save = el('button', { text: 'Save…', onclick: () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([r.document], { type: 'text/plain' }));
        a.download = r.fileName || 'exported.txt'; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      } });
      const links = (r.links || []).map((l) => el('button', { class: 'primary', text: `${l.title} ↗`, onclick: () => window.open(l.url, '_blank', 'noopener') }));
      openDialog(`Exported as ${r.exporter}`,
        el('div', { class: 'sol-dialog' },
          (r.notes || []).length ? el('ul', { class: 'muted' }, ...r.notes.map((n) => el('li', { text: n }))) : el('span'),
          el('pre', { class: 'code sol-code', text: r.document })),
        [copy, save, ...links, el('button', { text: 'Close', onclick: closeDialog })]);
      setStatus(r.partial ? `exported in part as ${r.fileName}: ${(r.residues || []).length} part(s) not translated` : `exported as ${r.fileName}`);
    };
    if (formats.length === 1) { run(formats[0]); return; }
    openDialog('Export to another system',
      el('ul', {}, ...formats.map((f) => el('li', {}, el('a', { href: '#', text: `${f.title} (.${f.extension})`,
                                                                onclick: (e) => { e.preventDefault(); run(f); } })))));
  });

  window.addEventListener('lps-deploy-wasm', async () => {
    setStatus('bundling…');
    try {
      /*  Two ways to point the page at the SWI-Prolog WebAssembly runtime, and
       *  the checkbox is the difference between them:
       *
       *  - **absolute** (default): the page fetches the runtime from *this*
       *    server. It works the moment you press Open, and it keeps working
       *    from anywhere that can reach this URL. A relative path would not:
       *    the page opens from a `blob:` URL, and a relative script src there
       *    resolves against the blob's own opaque origin, which is what made
       *    Open fail with `Can't find variable: SWIPL`.
       *  - **relative**: the page expects `swipl/` beside it. That is the form
       *    to save, serve, or wrap in a desktop application. */
      const standalone = { checked: false };
      const box = el('input', { type: 'checkbox' });
      box.addEventListener('change', () => { standalone.checked = box.checked; });

      const origin = new URL('/assets/swipl/swipl-web.js', location.origin).toString();
      const build = async () => api.api({
        operation: 'wasm_bundle', source: state.editor.getValue(),
        title: state.fileName,
        runtime: standalone.checked ? 'swipl/swipl-web.js' : origin,
      });

      let r = await build();
      let url = URL.createObjectURL(new Blob([r.html], { type: 'text/html' }));
      const stem = state.fileName.replace(/\.\w+$/, '');
      const dl = el('a', { class: 'item', href: url, download: stem + '-wasm.html', text: 'Download' });
      const open = el('button', { class: 'primary', text: 'Open', onclick: () => { window.open(url, '_blank'); closeDialog(); } });
      const size = el('b', { text: `${Math.round(r.html.length / 1024)} kB` });

      const desktop = el('div', { class: 'wasm-desktop' },
        el('h4', { text: 'As a desktop application' }),
        el('p', {}, el('span', { text: 'Tick ' }), el('b', { text: 'self-contained' }),
          el('span', { text: ' above, then wrap the page and a copy of this server’s ' }),
          el('code', { text: '/assets/swipl/' }),
          el('span', { text: ' directory with Tauri — a Rust shell around the system webview, so the result is a signed native binary of a few megabytes rather than a browser.' })),
        el('pre', { class: 'code', text:
          `npm create tauri-app@latest lps-app   # choose "vanilla", TypeScript: no
`
          + `cd lps-app
`
          + `#  put the saved page and the swipl/ directory in src/
`
          + `cp ~/Downloads/${stem}-wasm.html src/index.html
`
          + `cp -r /path/to/lps2/src/ide/dist/swipl src/swipl

`
          + `npm run tauri dev                    # try it
`
          + `npm run tauri build                  # a native binary

`
          + `#  what comes out:
`
          + `#    macOS    src-tauri/target/release/bundle/dmg/*.dmg
`
          + `#    Windows  src-tauri/target/release/bundle/msi/*.msi
`
          + `#    Linux    src-tauri/target/release/bundle/appimage/*.AppImage` }),
        el('p', { class: 'muted' },
          el('span', { text: 'Tauri needs Rust and each platform’s build tools; its prerequisites page lists them: ' }),
          el('a', { href: 'https://v2.tauri.app/start/prerequisites/', target: '_blank', rel: 'noopener', text: 'v2.tauri.app/start/prerequisites' }),
          el('span', { text: '. One caveat worth knowing before you start: a ' }),
          el('code', { text: '.wasm' }),
          el('span', { text: ' file must be served with its own MIME type, which Tauri’s asset protocol does — but a plain ' }),
          el('code', { text: 'file://' }), el('span', { text: ' page will not load it.' })));

      const note = el('p', { class: 'muted' });
      const retell = () => {
        note.textContent = standalone.checked
          ? 'Self-contained: the page will look for swipl/ beside itself. Save it, put a copy of this server’s /assets/swipl/ directory next to it, and serve the folder — Open will not work from here.'
          : `The page fetches the runtime from ${origin}. Open works now, and a saved copy keeps working wherever that URL is reachable.`;
        open.disabled = standalone.checked;
      };
      retell();

      box.addEventListener('change', async () => {
        setStatus('bundling…');
        r = await build();
        URL.revokeObjectURL(url);
        url = URL.createObjectURL(new Blob([r.html], { type: 'text/html' }));
        dl.href = url;
        size.textContent = `${Math.round(r.html.length / 1024)} kB`;
        retell();
        setStatus('bundled');
      });

      openDialog('Deploy as WASM',
        el('div', {},
          el('p', {}, el('span', { text: `${state.fileName} and the LPS2 engine, in one page of ` }), size,
            el('span', { text: '. It runs in the browser with no server of its own: the engine is pure Prolog, with no threads, sockets, clock or file access.' })),
          el('label', { class: 'wasm-opt' }, box,
            el('span', { text: ' self-contained — expect ' }), el('code', { text: 'swipl/' }),
            el('span', { text: ' beside the page rather than fetching it from this server' })),
          note,
          el('p', { class: 'muted', text: 'A .wasm file will not load over file://, so serve the folder:' }),
          el('pre', { class: 'code', text: 'python3 -m http.server 8000        # macOS, Linux\npy -m http.server 8000             # Windows\nnpx serve .                        # anywhere with Node' }),
          desktop),
        [
          el('button', { text: 'Close', onclick: closeDialog }),
          dl,
          open,
        ]);
      setStatus('bundled');
    } catch (e) { setStatus('bundle failed: ' + e.message); }
  });

  /*  Recording plays the run from the beginning while the scene pane's
   *  MediaRecorder is taking the canvas, then tells it to stop. The pane owns
   *  the recorder because it owns the canvas; the cycles are ours. */
  window.addEventListener('lps-record-play', async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    setCycle(0);
    await wait(400);
    for (let c = 1; c <= state.maxCycle; c++) { setCycle(c); await wait(450); }
    await wait(600);
    window.dispatchEvent(new Event('lps-record-stop'));
    setStatus('recorded ' + state.maxCycle + ' cycles');
  });

  /*  This cycle beside the one before it. The before/after is the thing being
   *  taught, and scrubbing back and forth to see it is how you fail to. */
  window.addEventListener('lps-compare-cycles', async (e) => {
    const { kind, cycle } = e.detail;
    if (cycle < 1) { setStatus('nothing before cycle 0'); return; }
    const grab = async (c) => {
      setCycle(c);
      await refreshPane();
      await new Promise((r) => setTimeout(r, 350));
      const cv = $('pane-' + (kind === '3d' ? 'scene3d' : 'scene')).querySelector('canvas');
      return cv ? cv.toDataURL('image/png') : null;
    };
    const here = state.cycle;
    const before = await grab(cycle - 1);
    const after = await grab(cycle);
    await grab(here);
    openDialog(`cycle ${cycle - 1} and cycle ${cycle}`,
      el('div', { class: 'compare' },
        el('figure', {}, el('img', { src: before || '' }), el('figcaption', { text: `cycle ${cycle - 1}` })),
        el('figure', {}, el('img', { src: after || '' }), el('figcaption', { text: `cycle ${cycle}` }))));
  });

  /*  A left-click on an object goes to the next cycle in which its fluent
   *  changes — "when does this move next?", which is otherwise a scrub. */
  window.addEventListener('lps-pick', async (e) => {
    if (state.live) return;                       // a live scene is already moving
    if (state.playing) return;                    // the Play panel answers: the thing's last change
    const term = e.detail?.term;
    if (!term || !state.session) return;
    const head = String(term).replace(/\(.*$/, '');
    for (let c = state.cycle + 1; c <= state.maxCycle; c++) {
      try {
        const ch = await api.changes(state.session, c);
        const hit = ['initiated', 'terminated', 'updated']
          .some((k) => (ch[k] || []).some((x) => String(x.fluent).startsWith(head)));
        if (hit) { setCycle(c); setStatus(`${head} changes at cycle ${c}`); return; }
      } catch { break; }
    }
    setStatus(`${head} does not change again in this run`);
  });

  mountAssistant({ state, api, setStatus, openDialog, closeDialog, el });
  mountLive({ state, api, setStatus, el, refreshPane, setCycle, compileCurrent });
  const play = mountPlay({ state, api, setStatus, el, tabs, setCycle, setCycleBounds, refreshPane, markPaneAvailability });

  /*  An edit the editor did not see — the assistant writing a `.le` document's
   *  companion, which is another tab's model — still changes the program, and
   *  nothing else would re-read it: the analysis is driven by keystrokes in
   *  the buffer on screen. */
  window.addEventListener('lps-reanalyse', () => analyseNow());

  /*  An applied scene edit is followed by a run, because the point of the edit
   *  was the picture and the picture needs a trace. This is the one place the
   *  IDE runs a program the user did not ask it to, and it is confined to the
   *  case where they asked for the thing a run produces. */
  window.addEventListener('lps-assistant-applied', async (e) => {
    const what = e.detail?.what;
    try {
      await runProgram();
      selectPane(what === 'animate-3d' ? 'scene3d' : 'scene');
      await refreshPane();
      window.dispatchEvent(new CustomEvent('lps-assistant-ran', { detail: { what } }));
    } catch (err) {
      window.dispatchEvent(new CustomEvent('lps-assistant-ran',
        { detail: { what, error: 'the program did not run after that edit: ' + err.message } }));
    }
  });

  /*  A live tick repaints whichever scene pane is open, so the pane in the main
   *  window animates like the pop-out one does. Only the scenes: re-fetching a
   *  timeline twice a second would be a lot of work for a picture nobody is
   *  watching change. */
  window.addEventListener('lps-live-tick', (e) => {
    //  The badge and the status line follow every tick, whichever pane is open:
    //  a session ticking along behind a timeline of something else is the case
    //  this is here to stop.
    if (state.live) {
      setStatus(`live session · cycle ${e.detail.cycle}${e.detail.paused ? ' · paused' : ''}`);
    }
    if (state.pane !== 'scene' && state.pane !== 'scene3d') return;
    if (!state.live) return;
    $('cycle-label').textContent = `live · cycle ${e.detail.cycle}`;
    refreshPane();
  });

  /*  Starting or stopping a live session changes what the whole right-hand
   *  column is *about*, so the strip, the header and the badge are all re-read
   *  from it rather than each panel keeping its own idea. */
  window.addEventListener('lps-live-state', (e) => {
    markPaneAvailability();
    syncPaneHeader();
    if (!e.detail.running) {
      setStatus(state.lastRun ? state.lastRun + '  ·  live session ended' : 'live session ended');
    }
    //  On the way *in* as well as on the way out. Starting a session used to
    //  leave the pane showing whatever it showed before, so a program with no
    //  finished run sat there saying "nothing has been run yet" while the
    //  header beside it said LIVE and the cycle counter climbed.
    refreshPane();
  });

  /* A handle for the browser tests and the documentation's screenshot script.
   * Monaco is bundled, so `window.monaco` does not exist; without this a test
   * cannot put a program in the editor. */
  window.LPS = {
    state, api, monaco, tabs, load: loadSource, run: runProgram,
    pane: selectPane, refresh: refreshPane, setCycle, why: openWhy, toggleDock, play,
    //  The three libraries a picture is made of, for the checker: a name in a
    //  manifest with no builder behind it is a name the assistant will offer
    //  and the renderer will ignore.
    libraries: { icons: ICONS, fills: FILLS, objects: OBJECTS, missingModels },
    //  The scene panes' toolbar asks whether it is standing on a scene the
    //  reader opened from the strip: its button is then a way back.
    cameFromStrip: () => !!state.cameFromStrip,
  };

  //  Which build this is. It is read once here and shown in "About LPS2…",
  //  which is enough: the top bar is for what acts on the program.
  fetch('/BUILD.txt').then((r) => (r.ok ? r.text() : null)).then((t) => {
    if (t) window.LPS_BUILD = t.trim();
  }).catch(() => {});

  //  The Logical English mode, if this server can compile it: the lexicon is
  //  a network call, and doing it at boot means the first `.le` opened is
  //  already coloured.
  checkLeAvailable().then((r) => { if (r.available) ensureLeMode(); });

  /*  Does this server want a token? Asked before anything is fetched: with
   *  `LPS_TOKEN` set every operation is refused, and the first thing that
   *  noticed used to be a `catch` that quietly opened an empty buffer. */
  const st = await api.serverStatus();
  if (st.token_required && !api.getToken()) {
    openTokenDialog('This server was started with LPS_TOKEN set. Nothing can be '
      + 'compiled, listed or run without it.', () => location.reload());
  }

  //  `/ide?example=NAME` — what every link on the landing page is; and
  //  `/ide?examples=QUERY` — the start page's search box, which opens the
  //  picker on the search once the editor is up.
  const params = new URLSearchParams(location.search);
  const wanted = params.get('example');
  const wantedSearch = params.get('examples');
  //  The unsaved buffers of the last visit come back first, so that a link
  //  to a file one of them holds lands on that buffer, with its edits, and
  //  not on a second copy of the file beside it.
  restoreBuffers();
  if (!loadFromHash()) {
    try {
      const e = await api.example(wanted || 'start/goat_declarative');
      openExample(e);
    } catch (e) {
      loadSource('maxTime(10).\n\n', 'untitled.lps');
      //  An empty buffer and no explanation is what this looked like from the
      //  outside: "the example did not open, and the editor works but nothing
      //  else does". Say which example, and why.
      reportApiError(e, `opening ${wanted || 'start/goat_declarative'}`,
        () => location.replace(location.href));
    }
  }
  if (wantedSearch !== null) openExamples(wantedSearch, params.get('scope') || undefined);
}

/*  One more cycle of the run already in progress, rather than a fresh run:
 *  `run` with a cycle count advances the *same* session, so stepping keeps the
 *  trace it has built. */
async function runMore(n) {
  if (!state.session) return runProgram(n);
  try {
    const r = await api.run(state.session, n);
    state.maxCycle = r.cycle;
    state.cycle = r.cycle;
    state.lastRun = describeRun(r);
    setStatus(state.lastRun);
    setCycleBounds();
    syncToTab();
    await refreshPane();
  } catch (e) { setStatus('error: ' + e.message); }
}

/*  Unsaved buffers survive a reload. The editor is where a half-written program
 *  lives, and a reload — or a crash, or a closed laptop — used to take it. Only
 *  the text and the name: a handle to a file on disk cannot be serialised, and
 *  a run can be repeated. The restored buffers open behind the program the
 *  page was opened for: a reader who clicked an example on the start page
 *  must find that example in front, not the last buffer restored. */
const BUFKEY = 'lps.buffers';
/*  Nothing is saved before the last visit's buffers are back. A page that is
 *  left before then — the editor did not start, or the server was slow to
 *  answer — has no buffers of its own, and saving that would replace the
 *  reader's unsaved work with an empty list. */
let buffersRestored = false;
function saveBuffers() {
  if (!buffersRestored) return;
  try {
    const out = tabs.allTabs()
      .filter((t) => t.dirty && t.model)
      .map((t) => ({ name: t.name, text: t.model.getValue() }));
    localStorage.setItem(BUFKEY, JSON.stringify(out.slice(0, 12)));
  } catch { /* quota, private mode — losing the backup is not worth an error */ }
}
function restoreBuffers() {
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(BUFKEY) || '[]'); } catch { /* unreadable: nothing to bring back */ }
  buffersRestored = true;
  if (!saved.length) return;
  for (const b of saved) tabs.openTab(b.text, b.name, { dirty: true, activate: false });
  setStatus(`restored ${saved.length} unsaved buffer${saved.length > 1 ? 's' : ''}`);
}
window.addEventListener('beforeunload', (e) => {
  saveBuffers();
  if (tabs.allTabs().some((t) => t.dirty)) { e.preventDefault(); e.returnValue = ''; }
});

boot();
