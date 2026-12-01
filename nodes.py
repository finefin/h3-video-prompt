"""ComfyUI node: H3 Video Prompt Editor.

The whole editor runs in the browser as a custom widget (see web/h3_video_prompt.js).
Its value is a JSON string that already contains the generated prompt, so the backend
only has to read it. That keeps the prompt identical to what the editor shows.
"""

import json

PROJECT_TYPE = "H3_PROJECT"


class H3VideoPromptEditor:
    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {"project": (PROJECT_TYPE, {})}}

    RETURN_TYPES = ("STRING", "INT", "STRING")
    RETURN_NAMES = ("prompt", "duration", "aspect_ratio")
    OUTPUT_TOOLTIPS = (
        "The generated H3 prompt (paragraphs separated by blank lines).",
        "Total duration in whole seconds.",
        "Aspect ratio chosen in the editor, e.g. 16:9.",
    )
    FUNCTION = "build"
    CATEGORY = "MiniMax/H3"
    DESCRIPTION = "Timeline editor for MiniMax H3 (Hailuo 3.0) video prompts with reusable character tags like <woman1>."

    @staticmethod
    def parse(project):
        if isinstance(project, dict):
            return project
        if not project or not str(project).strip():
            raise ValueError("H3 Video Prompt Editor: the project is empty. Open the node and add at least one scene.")
        try:
            data = json.loads(project)
        except json.JSONDecodeError as e:
            raise ValueError(f"H3 Video Prompt Editor: could not read the project data ({e}).") from e
        if not isinstance(data, dict):
            raise ValueError("H3 Video Prompt Editor: the project data has an unexpected format.")
        return data

    def build(self, project):
        data = self.parse(project)
        prompt = str(data.get("prompt") or "")
        try:
            duration = max(1, int(round(float(data.get("duration") or 0))))
        except (TypeError, ValueError):
            duration = 1
        aspect = str(data.get("aspect") or "16:9")
        return (prompt, duration, aspect)


NODE_CLASS_MAPPINGS = {"H3VideoPromptEditor": H3VideoPromptEditor}
NODE_DISPLAY_NAME_MAPPINGS = {"H3VideoPromptEditor": "H3 Video Prompt Editor"}
