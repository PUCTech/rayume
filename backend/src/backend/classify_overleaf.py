"""Tags each imported Overleaf template's shape (layout, color, density, language, ats) from its preview image.

Run from backend/: uv run python -m backend.classify_overleaf   (needs OPENROUTER_API_KEY and an AI_MODEL that reads images)

The gallery's filters only match templates whose shape is set, and nobody is tagging 300 templates
by hand. The model looks at frontend/public/previews/<id>.jpg and answers in a fixed schema; the
answers go to scripts/overleaf/shapes.json (committed, so they can be reviewed and corrected by hand),
which load_overleaf.py writes to the templates table. Ids already in the file are skipped, so a run
that hits the quota can simply be started again.
"""

import base64
import json
import sys
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, Field, ValidationError

from .ai import generate_json

REPO_ROOT = Path(__file__).parents[3]
MANIFEST = REPO_ROOT / "scripts" / "overleaf" / "data" / "manifest.jsonl"
PREVIEWS = REPO_ROOT / "frontend" / "public" / "previews"
SHAPES = REPO_ROOT / "scripts" / "overleaf" / "shapes.json"


class Shape(BaseModel):
    layout: Literal["One column", "Two column"]
    color: Literal["Black & white", "Color"]
    density: Literal["Compact", "Roomy"]
    language: str = Field(max_length=30)
    ats: bool


SYSTEM = """You classify the first page of a resume template from its image, for a gallery's filters.
- layout: "Two column" only if two independent blocks of content run side by side (a sidebar with its own
  sections next to the main body). Section titles or dates in a left margin beside one body are "One column".
- color: "Color" if any text, rule, heading or shape is clearly coloured (blue, red, green...), else
  "Black & white"; greys and near-black blue-greys count as "Black & white".
- density: "Compact" if the page is mostly filled with small text and tight spacing, "Roomy" if it has generous whitespace.
- language: the language the resume's text is written in, by its English name ("English", "Chinese", "German"...).
- ats: true only if an applicant tracking system can read it top to bottom without losing anything: one column,
  no photo, no text in graphics or icons alone, no tables or text boxes holding the body, standard section headings."""


def main() -> int:
    shapes: dict[str, dict] = json.loads(SHAPES.read_text()) if SHAPES.exists() else {}
    ids = [json.loads(line)["id"] for line in MANIFEST.read_text().splitlines()]
    todo = [i for i in dict.fromkeys(ids) if i not in shapes and (PREVIEWS / f"{i}.jpg").exists()]
    print(f"{len(shapes)} tagged, {len(todo)} to go")
    for n, id_ in enumerate(todo, 1):
        jpeg = base64.b64encode((PREVIEWS / f"{id_}.jpg").read_bytes()).decode()
        image = {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{jpeg}"}}
        try:
            text, _ = generate_json(system=SYSTEM, contents=[image, {"type": "text", "text": "Classify this resume template."}],
                                    schema=Shape.model_json_schema(), max_tokens=2000, timeout_s=60)
            shape = Shape.model_validate_json(text or "")
        except ValidationError as e:
            print(f"  {id_}: bad answer, skipped ({e.errors()[0]['msg']})")
            continue
        except Exception as e:  # quota or network: keep what we have, rerun later
            print(f"  stopped at {id_}: {e}")
            break
        # a two-column body is never ATS-friendly, whatever the model says
        shapes[id_] = shape.model_dump() | ({"ats": False} if shape.layout == "Two column" else {})
        SHAPES.write_text(json.dumps(shapes, indent=1, sort_keys=True) + "\n")
        if n % 25 == 0:
            print(f"  {n}/{len(todo)}")
    print(f"{len(shapes)} tagged in {SHAPES}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
