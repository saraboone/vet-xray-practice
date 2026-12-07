const viewSelect = document.querySelector("#view-select");
const sectionControls = document.querySelector("#section-controls");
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
const bordersModeButton = document.querySelector("#borders-mode");
const borderEdgeControls = document.querySelector("#border-edge-controls");
const clearBordersButton = document.querySelector("#clear-borders");
const bordersResult = document.querySelector("#borders-result");

const borderElements = {
  top: document.querySelector("#top-border"),
  right: document.querySelector("#right-border"),
  bottom: document.querySelector("#bottom-border"),
  left: document.querySelector("#left-border"),
};

const correctBorderElements = {
  top: document.querySelector("#correct-top-border"),
  right: document.querySelector("#correct-right-border"),
  bottom: document.querySelector("#correct-bottom-border"),
  left: document.querySelector("#correct-left-border"),
};

let views = [];
let activeView = null;
let measurementPoint = null;
let measurementGrade = null;
let centerPoint = null;
let centerGrade = null;
let selectionMode = "measurement";
let borders = { top: null, right: null, bottom: null, left: null };
let activeBorderEdge = "top";
let borderGrades = {};
let draggingBorder = false;

async function loadViews() {
  statusText.textContent = "Loading views...";

  try {
    const response = await fetch("data/views.json");
    if (!response.ok) {
      throw new Error(`Could not load views (${response.status})`);
    }

    const data = await response.json();
    views = data.views;

    const sortedViews = [...views].sort((a, b) =>
      a.title.localeCompare(b.title, undefined, { sensitivity: "base" })
    );

    viewSelect.replaceChildren();
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Select a view";
    placeholder.selected = true;
    viewSelect.append(placeholder);

    for (const view of sortedViews) {
      const option = document.createElement("option");
      option.value = view.id;
      option.textContent = view.title;
      viewSelect.append(option);
    }

    viewSelect.value = "";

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

  const showCorrectOverlay = measurementGrade && !measurementGrade.pass;

  correctMeasurementMarker.style.left = `${(correct.x / imageWidth) * displayedWidth}px`;
  correctMeasurementMarker.style.top = `${(correct.y / imageHeight) * displayedHeight}px`;
  correctMeasurementMarker.hidden = !showCorrectOverlay;

  const diameter = tolerance * 2 * scale;
  measurementToleranceRing.style.left = `${(correct.x / imageWidth) * displayedWidth}px`;
  measurementToleranceRing.style.top = `${(correct.y / imageHeight) * displayedHeight}px`;
  measurementToleranceRing.style.width = `${diameter}px`;
  measurementToleranceRing.style.height = `${diameter}px`;
  measurementToleranceRing.hidden = !showCorrectOverlay;

  clearMeasurementButton.disabled = false;
  measurementCoordinates.textContent = `Measurement point: x ${measurementPoint.x}, y ${measurementPoint.y}`;

  if (measurementGrade) {
    measurementResult.className = `measurement-result ${measurementGrade.pass ? "pass" : "fail"}`;
    measurementResult.textContent = measurementGrade.message;
  }
  updateFeedbackVisibility();
}

function renderCenterMarker() {
  if (!centerPoint || !activeView) {
    centerMarker.hidden = true;
    correctCenterMarker.hidden = true;
    centerToleranceRing.hidden = true;
    centerResult.hidden = true;
    centerResult.className = "point-result center-result";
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

  const showCorrectOverlay = centerGrade && !centerGrade.pass;

  correctCenterMarker.style.left = `${(correct.x / imageWidth) * displayedWidth}px`;
  correctCenterMarker.style.top = `${(correct.y / imageHeight) * displayedHeight}px`;
  correctCenterMarker.hidden = !showCorrectOverlay;

  const diameter = tolerance * 2 * scale;
  centerToleranceRing.style.left = `${(correct.x / imageWidth) * displayedWidth}px`;
  centerToleranceRing.style.top = `${(correct.y / imageHeight) * displayedHeight}px`;
  centerToleranceRing.style.width = `${diameter}px`;
  centerToleranceRing.style.height = `${diameter}px`;
  centerToleranceRing.hidden = !showCorrectOverlay;

  clearCenterButton.disabled = false;
  centerCoordinates.textContent = `Center point: x ${centerPoint.x}, y ${centerPoint.y}`;

  if (centerGrade) {
    const dx = centerPoint.x - correct.x;
    const dy = centerPoint.y - correct.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    centerResult.className = `point-result center-result ${centerGrade.pass ? "pass" : "fail"}`;
    centerResult.textContent = centerGrade.pass
      ? `Correct.`
      : activeView.feedback?.center || "That center location is not correct.";
  }
  updateFeedbackVisibility();
}

function renderBorders() {
  if (!activeView) {
    Object.values(borderElements).forEach((element) => (element.hidden = true));
    Object.values(correctBorderElements).forEach((element) => (element.hidden = true));
    bordersResult.hidden = true;
    borderEdgeControls.hidden = true;
    return;
  }

  const imageWidth = activeView.image.width;
  const imageHeight = activeView.image.height;
  const displayedWidth = imageWrap.clientWidth;
  const displayedHeight = imageWrap.clientHeight;
  const correct = activeView.answer.borders;

  for (const edge of ["top", "right", "bottom", "left"]) {
    const userElement = borderElements[edge];
    const correctElement = correctBorderElements[edge];

    if (borders[edge] !== null) {
      if (edge === "top" || edge === "bottom") {
        userElement.style.top = `${(borders[edge] / imageHeight) * displayedHeight}px`;
      } else {
        userElement.style.left = `${(borders[edge] / imageWidth) * displayedWidth}px`;
      }
      userElement.hidden = false;
    } else {
      userElement.hidden = true;
    }

    const edgeGrade = borderGrades[edge];
    if (borders[edge] !== null && correct[edge] !== null && edgeGrade && !edgeGrade.pass) {
      if (edge === "top" || edge === "bottom") {
        correctElement.style.top = `${(correct[edge] / imageHeight) * displayedHeight}px`;
      } else {
        correctElement.style.left = `${(correct[edge] / imageWidth) * displayedWidth}px`;
      }
      correctElement.hidden = false;
    } else {
      correctElement.hidden = true;
    }
  }

  clearBordersButton.disabled = Object.values(borders).every((value) => value === null);
  borderEdgeControls.hidden = selectionMode !== "borders";

  const grades = Object.values(borderGrades);
  if (grades.length > 0) {
    const incorrect = grades.filter((grade) => !grade.pass);
    if (incorrect.length === 0) {
      bordersResult.className = "point-result pass";
      bordersResult.textContent = "All selected borders are within tolerance.";
    } else {
      bordersResult.className = "point-result fail";
      bordersResult.textContent = incorrect.map((grade) => `${grade.edge}: ${activeView.feedback[grade.edge]}`).join(" ");
    }
  }
  updateFeedbackVisibility();
}

function selectView(id) {
  const view = views.find((item) => item.id === id);

  if (!view) {
    activeView = null;
    measurementPoint = null;
    measurementGrade = null;
    centerPoint = null;
    centerGrade = null;
    borders = { top: null, right: null, bottom: null, left: null };
    borderGrades = {};
    viewDetails.hidden = true;
    sectionControls.hidden = true;
    renderMeasurementMarker();
    renderCenterMarker();
    renderBorders();
    statusText.textContent = "";
    return;
  }

  activeView = view;
  measurementPoint = null;
  measurementGrade = null;
  centerPoint = null;
  centerGrade = null;
  borders = { top: null, right: null, bottom: null, left: null };
  borderGrades = {};
  selectionMode = "measurement";
  measureModeButton.classList.add("active");
  measureModeButton.setAttribute("aria-pressed", "true");
  centerModeButton.classList.remove("active");
  centerModeButton.setAttribute("aria-pressed", "false");
  bordersModeButton.classList.remove("active");
  bordersModeButton.setAttribute("aria-pressed", "false");
  borderEdgeControls.hidden = true;
  viewTitle.textContent = view.title;
  viewSpecies.textContent = view.species;
  viewInstructions.textContent = view.instructions || "";
  renderMeasurementMarker();
  renderCenterMarker();
  renderBorders();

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
  sectionControls.hidden = false;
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
        ? `Correct.`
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
        ? `Correct.`
        : activeView.feedback?.center || "That center location is not correct.",
    };

    renderCenterMarker();
    statusText.textContent = pass ? "Center point correct." : "Center point outside the tolerance radius.";
  } else if (selectionMode === "borders") {
    setBorderFromPoint(x, y);
  }
});

function setBorderFromPoint(x, y) {
  if (!activeView || selectionMode !== "borders") return;

  const edge = activeBorderEdge;
  const value = edge === "top" || edge === "bottom" ? y : x;
  borders[edge] = value;
  const correct = activeView.answer.borders[edge];
  const tolerance = activeView.tolerances.borderPixels;
  const pass = correct !== null && Math.abs(value - correct) <= tolerance;

  borderGrades[edge] = {
    edge,
    pass,
  };

  renderBorders();
  statusText.textContent = pass
    ? `${edge[0].toUpperCase() + edge.slice(1)} border is correct.`
    : `${edge[0].toUpperCase() + edge.slice(1)} border is outside the tolerance.`;
}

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

bordersModeButton.addEventListener("click", () => {
  selectionMode = "borders";
  bordersModeButton.classList.add("active");
  bordersModeButton.setAttribute("aria-pressed", "true");
  measureModeButton.classList.remove("active");
  measureModeButton.setAttribute("aria-pressed", "false");
  centerModeButton.classList.remove("active");
  centerModeButton.setAttribute("aria-pressed", "false");
  borderEdgeControls.hidden = false;
  renderBorders();
  updateFeedbackVisibility();
  statusText.textContent = `Borders mode active. Select or drag the ${activeBorderEdge} border.`;
});

measureModeButton.addEventListener("click", () => {
  selectionMode = "measurement";
  measureModeButton.classList.add("active");
  measureModeButton.setAttribute("aria-pressed", "true");
  centerModeButton.classList.remove("active");
  centerModeButton.setAttribute("aria-pressed", "false");
  bordersModeButton.classList.remove("active");
  bordersModeButton.setAttribute("aria-pressed", "false");
  borderEdgeControls.hidden = true;
  updateFeedbackVisibility();
  statusText.textContent = "Measurement mode active. Click on the image to select the measurement point.";
});

centerModeButton.addEventListener("click", () => {
  selectionMode = "center";
  centerModeButton.classList.add("active");
  centerModeButton.setAttribute("aria-pressed", "true");
  measureModeButton.classList.remove("active");
  measureModeButton.setAttribute("aria-pressed", "false");
  bordersModeButton.classList.remove("active");
  bordersModeButton.setAttribute("aria-pressed", "false");
  borderEdgeControls.hidden = true;
  updateFeedbackVisibility();
  statusText.textContent = "Center mode active. Click on the image to select the central beam point.";
});

for (const edgeButton of document.querySelectorAll(".edge-button")) {
  edgeButton.addEventListener("click", () => {
    activeBorderEdge = edgeButton.dataset.edge;
    document.querySelectorAll(".edge-button").forEach((button) => button.classList.remove("active"));
    edgeButton.classList.add("active");
    statusText.textContent = `${activeBorderEdge[0].toUpperCase() + activeBorderEdge.slice(1)} border selected. Click or drag on the image.`;
  });
}

clearBordersButton.addEventListener("click", () => {
  borders = { top: null, right: null, bottom: null, left: null };
  borderGrades = {};
  renderBorders();
  statusText.textContent = "All collimation borders cleared.";
});

imageWrap.addEventListener("pointerdown", (event) => {
  if (!activeView || selectionMode !== "borders") return;
  draggingBorder = true;
  imageWrap.setPointerCapture(event.pointerId);
});

imageWrap.addEventListener("pointermove", (event) => {
  if (!draggingBorder || !activeView || selectionMode !== "borders") return;

  const rect = imageWrap.getBoundingClientRect();
  const displayedX = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
  const displayedY = Math.max(0, Math.min(rect.height, event.clientY - rect.top));
  const x = Math.round((displayedX / rect.width) * activeView.image.width);
  const y = Math.round((displayedY / rect.height) * activeView.image.height);
  setBorderFromPoint(x, y);
});

imageWrap.addEventListener("pointerup", () => {
  draggingBorder = false;
});

window.addEventListener("resize", fitImageToStage);

function updateFeedbackVisibility() {
  measurementResult.hidden = selectionMode !== "measurement" || !measurementGrade;
  centerResult.hidden = selectionMode !== "center" || !centerGrade;
  bordersResult.hidden = selectionMode !== "borders" || Object.keys(borderGrades).length === 0;
}
