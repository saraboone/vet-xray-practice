# vet-xray-practice

Short interactive site for practicing veterinary x-ray alignment.

## View and answer-key data

All views and their correct answers are stored in `data/views.json`. Coordinates use the original image's pixels, as defined by `coordinateSpace: "sourcePixels"`.

A view contains:

- `id`, `title`, and `species` for display and routing.
- `image.src`, `image.width`, and `image.height` for the source asset.
- `answer.borders`: the correct top, right, bottom, and left border positions.
- `answer.measurement`: the correct measurement location as one `{ "x", "y" }` point.
- `answer.center`: the correct primary beam center point.
- `tolerances`: allowed source-pixel distance for borders and source-pixel radius for measurement and center answers.
- `feedback`: short feedback shown for each missed or checked selection.

## Running the page

From this directory, start a local static server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`. Keep the server running when changing and testing view data.

## Entering a correct answer

Use the source image's original dimensions rather than the on-screen display dimensions.

```json
{
  "borders": {
    "top": 400,
    "right": 3100,
    "bottom": 2400,
    "left": 350
  },
  "measurement": { "x": 700, "y": 1200 },
  "center": { "x": 1700, "y": 1450 }
}
```

- `top` and `bottom` are y-coordinates.
- `left` and `right` are x-coordinates.
- Point `x` values increase toward the right edge.
- Point `y` values increase toward the bottom edge.
- `x = 0` and `y = 0` are the top-left of the original image.
- `null` means the correct answer has not yet been entered or reviewed.
- `tolerances.measurementPixels` is the radius around the correct measurement point; the user's point is accepted when it falls within that radius.

## Adding a view

1. Add the source image to `images/`.
2. Copy an existing entry in `data/views.json` and assign a unique kebab-case `id`.
3. Set the source image path and original pixel dimensions.
4. Enter the borders, measurement point, and center coordinates.
5. Set `tolerances` for the view.
6. Add feedback text if the view needs specific explanations.

The data should validate against `schema/views.schema.json`. Coordinates for a view must remain within its declared image width and height.
