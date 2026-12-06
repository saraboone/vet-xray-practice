const viewSelect = document.querySelector("#view-select");
const viewDetails = document.querySelector("#view-details");
const viewTitle = document.querySelector("#view-title");
const viewSpecies = document.querySelector("#view-species");
const viewInstructions = document.querySelector("#view-instructions");
const xrayImage = document.querySelector("#xray-image");
const statusText = document.querySelector("#status");
const imageWrap = document.querySelector("#image-wrap");
const measurementMarker = document.querySelector("#measurement-marker");
const correctMarker = document.querySelector("#correct-marker");
const toleranceRing = document.querySelector("#tolerance-ring");
const measurementResult = document.querySelector("#measurement-result");
const clearMeasurementButton = document.querySelector("#clear-measurement");
const measurementCoordinates = document.querySelector("#measurement-coordinates");

let views = [];
let activeView = null;
let measurementPoint = null;
let measurementGrade = null;

async function loadViews() {
  statusText.textContent = "Loading views...";

  try {
    const response = await fetch("data/views.json");
    if (!response.ok) {
      throw new Error(`Could not load views (${response.status})`);
    }

    const data = await response.json();
    views = data.views;

    for (const view of views) {
      const option = document.createElement("option");
      option.value = view.id;
      option.textContent = view.title;
      viewSelect.append(option);
    }

    statusText.textContent = `${views.length} view${views.length === 1 ? "" : "s"} available.`;
  } catch (error) {
    statusText.textContent = error.message;
  }
}

function fitImageToStage() {
  if (!activeView || !xrayImage.naturalWidth || !xrayImage.naturalHeight) {
    return;
  }

  const stageWidth = Math.max(1, document.querySelector(".image-stage").clientWidth - 32);
  const maxHeight = window.innerHeight * 0.78;
  const naturalWidth = activeView.image.width || xrayImage.naturalWidth;
  const naturalHeight = activeView.image.height || xrayImage.naturalHeight;
  const ratio = naturalWidth / naturalHeight;

  let renderedWidth = Math.min(stageWidth, naturalWidth);
  let renderedHeight = renderedWidth / ratio;

  if (renderedHeight > maxHeight) {
    renderedHeight = maxHeight;
    renderedWidth = renderedHeight * ratio;
  }

  imageWrap.style.width = `${renderedWidth}px`;
  imageWrap.style.height = `${renderedHeight}px`;
  xrayImage.style.width = `${renderedWidth}px`;
  xrayImage.style.height = `${renderedHeight}px`;

  renderMeasurementMarker();
}

function renderMeasurementMarker() {
  if (!measurementPoint || !activeView) {
    measurementMarker.hidden = true;
    correctMarker.hidden = true;
    toleranceRing.hidden = true;
    measurementResult.hidden = true;
    measurementResult.className = "measurement-result";
    clearMeasurementButton.disabled = true;
    measurementCoordinates.textContent = "No measurement point selected";
    return;
  }

  const imageWidth = activeView.image.width;
  const imageHeight = activeView.image.height;
  const displayedWidth = imageWrap.clientWidth;
  const displayedHeight = imageWrap.clientHeight;
  const scale = Math.min(displayedWidth / imageWidth, displayedHeight / imageHeight);
  const correct = activeView.answer.measurement;
  const tolerance = activeView.tolerances.measurementPixels;

  measurementMarker.style.left = `${(measurementPoint.x / imageWidth) * displayedWidth}px`;
  measurementMarker.style.top = `${(measurementPoint.y / imageHeight) * displayedHeight}px`;
  measurementMarker.hidden = false;

  correctMarker.style.left = `${(correct.x / imageWidth) * displayedWidth}px`;
  correctMarker.style.top = `${(correct.y / imageHeight) * displayedHeight}px`;
  correctMarker.hidden = false;

  const diameter = tolerance * 2 * scale;
  toleranceRing.style.left = `${(correct.x / imageWidth) * displayedWidth}px`;
  toleranceRing.style.top = `${(correct.y / imageHeight) * displayedHeight}px`;
  toleranceRing.style.width = `${diameter}px`;
  toleranceRing.style.height = `${diameter}px`;
  toleranceRing.hidden = false;

  clearMeasurementButton.disabled = false;
  measurementCoordinates.textContent = `Measurement point: x ${measurementPoint.x}, y ${measurementPoint.y}`;

  if (measurementGrade) {
    measurementResult.hidden = false;
    measurementResult.className = `measurement-result ${measurementGrade.pass ? "pass" : "fail"}`;
    measurementResult.textContent = measurementGrade.message;
  }
}

function selectView(id) {
  const view = views.find((item) => item.id === id);

  if (!view) {
    activeView = null;
    measurementPoint = null;
    measurementGrade = null;
    viewDetails.hidden = true;
    renderMeasurementMarker();
    statusText.textContent = "";
    return;
  }

  activeView = view;
  measurementPoint = null;
  measurementGrade = null;
  viewTitle.textContent = view.title;
  viewSpecies.textContent = view.species;
  viewInstructions.textContent = view.instructions || "";
  renderMeasurementMarker();

  xrayImage.onload = () => {
    fitImageToStage();
    statusText.textContent = `${view.title} loaded. Click the image to place the measurement point.`;
  };
  xrayImage.onerror = () => {
    statusText.textContent = `Could not load image: ${view.image.src}`;
  };

  xrayImage.src = view.image.src;
  xrayImage.alt = `${view.title} source image`;
  viewDetails.hidden = false;
}

viewSelect.addEventListener("change", (event) => selectView(event.target.value));

loadViews();

imageWrap.addEventListener("click", (event) => {
  if (!activeView) {
    return;
  }

  const rect = imageWrap.getBoundingClientRect();
  const displayedX = event.clientX - rect.left;
  const displayedY = event.clientY - rect.top;
  const x = Math.round((displayedX / rect.width) * activeView.image.width);
  const y = Math.round((displayedY / rect.height) * activeView.image.height);

  measurementPoint = { x, y };

  const correct = activeView.answer.measurement;
  const tolerance = activeView.tolerances.measurementPixels;
  const dx = x - correct.x;
  const dy = y - correct.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  const pass = distance <= tolerance;

  measurementGrade = {
    pass,
    message: pass
      ? `Correct — ${Math.round(distance)} px from the measurement location (within the ${tolerance} px tolerance).`
      : activeView.feedback?.measurement || "That measurement location is not correct.",
  };

  renderMeasurementMarker();
  statusText.textContent = pass ? "Measurement point correct." : "Measurement point outside the tolerance radius.";
});

clearMeasurementButton.addEventListener("click", () => {
  measurementPoint = null;
  measurementGrade = null;
  renderMeasurementMarker();
  statusText.textContent = "Measurement point cleared.";
});

window.addEventListener("resize", fitImageToStage);
