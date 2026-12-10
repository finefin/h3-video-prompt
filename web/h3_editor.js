/*
 * H3 Video Prompt Editor — shared editor used by the standalone page (index.html)
 * and by the ComfyUI node. Plain script (no import/export) so it also works from file://.
 *
 *   const editor = H3PromptEditor.mount(rootElement, {
 *     start: 'example' | 'empty',          // content when nothing is restored
 *     storageKey: 'some-key',              // optional: persist state in localStorage
 *     onChange: payload => {},             // called after every edit
 *   });
 *   editor.payload()  -> { version, state, prompt, duration }
 *   editor.setState(state)               // replace content without asking
 */
(() => {
  if (globalThis.H3PromptEditor) return;

  const CSS = `
  .h3pe {
    --bg: #111317; --panel: #191c22; --panel2: #20242c; --line: #2c313b;
    --text: #e6e8ec; --muted: #8b93a1; --accent: #f2a541; --accent2: #5fb3b3;
    --danger: #e06c75; --ok: #8fc97a; --radius: 8px;
    --mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
    container: h3pe / inline-size;
    position: relative; height: 100%; overflow: auto; box-sizing: border-box;
    background: var(--bg); color: var(--text); text-align: left;
    font: 14px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif;
  }
  .h3pe *, .h3pe *::before, .h3pe *::after { box-sizing: border-box; }
  .h3pe .hdr { display: flex; align-items: center; gap: 16px; padding: 12px 20px; border-bottom: 1px solid var(--line); background: var(--panel); position: sticky; top: 0; z-index: 10; }
  .h3pe .hdr h1 { font-size: 15px; margin: 0; letter-spacing: .02em; color: var(--text); }
  .h3pe .hdr h1 span { color: var(--accent); }
  .h3pe .hdr .spacer { flex: 1; }
  .h3pe button { font: inherit; color: var(--text); background: var(--panel2); border: 1px solid var(--line); border-radius: 6px; padding: 5px 10px; cursor: pointer; }
  .h3pe button:hover { border-color: var(--muted); }
  .h3pe button.primary { background: var(--accent); color: #1a1205; border-color: var(--accent); font-weight: 600; }
  .h3pe button.ghost { background: transparent; }
  .h3pe button.danger:hover { border-color: var(--danger); color: var(--danger); }
  .h3pe button.small { padding: 2px 8px; font-size: 12px; }
  .h3pe input, .h3pe select, .h3pe textarea { font: inherit; color: var(--text); background: var(--bg); border: 1px solid var(--line); border-radius: 6px; padding: 6px 8px; width: 100%; margin: 0; }
  .h3pe textarea { resize: vertical; min-height: 60px; }
  .h3pe input:focus, .h3pe select:focus, .h3pe textarea:focus { outline: none; border-color: var(--accent2); }
  .h3pe label { display: block; font-size: 11px; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); margin: 10px 0 4px; }
  .h3pe code { font-family: var(--mono); }
  .h3pe .layout { display: grid; grid-template-columns: minmax(380px, 1fr) minmax(380px, 1fr); gap: 16px; padding: 16px 20px 40px; }
  .h3pe .layout > * { min-width: 0; }
  .h3pe .card { background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius); padding: 14px 16px; margin-bottom: 16px; }
  .h3pe .card h2 { font-size: 12px; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); margin: 0 0 6px; display: flex; align-items: center; gap: 8px; font-weight: 700; }
  .h3pe .card h2 .spacer { flex: 1; }
  .h3pe .card.foldable > h2 { cursor: pointer; user-select: none; margin: -4px -6px 2px; padding: 4px 6px; border-radius: 6px; }
  .h3pe .card.foldable > h2:hover { background: var(--panel2); }
  .h3pe .card.foldable > h2:focus-visible { outline: 2px solid var(--accent2); }
  .h3pe .card.foldable > h2::before { content: "▾"; display: inline-block; width: 12px; font-size: 13px; transition: transform .15s; }
  .h3pe .card.foldable.collapsed > h2::before { transform: rotate(-90deg); }
  .h3pe .card.foldable.collapsed > h2 { margin-bottom: -4px; }
  .h3pe .card.foldable.collapsed > :not(h2), .h3pe .card.foldable.collapsed > h2 button { display: none; }
  .h3pe .fold-info { text-transform: none; letter-spacing: 0; font-weight: 400; color: var(--muted); opacity: 0; }
  .h3pe .card.foldable.collapsed .fold-info { opacity: 1; }
  .h3pe .row { display: grid; gap: 10px; }
  .h3pe .row.c2 { grid-template-columns: 1fr 1fr; }
  .h3pe .row.c3 { grid-template-columns: 1fr 1fr 1fr; }
  .h3pe .hint { color: var(--muted); font-size: 12px; margin-top: 4px; }
  .h3pe .warn { color: var(--accent); font-size: 12px; }
  .h3pe .err { color: var(--danger); }

  .h3pe .timeline-wrap { grid-column: 1 / -1; }
  .h3pe .ruler { position: relative; height: 18px; font: 10px var(--mono); color: var(--muted); margin-bottom: 2px; }
  .h3pe .ruler span { position: absolute; transform: translateX(-50%); }
  .h3pe .ruler span::after { content: ""; position: absolute; left: 50%; top: 13px; height: 5px; border-left: 1px solid var(--line); }
  .h3pe .track { position: relative; display: flex; height: 64px; background: repeating-linear-gradient(45deg, #15181d, #15181d 6px, #1a1d23 6px, #1a1d23 12px); border: 1px solid var(--line); border-radius: 6px; overflow: hidden; user-select: none; }
  .h3pe .clip { position: relative; height: 100%; border-right: 2px solid var(--bg); padding: 6px 8px; cursor: pointer; overflow: hidden; color: #10131a; min-width: 6px; }
  .h3pe .clip .t { font-weight: 600; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .h3pe .clip .d { font: 11px var(--mono); opacity: .8; white-space: nowrap; }
  .h3pe .clip .who { font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; opacity: .85; }
  .h3pe .clip.sel { outline: 2px solid #fff; outline-offset: -2px; }
  .h3pe .clip.over { background-image: repeating-linear-gradient(45deg, transparent, transparent 5px, rgba(224,108,117,.5) 5px, rgba(224,108,117,.5) 10px) !important; }
  .h3pe .handle { position: absolute; top: 0; right: -5px; width: 10px; height: 100%; cursor: ew-resize; z-index: 2; }
  .h3pe .handle:hover, .h3pe .handle.drag { background: rgba(255,255,255,.35); }
  .h3pe .limit { position: absolute; top: 0; bottom: 0; border-left: 2px dashed var(--danger); pointer-events: none; z-index: 3; }
  .h3pe .tl-grid { display: grid; grid-template-columns: minmax(0, 1fr) 32px; column-gap: 6px; }
  .h3pe .tl-grid .ruler { grid-column: 1; }
  .h3pe .tl-grid .track { grid-column: 1; }
  .h3pe .add-clip { grid-column: 2; height: 64px; padding: 0; font-size: 20px; line-height: 1; color: var(--accent); border-style: dashed; }
  .h3pe .add-clip:hover { border-color: var(--accent); background: var(--bg); }
  .h3pe button.icon { padding: 2px 6px; line-height: 0; color: var(--muted); }
  .h3pe button.icon:hover:not(:disabled) { color: var(--accent); border-color: var(--accent); }
  .h3pe button:disabled { opacity: .35; cursor: default; }
  .h3pe .clip .del { position: absolute; top: 3px; right: 8px; width: 18px; height: 18px; border-radius: 4px; display: none; align-items: center; justify-content: center; font-size: 11px; line-height: 1; background: rgba(16,19,26,.75); color: #fff; cursor: pointer; z-index: 3; }
  .h3pe .clip:hover .del, .h3pe .clip.sel .del { display: flex; }
  .h3pe .clip .del:hover { background: var(--danger); }
  .h3pe .tl-bar { display: flex; gap: 8px; align-items: center; margin-top: 8px; flex-wrap: wrap; }
  .h3pe .wizard { display: none; margin-top: 12px; padding: 10px 14px 14px; border: 1px solid var(--accent); border-radius: 6px; background: var(--panel2); }
  .h3pe .wizard.show { display: block; }
  .h3pe .wizard h3 { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 13px; color: var(--accent); }
  .h3pe .wizard h3 .spacer { flex: 1; }
  .h3pe .pills { display: flex; flex-wrap: wrap; gap: 6px; }
  .h3pe .pill { font-size: 12px; padding: 4px 11px; border-radius: 999px; background: var(--bg); }
  .h3pe .pill.on { background: var(--accent); color: #1a1205; border-color: var(--accent); font-weight: 600; }
  .h3pe .tagchip.on { background: var(--accent2); color: var(--bg); }
  .h3pe .wiz-dlg { display: grid; grid-template-columns: 130px 1fr 112px auto; gap: 6px; align-items: center; margin-top: 6px; }
  .h3pe .wiz-actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-top: 14px; }
  .h3pe .wiz-actions select { width: auto; }
  .h3pe .tl-status { font: 12px var(--mono); color: var(--muted); }

  .h3pe .person { border: 1px solid var(--line); border-radius: 6px; padding: 10px; margin-top: 10px; background: var(--panel2); }
  .h3pe .person-head { display: flex; gap: 8px; align-items: center; }
  .h3pe .tagchip { font: 12px var(--mono); background: var(--bg); border: 1px solid var(--accent2); color: var(--accent2); border-radius: 4px; padding: 1px 6px; cursor: pointer; white-space: nowrap; }
  .h3pe .tagchip:hover { background: var(--accent2); color: var(--bg); }
  .h3pe .tag-input { font-family: var(--mono); color: var(--accent2); max-width: 160px; }
  .h3pe .chips { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 6px; }

  .h3pe .scene-tabs { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 4px; }
  .h3pe .scene-tabs button.sel { border-color: var(--accent); color: var(--accent); }
  .h3pe .dlg { display: grid; grid-template-columns: 130px 1fr auto auto auto auto; gap: 6px; align-items: center; margin-top: 6px; }
  .h3pe .dlg button.emo { font-size: 15px; line-height: 1; padding: 4px 6px; }
  .h3pe .dlg button.emo.on { border-color: var(--accent); background: var(--bg); }
  .h3pe .speech-panel { grid-column: 1 / -1; background: var(--bg); border: 1px solid var(--accent); border-radius: 6px; padding: 8px 10px 10px; }
  .h3pe .speech-panel .grp { font-size: 10px; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); margin: 6px 0 4px; }
  .h3pe .speech-panel .grp:first-child { margin-top: 0; }
  .h3pe .speech-panel .tags { display: flex; flex-wrap: wrap; gap: 5px; }
  .h3pe .speech-tag { font: 12px var(--mono); background: var(--panel2); border: 1px solid var(--line); color: #d7b6e8; border-radius: 4px; padding: 2px 7px; cursor: pointer; white-space: nowrap; }
  .h3pe .speech-tag:hover { border-color: #c594c5; background: #2a2231; }
  .h3pe .speech-tag.exp { border-style: dashed; opacity: .85; }
  .h3pe .dlg select[data-d=emotion] { width: 112px; }
  .h3pe .speech-panel .hint { margin-top: 8px; }
  .h3pe .dlg label { margin: 0; display: flex; gap: 4px; align-items: center; text-transform: none; letter-spacing: 0; font-size: 12px; }
  .h3pe .dlg input[type=checkbox] { width: auto; }

  .h3pe .output-col { position: sticky; top: 64px; align-self: start; }
  .h3pe .output { background: var(--bg); border: 1px solid var(--line); border-radius: 6px; padding: 14px 16px; max-height: calc(100vh - 230px); overflow: auto; }
  .h3pe .output p { margin: 0 0 12px; line-height: 1.6; }
  .h3pe .output p:last-child { margin-bottom: 0; }
  .h3pe .output .ts { color: var(--accent); font-family: var(--mono); font-size: 13px; }
  .h3pe .output .tg { color: var(--accent2); font-family: var(--mono); font-size: 13px; }
  .h3pe .output .lbl { color: var(--muted); }
  .h3pe .output .st { color: #d7b6e8; font-family: var(--mono); font-size: 13px; }
  .h3pe .out-meta { display: flex; gap: 10px; align-items: center; margin-top: 8px; font: 12px var(--mono); color: var(--muted); }
  .h3pe .out-meta .spacer { flex: 1; }
  .h3pe .toast { position: sticky; bottom: 20px; margin: 0 auto; width: max-content; background: var(--ok); color: #111; padding: 6px 14px; border-radius: 6px; font-weight: 600; opacity: 0; transition: opacity .2s; pointer-events: none; }
  .h3pe .toast.show { opacity: 1; }
  .h3pe .segmented { display: flex; border: 1px solid var(--line); border-radius: 6px; overflow: hidden; }
  .h3pe .segmented button { flex: 1; border: 0; border-radius: 0; background: var(--bg); color: var(--muted); padding: 7px 10px; }
  .h3pe .segmented button + button { border-left: 1px solid var(--line); }
  .h3pe .segmented button.on { background: var(--accent); color: #1a1205; font-weight: 600; }
  .h3pe .mode-panel { display: none; margin-top: 4px; padding: 2px 12px 12px; border-left: 2px solid var(--accent); background: var(--panel2); border-radius: 0 6px 6px 0; }
  .h3pe .mode-panel.show { display: block; }

  @container h3pe (max-width: 980px) {
    .h3pe .layout { grid-template-columns: minmax(0, 1fr); padding: 12px; }
    .h3pe .output-col { position: static; }
  }
  @container h3pe (max-width: 700px) {
    .h3pe .hdr { flex-wrap: wrap; gap: 8px; position: static; }
    .h3pe .hdr .spacer { display: none; }
  }`;

  const TEMPLATE = `
  <div class="hdr">
    <h1><span>H3</span> Video Prompt Generator <small style="color:var(--muted);font-weight:400">· MiniMax Hailuo 3.0</small></h1>
    <div class="spacer"></div>
    <button class="ghost" data-r="btnExport" title="Download project as JSON">Export</button>
    <button class="ghost" data-r="btnImport" title="Load project JSON">Import</button>
    <button class="ghost" data-r="btnExample" title="Replace the current project with the example project">Load example</button>
    <button class="danger" data-r="btnReset" title="Remove all settings, persons and scenes and start a new empty project">Clear all</button>
    <input type="file" data-r="fileImport" accept="application/json,.json" hidden>
  </div>

  <div class="layout">
    <div class="card timeline-wrap">
      <h2>Timeline <span class="spacer"></span><span class="tl-status" data-r="tlStatus"></span>
        <button class="icon" data-r="btnFit" title="Fit scenes to total: scale all scene durations proportionally so they add up to the total duration" aria-label="Fit scenes to total duration"><svg width="20" height="14" viewBox="0 0 20 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 1.5v11M18.5 1.5v11M4.5 7h11M7.5 4 4.5 7l3 3M12.5 4l3 3-3 3"/></svg></button>
      </h2>
      <div class="tl-grid">
        <div class="ruler" data-r="ruler"></div>
        <div class="track" data-r="track"></div>
        <button class="add-clip" data-r="btnAddScene" title="Add scene" aria-label="Add scene">+</button>
      </div>
      <div class="tl-bar">
        <button class="small" data-r="btnWizard" title="Create a scene from a template: scene type, who is in it, what happens, dialogue">✨ Scene wizard</button>
        <span class="hint">Click a clip to edit · drag its right edge to resize · ✕ to delete</span>
      </div>
      <div class="wizard" data-r="wizard"></div>
    </div>

    <div>
      <div class="card foldable" data-fold="settings">
        <h2>Video settings <span class="fold-info" data-r="settingsInfo"></span></h2>
        <div class="row c2">
          <div><label>Total duration (s)</label><input type="number" data-r="gDuration" min="1" max="60" step="1"></div>
          <div><label>Timestamp format</label>
            <select data-r="gTimeFormat">
              <option value="range">[0 to 3 seconds]</option>
              <option value="shot">[Shot 2] At 00:03.000</option>
              <option value="none">No timestamps</option>
            </select></div>
        </div>
        <div class="hint" data-r="durHint"></div>
        <label>Input mode</label>
        <div class="segmented" data-r="gMode">
          <button data-mode="t2v">Text → video</button>
          <button data-mode="i2v">Image → video</button>
          <button data-mode="v2v">Video → video</button>
        </div>
        <div class="mode-panel" data-r="panelI2V">
          <div class="row c3">
            <div><label>Image is used as</label>
              <select data-r="gImgUse">
                <option value="first">First frame</option>
                <option value="firstlast">First + last frame</option>
                <option value="ref">Reference (look / characters)</option>
              </select></div>
            <div><label>Image name</label><input data-r="gImgLabel" placeholder="Image 1"></div>
            <div data-r="lastWrap"><label>Last-frame image</label><input data-r="gLastLabel" placeholder="Image 2"></div>
          </div>
        </div>
        <div class="mode-panel" data-r="panelV2V">
          <div class="row c2">
            <div><label>Video is used for</label>
              <select data-r="gVidUse">
                <option value="edit">Edit / restyle the video</option>
                <option value="motion">Motion &amp; camera reference</option>
                <option value="extend">Extend (continue after it)</option>
              </select></div>
            <div><label>Video name</label><input data-r="gVidLabel" placeholder="Video 1"></div>
          </div>
        </div>
        <div class="mode-panel" data-r="panelKeep">
          <label>Keep unchanged from the input</label>
          <input data-r="gPreserve" placeholder="e.g. the woman's face and coat, the street layout, the lighting">
        </div>
        <div class="hint" data-r="modeHint"></div>
        <label>Visual style</label>
        <input data-r="gStyle" placeholder="Cinematic realism, shallow depth of field, fine film grain, warm practical lighting">
        <div class="row c2">
          <div><label>Overall soundscape</label><textarea data-r="gSoundscape" rows="2" placeholder="Rain on pavement, distant traffic"></textarea></div>
          <div><label>Music</label><textarea data-r="gMusic" rows="2" placeholder="Low synth pad, slow tempo, builds slightly toward the end"></textarea></div>
        </div>
        <label>Constraints / avoid</label>
        <input data-r="gAvoid" placeholder="No subtitles, no watermarks, no on-screen text">
        <label>Character tags in prompt</label>
        <select data-r="gTagMode">
          <option value="expand">Expand: full description on first mention, short name afterwards</option>
          <option value="cast">Keep tags: add a character list, use &lt;tags&gt; in scenes</option>
        </select>
        <div class="row c2">
          <div><label>Spoken words</label>
            <select data-r="gSpeech">
              <option value="quotes">Quotation marks: says: "…"</option>
              <option value="dtag">d-tags: (S1) says: &lt;d&gt;[English] …&lt;/d&gt;</option>
            </select></div>
          <div><label>Dialogue language</label>
            <select data-r="gLang"><option>English</option><option>German</option><option>French</option><option>Spanish</option></select></div>
        </div>
      </div>

      <div class="card foldable" data-fold="cast">
        <h2>Cast <span class="fold-info" data-r="castInfo"></span><span class="spacer"></span></h2>
        <div class="row" style="grid-template-columns: 1fr auto;">
          <input data-r="newRole" placeholder="Role for new person, e.g. woman, policeman, child">
          <button class="primary" data-r="btnAddPerson">+ Add person</button>
        </div>
        <div class="hint">Each person gets a tag like <code>&lt;woman1&gt;</code>. Use the tag anywhere in scene text. Renaming a tag updates all scenes.</div>
        <div data-r="cast"></div>
      </div>

      <div class="card foldable" data-fold="scene" data-r="sceneCard">
        <h2>Scene editor <span class="fold-info" data-r="sceneInfo"></span><span class="spacer"></span>
          <button class="small" data-r="btnUp" title="Move scene earlier">◀</button>
          <button class="small" data-r="btnDown" title="Move scene later">▶</button>
          <button class="small" data-r="btnDup">Duplicate</button>
          <button class="small danger" data-r="btnDel">Delete</button>
        </h2>
        <div class="scene-tabs" data-r="sceneTabs"></div>
        <div data-r="sceneEditor"></div>
      </div>

    </div>

    <div class="output-col">
      <div class="card">
        <h2>Generated prompt <span class="spacer"></span>
          <button class="small" data-r="btnCopy">Copy</button>
        </h2>
        <div class="output" data-r="output"></div>
        <div class="out-meta"><span data-r="charCount"></span><span class="spacer"></span><span data-r="outWarn" class="warn"></span></div>
      </div>
    </div>
  </div>
  <div class="toast" data-r="toast">Copied</div>`;

  const COLORS = ['#f2a541', '#5fb3b3', '#c594c5', '#8fc97a', '#6699cc', '#e9967a', '#d4bf6a', '#7fb5a0'];
  const SHOTS = ['', 'extreme wide shot', 'wide shot', 'full shot', 'medium shot', 'medium close-up', 'close-up', 'extreme close-up', 'over-the-shoulder shot', 'POV shot', 'overhead shot', 'low-angle shot', 'high-angle shot', 'two-shot', 'insert shot'];
  const MOVES = {
    '': '', 'static': 'holds static', 'push in': 'pushes in', 'pull out': 'pulls out',
    'pan left': 'pans left', 'pan right': 'pans right', 'tilt up': 'tilts up', 'tilt down': 'tilts down',
    'truck left': 'trucks left', 'truck right': 'trucks right', 'tracking': 'tracks alongside the subject',
    'follow': 'follows behind the subject', 'orbit': 'orbits around the subject', 'arc': 'arcs around the subject',
    'crane up': 'cranes up', 'crane down': 'cranes down', 'zoom in': 'zooms in', 'zoom out': 'zooms out',
    'dolly zoom': 'performs a dolly zoom', 'handheld': 'is handheld with subtle shake', 'rack focus': 'racks focus',
  };
  const SPEEDS = { '': '', slow: 'slowly', steady: 'steadily', fast: 'quickly' };
  const TRANSITIONS = { cut: 'Cut to', 'match cut': 'Match cut to', 'whip pan': 'Whip pan to', 'smash cut': 'Smash cut to', continuous: 'Continuing in the same take,' };
  const FOLD_KEY = 'h3-video-prompt-folds-v2';
  // Delivery tags for spoken lines. wrap: inserted as <tag>…</tag> around the selection.
  const SPEECH_TAGS = [
    ['Pauses & breath', [
      ['pause', 'Short pause'], ['long pause', 'Longer pause'], ['breath', 'Breathing sound'],
      ['inhale', 'In-breath'], ['exhale', 'Out-breath'], ['catches breath', 'Out of breath'], ['deep breath', 'Calming down'],
      ['pant', 'Panting'], ['pants', 'Panting'], ['phew', 'Relief'],
    ]],
    ['Delivery (wraps the selected words)', [
      ['i', 'Emphasize 1–4 words', 'wrap'], ['whisper', 'Whisper delivery', 'wrap'], ['humming', 'Humming a tune', 'wrap'],
      ['softer', 'Quieter delivery'], ['stutter', 'Stutters the words'],
    ]],
    ['Reactions & sounds', [
      ['laughs', 'Laughing'], ['chuckle', 'Chuckling'], ['giggle', 'Giggling'], ['sighs', 'Sigh'], ['gasp', 'Sharp intake'],
      ['uh', 'Filler / hesitation'], ['mhm', 'Agreement sound'], ['coughs', 'Cough'], ['clears throat', 'Throat clear'],
      ['sniff', 'Sniffing'], ['smacks lips', 'Lip smack at this point (inserted closed; an unclosed tag makes it happen at the end of the sentence)', 'closed'],
    ]],
    // Sounds documented for MiniMax Speech 2.8 (written there as "(groans)") but not on the H3 list: experimental here.
    ['More sounds (from MiniMax Speech, untested in H3)', [
      ['groans', 'Groan'], ['snorts', 'Snort'], ['sneezes', 'Sneeze'], ['hissing', 'Hissing sound'],
      ['burps', 'Burp'], ['emm', 'Thinking filler "emm"'],
    ], 'exp'],
  ];
  // Emotion per spoken line, written as plain words next to the verb (H3 guides: delivery goes outside the <d> tag).
  // The first seven are MiniMax Speech's documented emotions.
  const EMOTIONS = {
    '': '', happy: 'happily', sad: 'sadly', angry: 'angrily', fearful: 'fearfully', disgusted: 'with disgust',
    surprised: 'in surprise', calm: 'calmly', excited: 'excitedly', nervous: 'nervously', tender: 'tenderly',
    sarcastic: 'sarcastically', desperate: 'desperately', shouting: 'loudly, shouting', tired: 'wearily',
  };
  // Highlight delivery tags and <d> tags inside an escaped spoken line.
  const hlSpeech = s => esc(s).replace(/&lt;\/?[a-zA-Z][a-zA-Z ]*&gt;/g, m => `<span class="st">${m}</span>`);

  const uid = () => Math.random().toString(36).slice(2, 9);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const round = n => Math.round(n * 2) / 2;
  const fmtS = n => (Math.round(n * 100) / 100).toString();
  const fmtTC = n => { const m = Math.floor(n / 60), s = n - m * 60; return `${String(m).padStart(2, '0')}:${s.toFixed(3).padStart(6, '0')}`; };
  const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  const sentence = s => { s = (s || '').trim(); if (!s) return ''; s = cap(s); return /[.!?…"')\]]$/.test(s) ? s : s + '.'; };
  const aOrAn = w => /^[aeiou]/i.test(w) && !/^(one|uni|eu)/i.test(w) ? 'an' : 'a';
  const TAG_RE = /<([a-zA-Z][\w-]*)>/g;

  const DEFAULTS = () => ({
    duration: 10, timeFormat: 'range', tagMode: 'expand', speechFormat: 'quotes', language: 'English',
    mode: 't2v', imgUse: 'first', imgLabel: 'Image 1', lastLabel: 'Image 2', vidUse: 'edit', vidLabel: 'Video 1', preserve: '',
    style: '', soundscape: '', music: '', avoid: '', persons: [], scenes: [],
  });
  const newScene = d => ({ id: uid(), title: '', duration: d, shot: '', move: '', speed: '', camNote: '', location: '', action: '', dialogue: [], sound: '', transition: 'cut' });
  const empty = () => ({ ...DEFAULTS(), scenes: [newScene(10)] });
  function sample() {
    const w = uid(), p = uid();
    return {
      ...DEFAULTS(),
      style: 'Cinematic realism, shallow depth of field, fine film grain, neon and wet-asphalt reflections',
      soundscape: 'Steady rain, distant traffic hiss, occasional siren far away',
      music: 'Low synth pad, slow tempo, a single piano note enters in the last shot',
      avoid: 'No subtitles, no watermarks, no on-screen text',
      persons: [
        { id: w, tag: 'woman1', name: 'the woman', desc: 'a woman in her early 30s with shoulder-length black hair, a red wool coat and silver hoop earrings', voice: 'a calm, low voice', ref: '' },
        { id: p, tag: 'policeman1', name: 'the policeman', desc: 'a tall policeman in his 50s with a grey moustache, wearing a dark rain-soaked uniform and peaked cap', voice: 'a gravelly, tired voice', ref: '' },
      ],
      scenes: [
        { id: uid(), title: 'Arrival', duration: 3.5, shot: 'wide shot', move: 'push in', speed: 'slow', camNote: '', location: 'a rain-soaked city street at night, neon signs reflecting in puddles', action: '<woman1> hurries along the sidewalk, glancing back over her shoulder.', dialogue: [], sound: 'Quick footsteps splashing through puddles', transition: 'cut' },
        { id: uid(), title: 'Stopped', duration: 3.5, shot: 'medium shot', move: 'static', speed: '', camNote: '', location: '', action: '<policeman1> steps out of a doorway into her path and raises a hand. <woman1> stops abruptly.', dialogue: [{ speaker: p, text: 'Evening. <pause> Bit late to be out in this.', vo: false }], sound: 'Rain drumming on his cap', transition: 'cut' },
        { id: uid(), title: 'Answer', duration: 3, shot: 'close-up', move: 'push in', speed: 'slow', camNote: 'rack focus from the rain to her face', location: '', action: '<woman1> wipes rain from her face and forces a small smile.', dialogue: [{ speaker: w, text: '<sighs> I was <i>just</i> heading home.', vo: false }], sound: '', transition: 'cut' },
      ],
    };
  }
  const normalize = s => {
    const st = { ...DEFAULTS(), ...(s || {}) };
    if (!Array.isArray(st.persons)) st.persons = [];
    if (!Array.isArray(st.scenes) || !st.scenes.length) st.scenes = [newScene(st.duration || 10)];
    st.scenes = st.scenes.map(sc => ({ ...newScene(0), ...sc, dialogue: Array.isArray(sc.dialogue) ? sc.dialogue : [] }));
    return st;
  };

  function ensureStyles() {
    if (document.getElementById('h3pe-styles')) return;
    const el = document.createElement('style');
    el.id = 'h3pe-styles';
    el.textContent = CSS;
    document.head.appendChild(el);
  }

  function mount(root, opts = {}) {
    ensureStyles();
    root.classList.add('h3pe');
    root.innerHTML = TEMPLATE;
    const $ = name => root.querySelector(`[data-r="${name}"]`);

    let state;
    if (opts.state) state = normalize(opts.state);
    else {
      let saved = null;
      if (opts.storageKey) { try { saved = JSON.parse(localStorage.getItem(opts.storageKey)); } catch { /* none */ } }
      state = saved ? normalize(saved) : (opts.start === 'empty' ? empty() : sample());
    }
    let selId = state.scenes[0]?.id;
    let lastFocused = null;

    const promptText = () => buildPrompt().map(p => p.text).join('\n\n');
    const payload = () => ({ version: 1, state, prompt: promptText(), duration: Math.max(1, Math.round(+state.duration || 0)) });
    const save = () => {
      if (opts.storageKey) { try { localStorage.setItem(opts.storageKey, JSON.stringify(state)); } catch { /* storage unavailable */ } }
      if (opts.onChange) opts.onChange(payload());
    };

    const personById = id => state.persons.find(p => p.id === id);
    const personByTag = t => state.persons.find(p => p.tag.toLowerCase() === t.toLowerCase());
    const sel = () => state.scenes.find(s => s.id === selId);
    const sceneStarts = () => { let t = 0; return state.scenes.map(s => { const st = t; t += +s.duration || 0; return st; }); };
    const sumDur = () => state.scenes.reduce((a, s) => a + (+s.duration || 0), 0);
    const colorOf = i => COLORS[i % COLORS.length];
    const keepApplies = () => state.mode === 'i2v' || (state.mode === 'v2v' && state.vidUse !== 'motion');

    // ---------- PROMPT GENERATION ----------
    function buildPrompt() {
      const mode = state.tagMode;
      const seen = new Set();
      const usesRefs = state.mode !== 't2v';
      const ref = p => usesRefs && p.ref ? ` (matching ${p.ref})` : '';
      const personText = (p, first) => {
        if (mode === 'cast') return { text: `<${p.tag}>`, html: `<span class="tg">&lt;${esc(p.tag)}&gt;</span>` };
        let t;
        if (!first) t = p.name || p.desc || p.tag;
        else if (usesRefs && p.ref) t = `${p.name || p.tag} from ${p.ref}`; // identity comes from the input, no re-description
        else t = p.desc || p.name || p.tag;
        return { text: t, html: esc(t) };
      };
      const expand = str => {
        let text = '', html = '', last = 0;
        str.replace(TAG_RE, (m, tag, idx) => {
          text += str.slice(last, idx); html += esc(str.slice(last, idx));
          const p = personByTag(tag);
          if (!p) { text += m; html += `<span class="err">${esc(m)}</span>`; }
          else {
            const first = !seen.has(p.id); seen.add(p.id); let r = personText(p, first);
            if (mode !== 'cast' && /(^|[.!?]["”]?\s+)$/.test(text)) r = { text: cap(r.text), html: esc(cap(r.text)) };
            text += r.text; html += r.html;
          }
          last = idx + m.length; return m;
        });
        text += str.slice(last); html += esc(str.slice(last));
        return { text, html };
      };
      const capPair = o => {
        if (!o.text) return o;
        if (o.html.startsWith('<span')) return o; // tag stays as tag
        const i = o.html.search(/[^\s<]/);
        return { text: cap(o.text), html: o.html.slice(0, i) + o.html.charAt(i).toUpperCase() + o.html.slice(i + 1) };
      };
      const sent = o => {
        const t = o.text.trim(); if (!t) return { text: '', html: '' };
        const end = /[.!?…"')\]]$/.test(t) ? '' : '.';
        const c = capPair({ text: t, html: o.html.trim() });
        return { text: c.text + end, html: c.html + end };
      };
      const plain = s => ({ text: s, html: esc(s) });
      const join = parts => {
        parts = parts.filter(p => p && p.text);
        return { text: parts.map(p => p.text).join(' '), html: parts.map(p => p.html).join(' ') };
      };

      const paras = [];
      const total = +state.duration || 0;
      const n = state.scenes.length;

      const intro = [];
      const img = state.imgLabel.trim() || 'Image 1', last = state.lastLabel.trim() || 'Image 2', vid = state.vidLabel.trim() || 'Video 1';
      let inputSentence = '';
      if (state.mode === 'i2v') {
        if (state.imgUse === 'first') { inputSentence = `Use ${img} as the first frame and animate from it, keeping its composition, characters, lighting and style at the start.`; }
        else if (state.imgUse === 'firstlast') { inputSentence = `Use ${img} as the first frame and ${last} as the last frame; the video moves naturally from one to the other.`; }
        else inputSentence = `Use ${img} as the visual reference for the characters, setting and overall look.`;
      } else if (state.mode === 'v2v') {
        if (state.vidUse === 'edit') { inputSentence = `Edit ${vid}: keep its timing, camera movement and composition, and apply only the changes described below.`; }
        else if (state.vidUse === 'motion') inputSentence = `Use ${vid} only as a reference for camera movement and motion rhythm; do not copy its people, setting or visual style.`;
        else { inputSentence = `Continue seamlessly from the last frame of ${vid}, matching its look, lighting, characters and camera style.`; }
      }
      if (inputSentence) intro.push(plain(inputSentence));
      if (keepApplies() && state.preserve.trim()) intro.push(plain(`Keep unchanged: ${state.preserve.trim().replace(/[.]$/, '')}.`));
      if (state.style.trim()) intro.push(plain(sentence(state.style)));
      intro.push(plain(`A ${fmtS(total)}-second ${state.mode === 'v2v' && state.vidUse === 'extend' ? 'continuation' : 'video'}${n > 1 ? ` told in ${n} shots` : ''}.`));
      const used = state.persons.filter(p => state.scenes.some(s => (s.action + ' ' + s.location + ' ' + s.camNote + ' ' + s.sound).toLowerCase().includes(`<${p.tag.toLowerCase()}>`) || s.dialogue.some(d => d.speaker === p.id)));
      if (used.length) intro.push(plain(`Keep each character's face, hair and clothing identical in every shot.`));
      paras.push(join(intro));

      if (mode === 'cast' && used.length) {
        const items = used.map(p => {
          const bits = [p.desc || p.name];
          if (p.voice) bits.push(`speaks with ${p.voice}`);
          return { text: `<${p.tag}> is ${bits.join(' and ')}${ref(p)}.`, html: `<span class="tg">&lt;${esc(p.tag)}&gt;</span> is ${esc(bits.join(' and '))}${esc(ref(p))}.` };
        });
        paras.push(join([{ text: 'Characters:', html: '<span class="lbl">Characters:</span>' }, ...items]));
      }

      const starts = sceneStarts();
      const spoken = new Set();
      const speakerIds = new Map(); // d-tag format: S1, S2 … in order of first line
      state.scenes.forEach((s, i) => {
        const st = starts[i], en = st + (+s.duration || 0);
        const parts = [];
        let prefix = '';
        if (state.timeFormat === 'range') prefix = `[${fmtS(st)} to ${fmtS(en)} seconds]`;
        else if (state.timeFormat === 'shot') prefix = `[Shot ${i + 1}]` + (i > 0 ? ` At ${fmtTC(st)},` : '');
        if (prefix) parts.push({ text: prefix, html: `<span class="ts">${esc(prefix)}</span>` });

        let shotTxt = '';
        const lowerStart = state.timeFormat === 'shot' && i > 0; // after "At 00:03.000," continue lowercase
        if (i > 0 && s.transition && s.transition !== 'continuous') {
          const tr = TRANSITIONS[s.transition] || 'Cut to';
          shotTxt = `${tr} ${s.shot ? aOrAn(s.shot) + ' ' + s.shot : 'the next shot'}.`;
        } else if (i > 0 && s.transition === 'continuous') {
          shotTxt = s.shot ? `Continuing in the same take, the framing settles into ${aOrAn(s.shot)} ${s.shot}.` : 'Continuing in the same take.';
        } else if (s.shot) shotTxt = sentence(s.shot);
        if (shotTxt) { if (lowerStart) shotTxt = shotTxt.charAt(0).toLowerCase() + shotTxt.slice(1); parts.push(plain(shotTxt)); }

        if (s.location.trim()) parts.push(sent(expand(s.location)));

        const mv = MOVES[s.move] || '';
        if (mv || s.camNote.trim()) {
          let c = mv ? `The camera ${mv}` : '';
          if (mv && s.speed && s.move !== 'static' && s.move !== 'handheld') c += ` ${SPEEDS[s.speed]}`;
          const note = expand(s.camNote.trim());
          if (c && note.text) parts.push(sent({ text: c + ', ' + note.text, html: esc(c) + ', ' + note.html }));
          else if (c) parts.push(plain(sentence(c)));
          else parts.push(sent(note));
        }

        if (s.action.trim()) parts.push(sent(expand(s.action)));

        const dtag = state.speechFormat === 'dtag';
        const lang = state.language || 'English';
        let prevSpeaker = null;
        s.dialogue.filter(d => d.text.trim()).forEach(d => {
          const p = personById(d.speaker);
          const key = p ? p.id : '_voice';
          let who = p ? null : plain(dtag ? 'An off-screen voice' : 'A voice');
          if (p) { const first = !seen.has(p.id); seen.add(p.id); who = personText(p, first); }
          if (p && p.voice && !spoken.has(key) && mode !== 'cast') {
            who = dtag ? { text: `${who.text} with ${p.voice}`, html: `${who.html} with ${esc(p.voice)}` }
              : { text: `${who.text}, with ${p.voice},`, html: `${who.html}, with ${esc(p.voice)},` };
          }
          spoken.add(key);
          if (dtag && !speakerIds.has(key)) speakerIds.set(key, `S${speakerIds.size + 1}`);
          const notes = [dtag ? speakerIds.get(key) : '', d.vo ? (dtag ? 'off-screen voiceover' : 'voiceover, off-screen') : ''].filter(Boolean);
          const paren = notes.length ? ` (${notes.join(', ')})` : '';
          const verb = (prevSpeaker && prevSpeaker !== key ? 'replies' : 'says') + (EMOTIONS[d.emotion] ? ' ' + EMOTIONS[d.emotion] : '');
          prevSpeaker = key;
          const line = d.text.trim().replace(/^"|"$/g, '');
          if (dtag) {
            const said = `<d>[${lang}] ${line}</d>`;
            parts.push(capPair({ text: `${who.text}${paren} ${verb}: ${said}`, html: `${who.html}${esc(paren)} ${verb}: ${hlSpeech(said)}` }));
          } else {
            const inLang = lang !== 'English' ? ` in ${lang}` : '';
            parts.push(capPair({ text: `${who.text}${paren} ${verb}${inLang}: "${line}"`, html: `${who.html}${esc(paren)} ${verb}${esc(inLang)}: “${hlSpeech(line)}”` }));
          }
        });

        if (s.sound.trim()) {
          const so = sent(expand(s.sound));
          parts.push({ text: 'Sound: ' + so.text, html: '<span class="lbl">Sound:</span> ' + so.html });
        }
        if (i === n - 1 && state.mode === 'i2v' && state.imgUse === 'firstlast') parts.push(plain(`End exactly on the last frame, ${last}.`));
        if (parts.length > (prefix ? 1 : 0)) paras.push(join(parts)); // skip scenes with nothing filled in
      });

      const out = [];
      if (state.soundscape.trim()) out.push({ text: 'Overall soundscape: ' + sentence(state.soundscape), html: '<span class="lbl">Overall soundscape:</span> ' + esc(sentence(state.soundscape)) });
      if (state.music.trim()) out.push({ text: 'Music: ' + sentence(state.music), html: '<span class="lbl">Music:</span> ' + esc(sentence(state.music)) });
      if (out.length) paras.push(join(out));
      if (state.avoid.trim()) paras.push(plain(sentence(state.avoid)));

      return paras.filter(p => p && p.text);
    }

    function renderOutput() {
      const paras = buildPrompt();
      $('output').innerHTML = paras.map(p => `<p>${p.html}</p>`).join('') || '<p class="hint">Add scenes to generate a prompt.</p>';
      const text = paras.map(p => p.text).join('\n\n');
      $('output').dataset.text = text;
      $('charCount').textContent = `${text.length.toLocaleString()} / 7,000 chars`;
      $('charCount').style.color = text.length > 7000 ? 'var(--danger)' : '';
      const warns = [];
      const unknown = new Set();
      state.scenes.forEach(s => [s.action, s.location, s.camNote, s.sound].join(' ').replace(TAG_RE, (m, t) => { if (!personByTag(t)) unknown.add(m); }));
      if (unknown.size) warns.push(`Unknown tags: ${[...unknown].join(', ')}`);
      const diff = sumDur() - state.duration;
      if (Math.abs(diff) > 0.001) warns.push(diff > 0 ? `Scenes run ${fmtS(diff)} s over` : `${fmtS(-diff)} s not covered by scenes`);
      $('outWarn').textContent = warns.join(' · ');
      updateFoldInfo();
    }

    // ---------- TIMELINE ----------
    function renderTimeline() {
      const total = +state.duration || 0, sum = sumDur();
      const scale = Math.max(total, sum, 1);
      const step = scale <= 20 ? 1 : scale <= 60 ? 5 : 10;
      let r = '';
      for (let t = 0; t <= scale + 0.0001; t += step) {
        if (scale > 12 && step === 1 && t % 2 && t !== 0) continue;
        r += `<span style="left:${t / scale * 100}%">${t}s</span>`;
      }
      $('ruler').innerHTML = r;
      const starts = sceneStarts();
      $('track').innerHTML = state.scenes.map((s, i) => {
        const who = [...new Set((s.action.match(TAG_RE) || []).concat(s.dialogue.map(d => personById(d.speaker) ? `<${personById(d.speaker).tag}>` : '').filter(Boolean)))].join(' ');
        const over = starts[i] + (+s.duration || 0) > total + 0.001;
        return `<div class="clip ${s.id === selId ? 'sel' : ''} ${over ? 'over' : ''}" data-id="${s.id}" style="width:${(+s.duration || 0) / scale * 100}%;background:${colorOf(i)}" title="${esc(s.title || 'Scene ' + (i + 1))}">
          <div class="t">${i + 1}. ${esc(s.title || s.shot || 'Scene')}</div>
          <div class="d">${fmtS(starts[i])}–${fmtS(starts[i] + (+s.duration || 0))}s · ${fmtS(+s.duration || 0)}s</div>
          <div class="who">${esc(who)}</div>
          <span class="del" data-del="${s.id}" title="Delete scene" role="button" aria-label="Delete scene">✕</span>
          <div class="handle" data-i="${i}"></div></div>`;
      }).join('') + (sum > total ? `<div class="limit" style="left:${total / scale * 100}%"></div>` : '');
      const diff = sum - total;
      $('btnFit').disabled = !state.scenes.length || Math.abs(diff) <= 0.001;
      $('tlStatus').innerHTML = `scenes ${fmtS(sum)}s / total ${fmtS(total)}s` + (Math.abs(diff) > 0.001 ? ` · <span class="${diff > 0 ? 'err' : 'warn'}">${diff > 0 ? '+' : ''}${fmtS(diff)}s</span>` : ' · <span style="color:var(--ok)">✓</span>');
    }

    $('track').addEventListener('pointerdown', e => {
      const x = e.target.closest('.del');
      if (x) { e.preventDefault(); e.stopPropagation(); deleteScene(x.dataset.del); return; }
      const h = e.target.closest('.handle');
      if (h) {
        e.preventDefault(); e.stopPropagation();
        const i = +h.dataset.i, s = state.scenes[i];
        const trackW = $('track').getBoundingClientRect().width;
        const scale = Math.max(+state.duration, sumDur(), 1);
        const x0 = e.clientX, d0 = +s.duration;
        h.classList.add('drag');
        const move = ev => {
          const nd = Math.max(0.5, round(d0 + (ev.clientX - x0) / trackW * scale));
          if (nd !== s.duration) { s.duration = nd; renderTimeline(); renderOutput(); syncDurationInput(); }
        };
        const up = () => { document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); save(); renderTimeline(); };
        document.addEventListener('pointermove', move); document.addEventListener('pointerup', up);
        return;
      }
      const c = e.target.closest('.clip');
      if (c) { selId = c.dataset.id; renderTimeline(); renderSceneEditor(); updateFoldInfo(); setFold($('sceneCard'), false); }
    });

    // ---------- CAST ----------
    function renderCast() {
      $('cast').innerHTML = state.persons.map(p => `
        <div class="person" data-id="${p.id}">
          <div class="person-head">
            <span style="color:var(--muted);font-family:var(--mono)">&lt;</span>
            <input class="tag-input" data-f="tag" value="${esc(p.tag)}" title="Tag (letters, numbers, - or _)">
            <span style="color:var(--muted);font-family:var(--mono)">&gt;</span>
            <input data-f="name" value="${esc(p.name)}" placeholder="Short name after first mention, e.g. the woman">
            <button class="small danger" data-act="del">✕</button>
          </div>
          <label>Appearance (identity anchors)</label>
          <textarea data-f="desc" rows="2" placeholder="a woman in her early 30s with shoulder-length black hair, red wool coat, silver hoop earrings">${esc(p.desc)}</textarea>
          <div class="row c2">
            <div><label>Voice</label><input data-f="voice" value="${esc(p.voice)}" placeholder="a calm, low voice"></div>
            <div><label>Reference (optional)</label><input data-f="ref" value="${esc(p.ref)}" placeholder="Image 1"></div>
          </div>
        </div>`).join('') || '<p class="hint">No persons yet.</p>';
    }
    $('cast').addEventListener('input', e => {
      const box = e.target.closest('.person'); if (!box) return;
      const p = personById(box.dataset.id), f = e.target.dataset.f;
      if (f === 'tag') {
        const nt = e.target.value.replace(/[^\w-]/g, '');
        if (nt !== e.target.value) e.target.value = nt;
        if (!nt || !/^[a-zA-Z]/.test(nt) || state.persons.some(o => o !== p && o.tag.toLowerCase() === nt.toLowerCase())) { e.target.style.borderColor = 'var(--danger)'; return; }
        e.target.style.borderColor = '';
        renameTag(p.tag, nt); p.tag = nt;
        renderSceneEditor(true);
      } else p[f] = e.target.value;
      save(); renderOutput(); renderTimeline();
    });
    $('cast').addEventListener('click', e => {
      if (e.target.dataset.act !== 'del') return;
      const id = e.target.closest('.person').dataset.id, p = personById(id);
      if (!confirm(`Remove <${p.tag}>? Its tags remain in scene text and will be flagged.`)) return;
      state.persons = state.persons.filter(x => x.id !== id);
      state.scenes.forEach(s => s.dialogue.forEach(d => { if (d.speaker === id) d.speaker = ''; }));
      save(); renderAll();
    });
    function renameTag(oldT, newT) {
      const re = new RegExp(`<${oldT.replace(/[-]/g, '\\-')}>`, 'gi');
      state.scenes.forEach(s => ['action', 'location', 'camNote', 'sound'].forEach(f => s[f] = s[f].replace(re, `<${newT}>`)));
    }
    $('btnAddPerson').onclick = () => {
      const role = ($('newRole').value.trim().toLowerCase().replace(/[^\w-]/g, '') || 'person');
      let n = 1; while (personByTag(role + n)) n++;
      const ord = ['', '', 'second ', 'third ', 'fourth ', 'fifth '][n] ?? `#${n} `;
      state.persons.push({ id: uid(), tag: role + n, name: `the ${ord}${role}`, desc: '', voice: '', ref: '' });
      $('newRole').value = '';
      save(); renderCast(); renderSceneEditor(true); renderOutput(); renderWizard();
      const boxes = $('cast').querySelectorAll('.person'); boxes[boxes.length - 1]?.querySelector('[data-f=desc]').focus();
    };
    $('newRole').addEventListener('keydown', e => { if (e.key === 'Enter') $('btnAddPerson').click(); });

    // ---------- SCENE EDITOR ----------
    function renderSceneEditor(keepFocus) {
      $('sceneTabs').innerHTML = state.scenes.map((s, i) => `<button class="small ${s.id === selId ? 'sel' : ''}" data-id="${s.id}" style="border-left:3px solid ${colorOf(i)}">${i + 1}. ${esc(s.title || 'Scene')}</button>`).join('');
      const s = sel();
      if (!s) { $('sceneEditor').innerHTML = '<p class="hint">No scene selected. Add one from the timeline.</p>'; return; }
      const i = state.scenes.indexOf(s);
      const focusF = keepFocus && $('sceneEditor').contains(document.activeElement) ? document.activeElement.dataset.f : null;
      const chips = state.persons.map(p => `<span class="tagchip" data-tag="${esc(p.tag)}" title="Insert into the last focused text field">&lt;${esc(p.tag)}&gt;</span>`).join('');
      const opt = (list, v, labelFn = x => x || '—') => list.map(x => `<option value="${esc(x)}" ${x === v ? 'selected' : ''}>${esc(labelFn(x))}</option>`).join('');
      $('sceneEditor').innerHTML = `
        <div class="row c3">
          <div><label>Title (timeline only)</label><input data-f="title" value="${esc(s.title)}" placeholder="Scene ${i + 1}"></div>
          <div><label>Duration (s)</label><input type="number" data-f="duration" min="0.5" step="0.5" value="${s.duration}"></div>
          <div><label>Transition in</label><select data-f="transition" ${i === 0 ? 'disabled title="First scene"' : ''}>${opt(Object.keys(TRANSITIONS), s.transition)}</select></div>
        </div>
        <div class="row c3">
          <div><label>Shot size / angle</label><select data-f="shot">${opt(SHOTS, s.shot)}</select></div>
          <div><label>Camera movement</label><select data-f="move">${opt(Object.keys(MOVES), s.move)}</select></div>
          <div><label>Speed</label><select data-f="speed">${opt(Object.keys(SPEEDS), s.speed)}</select></div>
        </div>
        <label>Camera notes</label>
        <input data-f="camNote" value="${esc(s.camNote)}" placeholder="e.g. ending on a tight frame of her hands; rack focus to the background">
        <label>Setting / environment</label>
        <input data-f="location" value="${esc(s.location)}" placeholder="a rain-soaked city street at night (leave empty to keep the previous setting)">
        <label>Action</label>
        <textarea data-f="action" rows="3" placeholder="<woman1> turns toward the window and smiles.">${esc(s.action)}</textarea>
        <div class="chips">${chips || '<span class="hint">Add persons in the Cast panel to get tags here.</span>'}</div>
        <label>Dialogue</label>
        <div data-r="dlgList">${s.dialogue.map((d, k) => `
          <div class="dlg" data-k="${k}">
            <select data-d="speaker"><option value="">(voice)</option>${state.persons.map(p => `<option value="${p.id}" ${p.id === d.speaker ? 'selected' : ''}>&lt;${esc(p.tag)}&gt;</option>`).join('')}</select>
            <input data-d="text" value="${esc(d.text)}" placeholder="Spoken line">
            <button class="small emo" data-dact="emo" title="Delivery tags: pauses, breaths, whisper, laughs …" aria-label="Insert delivery tag">🙂</button>
            <select data-d="emotion" title="Emotion: written into the prompt as words, e.g. says angrily">${Object.keys(EMOTIONS).map(k => `<option value="${k}" ${k === (d.emotion || '') ? 'selected' : ''}>${k || 'emotion…'}</option>`).join('')}</select>
            <label title="Voiceover, speaker off-screen"><input type="checkbox" data-d="vo" ${d.vo ? 'checked' : ''}>VO</label>
            <button class="small danger" data-dact="del">✕</button>
          </div>`).join('')}</div>
        <button class="small" data-r="btnAddLine" style="margin-top:6px">+ Line</button>
        <label>Sound for this shot</label>
        <input data-f="sound" value="${esc(s.sound)}" placeholder="e.g. a door slams, footsteps on gravel">
      `;
      if (focusF) $('sceneEditor').querySelector(`[data-f="${focusF}"]`)?.focus();
    }

    $('sceneTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { selId = b.dataset.id; renderTimeline(); renderSceneEditor(); updateFoldInfo(); } });
    $('sceneEditor').addEventListener('focusin', e => { if (e.target.matches('input[type=text], input:not([type]), textarea') && e.target.dataset.f) lastFocused = e.target; });
    $('sceneEditor').addEventListener('input', e => {
      const s = sel(); if (!s) return;
      const f = e.target.dataset.f, d = e.target.dataset.d;
      if (f) {
        if (f === 'duration') { const v = parseFloat(e.target.value); if (!(v > 0)) return; s.duration = v; }
        else s[f] = e.target.value;
        if (f === 'title') { const tab = $('sceneTabs').querySelector(`[data-id="${s.id}"]`); if (tab) tab.textContent = `${state.scenes.indexOf(s) + 1}. ${s.title || 'Scene'}`; }
      } else if (d) {
        const k = +e.target.closest('.dlg').dataset.k;
        s.dialogue[k][d] = d === 'vo' ? e.target.checked : e.target.value;
      } else return;
      save(); renderOutput(); renderTimeline();
    });
    $('sceneEditor').addEventListener('change', e => { if (e.target.matches('select, input[type=checkbox]')) e.target.dispatchEvent(new Event('input', { bubbles: true })); });
    // Keep focus and text selection in the field when clicking chips / the smiley.
    $('sceneEditor').addEventListener('mousedown', e => { if (e.target.closest('.tagchip, .speech-tag, [data-dact=emo]')) e.preventDefault(); });

    // ---------- SPEECH (DELIVERY) TAGS ----------
    const closeSpeechPanel = () => {
      $('sceneEditor').querySelector('.speech-panel')?.remove();
      $('sceneEditor').querySelectorAll('.emo.on').forEach(b => b.classList.remove('on'));
    };
    function toggleSpeechPanel(row) {
      const wasOpen = row.nextElementSibling?.classList.contains('speech-panel');
      closeSpeechPanel();
      if (wasOpen) return;
      const panel = document.createElement('div');
      panel.className = 'speech-panel';
      panel.innerHTML = SPEECH_TAGS.map(([group, tags, flag]) => `<div class="grp">${esc(group)}</div><div class="tags">${tags.map(([t, desc, kind]) => {
        const label = kind === 'wrap' ? `<${t}>…</${t}>` : `<${t}>`;
        return `<button class="speech-tag ${flag || ''}" data-tag="${esc(t)}" data-kind="${kind || ''}" title="${esc(desc)}">${esc(label)}</button>`;
      }).join('')}</div>`).join('') + '<div class="hint">Click a tag to insert it at the cursor. Wrap tags go around the selected words. Dashed tags are experimental.</div>';
      row.after(panel);
      row.querySelector('.emo').classList.add('on');
      const input = row.querySelector('[data-d=text]');
      if (document.activeElement !== input) { input.focus(); if (!input.dataset.touched) input.setSelectionRange(input.value.length, input.value.length); }
      input.dataset.touched = '1';
    }
    function insertSpeechTag(input, tag, kind) {
      const v = input.value;
      const a = input.selectionStart ?? v.length, b = input.selectionEnd ?? v.length;
      const pre = v.slice(0, a), picked = v.slice(a, b), post = v.slice(b);
      const open = `<${tag}>`, close = `</${tag}>`;
      let ins, caret;
      if (kind === 'wrap') { ins = open + picked + close; caret = picked ? ins.length : open.length; }
      else if (kind === 'closed') { ins = open + close; caret = ins.length; }
      else { ins = open; caret = ins.length; }
      const before = pre && !/\s$/.test(pre) ? ' ' : '';
      const after = /^[\s.,!?…]/.test(post) ? '' : ' ';
      input.value = pre + before + ins + after + post;
      const pos = (pre + before).length + caret + (kind === 'wrap' && !picked ? 0 : after.length);
      input.focus(); input.setSelectionRange(pos, pos);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    $('sceneEditor').addEventListener('focusin', e => { if (e.target.dataset.d === 'text') e.target.dataset.touched = '1'; });
    $('sceneEditor').addEventListener('keydown', e => { if (e.key === 'Escape' && $('sceneEditor').querySelector('.speech-panel')) closeSpeechPanel(); });

    $('sceneEditor').addEventListener('click', e => {
      const s = sel();
      const emo = e.target.closest('[data-dact=emo]');
      const st = e.target.closest('.speech-tag');
      if (emo) { toggleSpeechPanel(emo.closest('.dlg')); return; }
      if (st) {
        const row = st.closest('.speech-panel').previousElementSibling;
        insertSpeechTag(row.querySelector('[data-d=text]'), st.dataset.tag, st.dataset.kind);
        return;
      }
      if (e.target.classList.contains('tagchip')) {
        const el = lastFocused && root.contains(lastFocused) ? lastFocused : $('sceneEditor').querySelector('[data-f=action]');
        const ins = `<${e.target.dataset.tag}>`;
        const a = el.selectionStart ?? el.value.length, b = el.selectionEnd ?? el.value.length;
        const pre = el.value.slice(0, a), needSpace = pre && !/\s$/.test(pre) ? ' ' : '';
        el.value = pre + needSpace + ins + ' ' + el.value.slice(b);
        const pos = (pre + needSpace + ins + ' ').length;
        el.focus(); el.setSelectionRange(pos, pos);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      } else if (e.target.dataset.r === 'btnAddLine') {
        s.dialogue.push({ speaker: state.persons[0]?.id || '', text: '', vo: false });
        save(); renderSceneEditor(); renderOutput();
        const rows = $('dlgList').querySelectorAll('[data-d=text]'); rows[rows.length - 1]?.focus();
      } else if (e.target.dataset.dact === 'del') {
        s.dialogue.splice(+e.target.closest('.dlg').dataset.k, 1);
        save(); renderSceneEditor(); renderOutput(); renderTimeline();
      }
    });

    $('btnAddScene').onclick = () => {
      const rest = state.duration - sumDur();
      const s = newScene(rest >= 0.5 ? round(Math.min(rest, 5)) : 3);
      const idx = state.scenes.findIndex(x => x.id === selId);
      state.scenes.splice(idx >= 0 ? idx + 1 : state.scenes.length, 0, s);
      selId = s.id; save(); renderAll(); setFold($('sceneCard'), false);
      $('sceneEditor').querySelector('[data-f=title]').focus();
    };
    $('btnDup').onclick = () => {
      const s = sel(); if (!s) return;
      const c = JSON.parse(JSON.stringify(s)); c.id = uid(); c.title = s.title ? s.title + ' (copy)' : '';
      state.scenes.splice(state.scenes.indexOf(s) + 1, 0, c); selId = c.id; save(); renderAll();
    };
    function deleteScene(id) {
      const i = state.scenes.findIndex(x => x.id === id); if (i < 0) return;
      const s = state.scenes[i];
      if (!confirm(`Delete scene ${i + 1}${s.title ? ` "${s.title}"` : ''}?`)) return;
      state.scenes.splice(i, 1);
      if (selId === id) selId = state.scenes[Math.min(i, state.scenes.length - 1)]?.id;
      save(); renderAll();
    }
    $('btnDel').onclick = () => { const s = sel(); if (s) deleteScene(s.id); };
    const moveScene = dir => {
      const s = sel(); if (!s) return; const i = state.scenes.indexOf(s), j = i + dir;
      if (j < 0 || j >= state.scenes.length) return;
      [state.scenes[i], state.scenes[j]] = [state.scenes[j], state.scenes[i]]; save(); renderAll();
    };
    $('btnUp').onclick = () => moveScene(-1);
    $('btnDown').onclick = () => moveScene(1);
    $('btnFit').onclick = () => {
      const sum = sumDur(); if (!sum || !state.scenes.length) return;
      const f = state.duration / sum;
      state.scenes.forEach(s => s.duration = Math.max(0.5, round(s.duration * f)));
      const rem = round(state.duration - sumDur()); // put the rounding remainder on the longest scene
      if (rem) { const L = state.scenes.reduce((a, b) => b.duration > a.duration ? b : a); L.duration = Math.max(0.5, L.duration + rem); }
      save(); renderAll();
    };

    // ---------- SCENE WIZARD ----------
    // act(who, plural): default action text for the selected persons (who = "<a> and <b>").
    const PRESETS = {
      establishing: { label: 'Establishing', shot: 'extreme wide shot', move: 'crane down', speed: 'slow', dur: 3,
        act: (w, pl) => w && `${w} ${pl ? 'are' : 'is'} small in the frame, moving through the scene.` },
      dialogue: { label: 'Dialogue', shot: 'medium shot', move: 'static', speed: '', dur: 5, line: true,
        act: (w, pl) => w && (pl ? `${w} talk face to face.` : `${w} speaks, looking just past the camera.`) },
      reaction: { label: 'Reaction close-up', shot: 'close-up', move: 'push in', speed: 'slow', dur: 2,
        act: (w, pl) => w && (pl ? `${w} react; their expressions change slowly.` : `${w} reacts; the expression changes slowly.`) },
      action: { label: 'Action', shot: 'wide shot', move: 'tracking', speed: 'fast', dur: 4,
        act: (w, pl) => w && `${w} ${pl ? 'run' : 'runs'} across the frame.` },
      walk: { label: 'Walk & talk', shot: 'medium shot', move: 'tracking', speed: 'steady', dur: 5, line: true,
        act: (w, pl) => w && (pl ? `${w} walk side by side, talking.` : `${w} walks and talks.`) },
      reveal: { label: 'Reveal', shot: 'wide shot', move: 'pull out', speed: 'slow', dur: 4,
        act: w => w && `The camera reveals ${w}.` },
      pov: { label: 'POV', shot: 'POV shot', move: 'handheld', speed: '', dur: 3, act: () => '' },
      insert: { label: 'Detail insert', shot: 'insert shot', move: 'static', speed: '', dur: 2, act: () => '' },
    };
    let wiz = null;
    const joinTags = tags => { const t = tags.map(x => `<${x}>`); return t.length < 2 ? t.join('') : `${t.slice(0, -1).join(', ')} and ${t[t.length - 1]}`; };
    const wizWho = () => state.persons.filter(p => wiz.who.includes(p.id));
    function wizApplyPreset() {
      const p = PRESETS[wiz.preset], who = wizWho();
      if (!wiz.touched.action) wiz.action = p.act(joinTags(who.map(x => x.tag)), who.length > 1) || '';
      if (!wiz.touched.cam) Object.assign(wiz, { shot: p.shot, move: p.move, speed: p.speed });
      if (!wiz.touched.duration) wiz.duration = p.dur;
      if (!wiz.lines.some(l => l.text.trim())) {
        wiz.lines = p.line ? (who.length ? who.slice(0, 2).map(x => x.id) : ['']).map(speaker => ({ speaker, text: '', emotion: '' })) : [];
      }
    }
    function openWizard() {
      wiz = { preset: 'dialogue', who: [], title: '', location: '', action: '', lines: [], transition: 'cut', where: 'after', touched: {} };
      wizApplyPreset(); renderWizard();
      $('wizard').classList.add('show'); $('btnWizard').classList.add('primary');
      $('wizard').querySelector('[data-w=location]').focus();
    }
    function closeWizard() { wiz = null; $('wizard').classList.remove('show'); $('wizard').innerHTML = ''; $('btnWizard').classList.remove('primary'); }
    function renderWizard() {
      if (!wiz) return;
      const opt = (list, v, labelFn = x => x || '—') => list.map(x => `<option value="${esc(x)}" ${x === v ? 'selected' : ''}>${esc(labelFn(x))}</option>`).join('');
      const rest = round(state.duration - sumDur());
      $('wizard').innerHTML = `
        <h3>✨ Scene wizard <span class="spacer"></span><button class="small" data-wact="close" title="Close (Esc)">✕</button></h3>
        <label>Scene type</label>
        <div class="pills">${Object.entries(PRESETS).map(([k, p]) => `<button class="pill ${k === wiz.preset ? 'on' : ''}" data-wact="preset" data-k="${k}">${esc(p.label)}</button>`).join('')}</div>
        <label>Who is in it</label>
        <div class="chips">${state.persons.map(p => `<span class="tagchip ${wiz.who.includes(p.id) ? 'on' : ''}" data-wact="who" data-id="${p.id}" title="${esc(p.name || '')}">&lt;${esc(p.tag)}&gt;</span>`).join('') || '<span class="hint">No persons yet. Add them in the Cast panel to pick them here.</span>'}</div>
        <div class="row c3">
          <div><label>Shot size / angle</label><select data-w="shot">${opt(SHOTS, wiz.shot)}</select></div>
          <div><label>Camera movement</label><select data-w="move">${opt(Object.keys(MOVES), wiz.move)}</select></div>
          <div><label>Speed</label><select data-w="speed">${opt(Object.keys(SPEEDS), wiz.speed)}</select></div>
        </div>
        <label>Setting / environment</label>
        <input data-w="location" value="${esc(wiz.location)}" placeholder="leave empty to keep the previous setting">
        <label>What happens</label>
        <textarea data-w="action" rows="2" placeholder="<woman1> opens the door and freezes.">${esc(wiz.action)}</textarea>
        <label>Dialogue</label>
        ${wiz.lines.map((l, k) => `
          <div class="wiz-dlg" data-k="${k}">
            <select data-wl="speaker"><option value="">(voice)</option>${state.persons.map(p => `<option value="${p.id}" ${p.id === l.speaker ? 'selected' : ''}>&lt;${esc(p.tag)}&gt;</option>`).join('')}</select>
            <input data-wl="text" value="${esc(l.text)}" placeholder="Spoken line (delivery tags like <pause> work here too)">
            <select data-wl="emotion">${Object.keys(EMOTIONS).map(e => `<option value="${e}" ${e === l.emotion ? 'selected' : ''}>${e || 'emotion…'}</option>`).join('')}</select>
            <button class="small danger" data-wact="delLine">✕</button>
          </div>`).join('')}
        <button class="small" data-wact="addLine" style="margin-top:6px">+ Line</button>
        <div class="row c3">
          <div><label>Title (timeline only)</label><input data-w="title" value="${esc(wiz.title)}" placeholder="${esc(PRESETS[wiz.preset].label)}"></div>
          <div><label>Duration (s)</label><input type="number" data-w="duration" min="0.5" step="0.5" value="${wiz.duration}"></div>
          <div><label>Transition in</label><select data-w="transition">${opt(Object.keys(TRANSITIONS), wiz.transition)}</select></div>
        </div>
        <div class="wiz-actions">
          <button class="primary" data-wact="create">Create scene</button>
          <button data-wact="createEdit" title="Create the scene and open it in the scene editor">Create &amp; edit</button>
          <select data-w="where">${opt(['after', 'end'], wiz.where, x => x === 'after' ? 'after the selected scene' : 'at the end')}</select>
          <span class="hint">${rest > 0 ? `${fmtS(rest)} s of the ${fmtS(+state.duration)} s still free` : `Timeline is full (${fmtS(+state.duration)} s); the new scene will run over`}</span>
        </div>`;
    }
    function createFromWizard(edit) {
      const p = PRESETS[wiz.preset];
      const s = { ...newScene(Math.max(0.5, round(+wiz.duration || p.dur))),
        title: wiz.title.trim() || p.label, shot: wiz.shot, move: wiz.move, speed: wiz.speed,
        location: wiz.location.trim(), action: wiz.action.trim(), transition: wiz.transition,
        dialogue: wiz.lines.filter(l => l.text.trim()).map(l => ({ speaker: l.speaker, text: l.text.trim(), vo: false, emotion: l.emotion })) };
      const idx = state.scenes.findIndex(x => x.id === selId);
      state.scenes.splice(wiz.where === 'after' && idx >= 0 ? idx + 1 : state.scenes.length, 0, s);
      selId = s.id; closeWizard(); save(); renderAll();
      if (edit) { setFold($('sceneCard'), false); $('sceneCard').scrollIntoView({ block: 'nearest' }); }
    }
    $('btnWizard').onclick = () => wiz ? closeWizard() : openWizard();
    $('wizard').addEventListener('click', e => {
      const b = e.target.closest('[data-wact]'); if (!b || !wiz) return;
      const a = b.dataset.wact;
      if (a === 'close') return closeWizard();
      if (a === 'create' || a === 'createEdit') return createFromWizard(a === 'createEdit');
      if (a === 'preset') { wiz.preset = b.dataset.k; wiz.touched.cam = false; wizApplyPreset(); }
      else if (a === 'who') { const id = b.dataset.id; wiz.who = wiz.who.includes(id) ? wiz.who.filter(x => x !== id) : [...wiz.who, id]; wizApplyPreset(); }
      else if (a === 'addLine') wiz.lines.push({ speaker: wiz.who[wiz.lines.length % Math.max(1, wiz.who.length)] || '', text: '', emotion: '' });
      else if (a === 'delLine') wiz.lines.splice(+b.closest('.wiz-dlg').dataset.k, 1);
      renderWizard();
      if (a === 'addLine') [...$('wizard').querySelectorAll('[data-wl=text]')].pop()?.focus();
    });
    $('wizard').addEventListener('input', e => {
      if (!wiz) return;
      const w = e.target.dataset.w, wl = e.target.dataset.wl;
      if (w) {
        wiz[w] = e.target.value;
        if (w === 'action' || w === 'duration') wiz.touched[w] = true;
        if (w === 'shot' || w === 'move' || w === 'speed') wiz.touched.cam = true;
      } else if (wl) wiz.lines[+e.target.closest('.wiz-dlg').dataset.k][wl] = e.target.value;
    });
    $('wizard').addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); closeWizard(); $('btnWizard').focus(); }
      else if (e.key === 'Enter' && e.target.matches('input') && !e.isComposing) { e.preventDefault(); createFromWizard(e.metaKey || e.ctrlKey); }
    });

    // ---------- GLOBAL SETTINGS ----------
    const G = { gDuration: 'duration', gTimeFormat: 'timeFormat', gStyle: 'style', gSoundscape: 'soundscape', gMusic: 'music', gAvoid: 'avoid', gTagMode: 'tagMode',
      gImgUse: 'imgUse', gImgLabel: 'imgLabel', gLastLabel: 'lastLabel', gVidUse: 'vidUse', gVidLabel: 'vidLabel', gPreserve: 'preserve',
    gSpeech: 'speechFormat', gLang: 'language' };
    function syncGlobals() { for (const [id, k] of Object.entries(G)) $(id).value = state[k]; durHint(); syncMode(); }
    function syncMode() {
      const m = state.mode;
      $('gMode').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
      $('panelI2V').classList.toggle('show', m === 'i2v');
      $('panelV2V').classList.toggle('show', m === 'v2v');
      $('panelKeep').classList.toggle('show', keepApplies());
      $('lastWrap').style.visibility = state.imgUse === 'firstlast' ? '' : 'hidden';
      $('modeHint').textContent = m === 't2v' ? ''
        : `Set a person's "Reference" (e.g. ${m === 'i2v' ? 'Image 1' : 'Video 1'}) to name them from the input instead of re-describing them. Upload the files with these names in the tool you use.`;
    }
    $('gMode').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      state.mode = b.dataset.mode; syncMode(); save(); renderOutput();
    });
    function syncDurationInput() { const el = $('sceneEditor').querySelector('[data-f=duration]'); if (el && sel()) el.value = sel().duration; }
    function durHint() {
      const d = +state.duration;
      $('durHint').innerHTML = d < 5 || d > 15 ? `<span class="warn">H3 generates 5–15 s per clip. Longer stories need several generations.</span>` : '';
    }
    for (const [id, k] of Object.entries(G)) {
      $(id).addEventListener('input', e => {
        if (k === 'duration') { const v = Math.round(parseFloat(e.target.value)); if (!(v >= 1)) return; state[k] = v; durHint(); }
        else state[k] = e.target.value;
        if (k === 'imgUse' || k === 'vidUse') syncMode();
        save(); renderOutput(); renderTimeline();
      });
    }
    $('gDuration').addEventListener('change', e => { e.target.value = state.duration; });

    // ---------- IO ----------
    $('btnCopy').onclick = async () => {
      const t = $('output').dataset.text || '';
      try { await navigator.clipboard.writeText(t); } catch {
        const ta = document.createElement('textarea'); ta.value = t; root.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
      }
      const el = $('toast'); el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 1200);
    };
    $('btnExport').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
      a.download = 'h3-prompt-project.json'; a.click(); URL.revokeObjectURL(a.href);
    };
    $('btnImport').onclick = () => $('fileImport').click();
    $('fileImport').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const d = JSON.parse(await f.text());
        const s = d && d.state ? d.state : d; // accept exported state or a node payload
        if (!Array.isArray(s.scenes) || !Array.isArray(s.persons)) throw new Error('missing scenes/persons');
        setState(s); save();
      } catch (err) { alert('Could not import: ' + err.message); }
      e.target.value = '';
    };
    const replaceProject = (next, msg) => { if (!confirm(msg)) return; setState(next); save(); };
    $('btnReset').onclick = () => replaceProject(empty(), 'Clear everything (settings, persons and scenes) and start a new empty project?\n\nThis cannot be undone. Use Export first if you want to keep the current project.');
    $('btnExample').onclick = () => replaceProject(sample(), 'Replace the current project with the example project?\n\nUse Export first if you want to keep the current project.');

    // ---------- FOLDABLE CARDS ----------
    let folds = {};
    try { folds = JSON.parse(localStorage.getItem(FOLD_KEY)) || {}; } catch { /* storage unavailable */ }
    const setFold = (card, collapsed) => {
      card.classList.toggle('collapsed', collapsed);
      card.querySelector(':scope > h2').setAttribute('aria-expanded', String(!collapsed));
      folds[card.dataset.fold] = collapsed;
      try { localStorage.setItem(FOLD_KEY, JSON.stringify(folds)); } catch { /* ignore */ }
    };
    root.querySelectorAll('.card.foldable').forEach(card => {
      const h = card.querySelector(':scope > h2');
      h.tabIndex = 0; h.setAttribute('role', 'button');
      h.title = 'Click to fold / unfold';
      setFold(card, folds[card.dataset.fold] ?? true); // collapsed unless the user opened it
      h.addEventListener('click', e => { if (!e.target.closest('button, input, select')) setFold(card, !card.classList.contains('collapsed')); });
      h.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === h) { e.preventDefault(); setFold(card, !card.classList.contains('collapsed')); } });
    });
    function updateFoldInfo() {
      const modeName = { t2v: 'text → video', i2v: 'image → video', v2v: 'video → video' }[state.mode];
      $('settingsInfo').textContent = `· ${fmtS(+state.duration || 0)} s · ${modeName}`;
      $('castInfo').textContent = '· ' + (state.persons.map(p => `<${p.tag}>`).join(' ') || 'no persons');
      const s = sel();
      $('sceneInfo').textContent = s ? `· ${state.scenes.indexOf(s) + 1}. ${s.title || 'Scene'} (of ${state.scenes.length})` : '· no scene';
    }

    function renderAll() { renderTimeline(); renderCast(); renderSceneEditor(); renderOutput(); renderWizard(); }
    function setState(next) {
      state = normalize(next);
      selId = state.scenes[0]?.id; lastFocused = null; $('newRole').value = ''; closeWizard();
      syncGlobals(); renderAll();
    }

    syncGlobals(); renderAll();
    return { payload, setState, getState: () => state };
  }

  globalThis.H3PromptEditor = { mount, sample, empty };
})();
