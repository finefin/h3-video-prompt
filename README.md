# h3-video-prompt

Timeline editor for **MiniMax H3 (Hailuo 3.0)** video prompts — as a ComfyUI node and as a standalone page.

- Persons with reusable tags (`<woman1>`, `<policeman2>`) that expand to their description in the prompt
- Scenes on a timeline (drag to resize), per-scene shot, camera move, action, dialogue and sound
- Text → video, image → video and video → video modes
- The prompt is rebuilt as readable, timestamped paragraphs on every change

## ComfyUI node

Clone into `ComfyUI/custom_nodes` and restart ComfyUI:

```bash
cd ComfyUI/custom_nodes
git clone https://github.com/finefin/h3-video-prompt
```

Add **H3 Video Prompt Editor** (category `MiniMax/H3`). The whole editor lives inside the node.

| Output | Type | Content |
| --- | --- | --- |
| `prompt` | STRING | the generated prompt |
| `duration` | INT | total duration in whole seconds |
| `aspect_ratio` | STRING | e.g. `16:9` |

The editor state is saved in the workflow. Export / Import move a project between nodes or to the standalone page.

## Standalone page

`index.html` loads the same editor from `web/h3_editor.js`; open it in a browser. Work is kept in the browser's local storage.

## Files

- `web/h3_editor.js` — the editor (UI and prompt generation), shared by both
- `web/h3_video_prompt.js` — ComfyUI frontend extension that puts the editor into the node
- `nodes.py` — backend node; reads prompt, duration and aspect ratio from the editor's data
