const viewSelect = document.querySelector("#view-select");
const viewDetails = document.querySelector("#view-details");
const viewTitle = document.querySelector("#view-title");
const viewSpecies = document.querySelector("#view-species");
const viewInstructions = document.querySelector("#view-instructions");
const xrayImage = document.querySelector("#xray-image");
const statusText = document.querySelector("#status");
const imageWrap = document.querySelector("#image-wrap");
const measurementMarker = document.querySelector("#measurement-marker");
const correctMeasurementMarker = document.querySelector("#correct-measurement-marker");
const measurementToleranceRing = document.querySelector("#measurement-tolerance-ring");
const centerMarker = document.querySelector("#center-marker");
const correctCenterMarker = document.querySelector("#correct-center-marker");
const centerToleranceRing = document.querySelector("#center-tolerance-ring");
const measurementResult = document.querySelector("#measurement-result");
const centerResult = document.querySelector("#center-result");
const clearMeasurementButton = document.querySelector("#clear-measurement");
const clearCenterButton = document.querySelector("#clear-center");
const measurementCoordinates = document.querySelector("#measurement-coordinates");
const centerCoordinates = document.querySelector("#center-coordinates");
const measureModeButton = document.querySelector("#measure-mode");
const centerModeButton = document.querySelector("#center-mode");

let views = [];
let activeView = null;
let measurementPoint = null;
let measurementGrade = null;
let centerPoint = null;
let centerGrade = null;
let selectionMode = "measurement";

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
  renderCenterMarker();
}

function renderMeasurementMarker() {
  if (!measurementPoint || !activeView) {
    measurementMarker.hidden = true;
    correctMeasurementMarker.hidden = true;
    measurementToleranceRing.hidden = true;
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

  correctMeasurementMarker.style.left = `${(correct.x / imageWidth) * displayedWidth}px`;
  correctMeasurementMarker.style.top = `${(correct.y / imageHeight) * displayedHeight}px`;
  correctMeasurementMarker.hidden = false;

  const diameter = tolerance * 2 * scale;
  measurementToleranceRing.style.left = `${(correct.x / imageWidth) * displayedWidth}px`;
  measurementToleranceRing.style.top = `${(correct.y / imageHeight) * displayedHeight}px`;
  measurementToleranceRing.style.width = `${diameter}px`;
  measurementToleranceRing.style.height = `${diameter}px`;
  measurementToleranceRing.hidden = false;

  clearMeasurementButton.disabled = false;
  measurementCoordinates.textContent = `Measurement point: x ${measurementPoint.x}, y ${measurementPoint.y}`;

  if (measurementGrade) {
    measurementResult.hidden = false;
    measurementResult.className = `measurement-result ${measurementGrade.pass ? "pass" : "fail"}`;
    measurementResult.textContent = measurementGrade.message;
  }
}

function renderCenterMarker() {
  if (!centerPoint || !activeView) {
    centerMarker.hidden = true;
    correctCenterMarker.hidden = true;
    centerToleranceRing.hidden = true;
    centerResult.hidden = true;
    centerResult.className = "center-result";
    clearCenterButton.disabled = true;
    centerCoordinates.textContent = "No center point selected";
    return;
  }

  const imageWidth = activeView.image.width;
  const imageHeight = activeView.image.height;
  const displayedWidth = imageWrap.clientWidth;
  const displayedHeight = imageWrap.clientHeight;
  const scale = Math.min(displayedWidth / imageWidth, displayedHeight / imageHeight);
  const correct = activeView.answer.center;
  const tolerance = activeView.tolerances.centerPixels;

  centerMarker.style.left = `${(centerPoint.x / imageWidth) * displayedWidth}px`;
  centerMarker.style.top = `${(centerPoint.y / imageHeight) * displayedHeight}px`;
  centerMarker.hidden = false;

  correctCenterMarker.style.left = `${(correct.x / imageWidth) * displayedWidth}px`;
  correctCenterMarker.style.top = `${(correct.y / imageHeight) * displayedHeight}px`;
  correctCenterMarker.hidden = false;

  const diameter = tolerance * 2 * scale;
  centerToleranceRing.style.left = `${(correct.x / imageWidth) * displayedWidth}px`;
  centerToleranceRing.style.top = `${(correct.y / imageHeight) * displayedHeight}px`;
  centerToleranceRing.style.width = `${diameter}px`;
  centerToleranceRing.style.height = `${diameter}px`;
  centerToleranceRing.hidden = false;

  clearCenterButton.disabled = false;
  centerCoordinates.textContent = `Center point: x ${centerPoint.x}, y ${centerPoint.y}`;

  if (centerGrade) {
    centerResult.hidden = false;
    centerResult.className = `center-result ${centerGrade.pass ? "pass" : "fail"}`;
    centerResult.textContent = centerGrade.message;
  }
}

function selectView(id) {
  const view = views.find((item) => item.id === id);

  if (!view) {
    activeView = null;
    measurementPoint = null;
    measurementGrade = null;
    centerPoint = null;
    centerGrade = null;
    viewDetails.hidden = true;
    renderMeasurementMarker();
    renderCenterMarker();
    statusText.textContent = "";
    return;
  }

  activeView = view;
  measurementPoint = null;
  measurementGrade = null;
  centerPoint = null;
  centerGrade = null;
  selectionMode = "measurement";
  measureModeButton.classList.add("active");
  measureModeButton.setAttribute("aria-pressed", "true");
  centerModeButton.classList.remove("active");
  centerModeButton.setAttribute("aria-pressed", "false");
  viewTitle.textContent = view.title;
  viewSpecies.textContent = view.species;
  viewInstructions.textContent = view.instructions || "";
  renderMeasurementMarker();
  renderCenterMarker();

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

  if (selectionMode === "measurement") {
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
  } else if (selectionMode === "center") {
    centerPoint = { x, y };

    const correct = activeView.answer.center;
    const tolerance = activeView.tolerances.centerPixels;
    const dx = x - correct.x;
    const dy = y - correct.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const pass = distance <= tolerance;

    centerGrade = {
      pass,
      message: pass
        ? `Correct — ${Math.round(distance)} px from the center location (within the ${tolerance} px tolerance).`
        : activeView.feedback?.center || "That center location is not correct.",
    };

    renderCenterMarker();
    statusText.textContent = pass ? "Center point correct." : "Center point outside the tolerance radius.";
  }
});

clearMeasurementButton.addEventListener("click", () => {
  measurementPoint = null;
  measurementGrade = null;
  renderMeasurementMarker();
  statusText.textContent = "Measurement point cleared.";
});

clearCenterButton.addEventListener("click", () => {
  centerPoint = null;
  centerGrade = null;
  renderCenterMarker();
  statusText.textContent = "Center point cleared.";
});

measureModeButton.addEventListener("click", () => {
  selectionMode = "measurement";
  measureModeButton.classList.add("active");
  measureModeButton.setAttribute("aria-pressed", "true");
  centerModeButton.classList.remove("active");
  centerModeButton.setAttribute("aria-pressed", "false");
  statusText.textContent = "Measurement mode active. Click on the image to select the measurement point.";
});

centerModeButton.addEventListener("click", () => {
  selectionMode = "center";
  centerModeButton.classList.add("active");
  centerModeButton.setAttribute("aria-pressed", "true");
  measureModeButton.classList.remove("active");
  measureModeButton.setAttribute("aria-pressed", "false");
  statusText.textContent = "Center mode active. Click on the image to select the central beam point.";
});

window.addEventListener("resize", fitImageToStage);
