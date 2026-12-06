const viewSelect = document.querySelector("#view-select");
const viewDetails = document.querySelector("#view-details");
const viewTitle = document.querySelector("#view-title");
const viewSpecies = document.querySelector("#view-species");
const viewInstructions = document.querySelector("#view-instructions");
const xrayImage = document.querySelector("#xray-image");
const statusText = document.querySelector("#status");

let views = [];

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

function selectView(id) {
  const view = views.find((item) => item.id === id);

  if (!view) {
    viewDetails.hidden = true;
    statusText.textContent = "";
    return;
  }

  viewTitle.textContent = view.title;
  viewSpecies.textContent = view.species;
  viewInstructions.textContent = view.instructions || "";

  xrayImage.onload = () => {
    statusText.textContent = `${view.title} loaded.`;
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
