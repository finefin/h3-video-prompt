// ComfyUI frontend extension: renders the H3 editor inside the "H3 Video Prompt Editor" node.
import { app } from "../../scripts/app.js";
import "./h3_editor.js";

const NODE_NAME = "H3VideoPromptEditor";
const DEFAULT_SIZE = [1100, 900];

function markWorkflowChanged() {
  try {
    app.graph?.setDirtyCanvas?.(true, true);
    app.extensionManager?.workflow?.activeWorkflow?.changeTracker?.checkState?.();
  } catch { /* best effort only */ }
}

app.registerExtension({
  name: "h3videoprompt.editor",

  getCustomWidgets() {
    return {
      H3_PROJECT(node, inputName) {
        const host = document.createElement("div");
        host.style.width = "100%";
        host.style.height = "100%";

        let value = "";
        let pending = null;
        const editor = globalThis.H3PromptEditor.mount(host, {
          start: "empty",
          onChange: payload => {
            value = JSON.stringify(payload);
            clearTimeout(pending);
            pending = setTimeout(markWorkflowChanged, 300);
          },
        });
        value = JSON.stringify(editor.payload());

        // Keep wheel scrolling and plain key presses inside the editor instead of the canvas.
        host.addEventListener("wheel", e => {
          const scroller = e.target.closest?.(".output") || host;
          if (scroller.scrollHeight > scroller.clientHeight) e.stopPropagation();
        }, { passive: true });
        host.addEventListener("keydown", e => {
          if (!e.ctrlKey && !e.metaKey) e.stopPropagation();
        });

        const widget = node.addDOMWidget(inputName, "H3_PROJECT", host, {
          getValue: () => value,
          setValue: v => {
            value = typeof v === "string" ? v : JSON.stringify(v ?? "");
            try {
              const data = JSON.parse(value);
              if (data && data.state) editor.setState(data.state);
            } catch { /* keep the current editor content */ }
          },
          getMinHeight: () => 420,
          hideOnZoom: false,
        });
        widget.h3Editor = editor;
        return { widget };
      },
    };
  },

  beforeRegisterNodeDef(nodeType, nodeData) {
    if (nodeData.name !== NODE_NAME) return;
    const onNodeCreated = nodeType.prototype.onNodeCreated;
    nodeType.prototype.onNodeCreated = function () {
      const r = onNodeCreated?.apply(this, arguments);
      this.setSize([Math.max(this.size[0], DEFAULT_SIZE[0]), Math.max(this.size[1], DEFAULT_SIZE[1])]);
      return r;
    };
  },
});
