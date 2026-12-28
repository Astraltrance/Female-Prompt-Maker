// [Original JavaScript code remains exactly the same - no functional changes]
const orderedKeys = [
  "Subject",
  "Body Type",
  "Hair Style",
  "Hair Color",
  "Hair Accessories",
  "Clothing",
  "Common Accessories",
  "Mood",
  "Environment",
  "Lighting",
  "Style",
  "Camera",
];

let data = {};
let categoryRefiners = {};
let matrix = {};
let boosterSlots = {};

async function loadAllData() {
  const files = [
    { name: "data.json", variable: "data" },
    { name: "categoryRefiners.json", variable: "categoryRefiners" },
    { name: "matrix.json", variable: "matrix" },
    { name: "boosterSlots.json", variable: "boosterSlots" },
  ];

  const results = await Promise.allSettled(
    files.map(async (file) => {
      try {
        const response = await fetch(file.name);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        const json = await response.json();
        return { file: file.name, variable: file.variable, data: json };
      } catch (error) {
        throw new Error(`${file.name}: ${error.message}`);
      }
    })
  );

  const failed = results.filter((result) => result.status === "rejected");
  if (failed.length > 0) {
    const errorMessages = failed.map((result) => result.reason.message).join("\n");
    throw new Error(`Failed to load files:\n${errorMessages}`);
  }

  results.forEach((result) => {
    const { variable, data: jsonData } = result.value;
    switch (variable) {
      case "data": data = jsonData; break;
      case "categoryRefiners": categoryRefiners = jsonData; break;
      case "matrix": matrix = jsonData; break;
      case "boosterSlots": boosterSlots = jsonData; break;
    }
  });
}

function showError(message) {
  const errorDiv = document.getElementById("errorMessage");
  errorDiv.style.whiteSpace = "pre-line";
  errorDiv.textContent = message;
  errorDiv.style.display = "block";
  document.getElementById("loadingMessage").style.display = "none";
}

function hideLoadingAndShowUI() {
  document.getElementById("loadingMessage").style.display = "none";
  document.getElementById("errorMessage").style.display = "none";
  
  // Show sections with staggered animation
  const sections = ['controlsSection', 'workflowSection', 'masterSection', 'outputSection'];
  sections.forEach((id, index) => {
    setTimeout(() => {
      document.getElementById(id).style.display = "block";
    }, index * 150);
  });
}

function initControls() {
  const controlsDiv = document.getElementById("controls");
  controlsDiv.innerHTML = "";

  orderedKeys.forEach((key) => {
    const idKey = key.replace(/\s/g, "") + "Select";
    const group = document.createElement("div");
    group.className = "control-group";
    group.innerHTML = `
      <label for="${idKey}">${key}</label>
      <select id="${idKey}"></select>
    `;
    controlsDiv.appendChild(group);

    const sel = group.querySelector("select");
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = `— select ${key} —`;
    placeholder.disabled = true;
    placeholder.selected = true;
    sel.appendChild(placeholder);

    if (data[key]) {
      if (typeof data[key] === "object" && !Array.isArray(data[key])) {
        Object.keys(data[key]).forEach((label) => {
          const optgroup = document.createElement("optgroup");
          optgroup.label = label;
          if (Array.isArray(data[key][label])) {
            data[key][label].forEach((opt) => {
              const o = document.createElement("option");
              o.value = opt;
              o.textContent = opt;
              optgroup.appendChild(o);
            });
          }
          sel.appendChild(optgroup);
        });
      } else if (Array.isArray(data[key])) {
        data[key].forEach((opt) => {
          const o = document.createElement("option");
          o.value = opt;
          o.textContent = opt;
          sel.appendChild(o);
        });
      }
    }

    sel.addEventListener("change", updatePrompt);
  });

  updatePrompt();
}

function updatePrompt() {
  const parts = orderedKeys
    .map((key) => {
      const sel = document.getElementById(key.replace(/\s/g, "") + "Select");
      return sel ? sel.value : "";
    })
    .filter((val) => val && !/^-.+-$/.test(val));
  document.getElementById("promptBox").value = parts.join(", ");
}

function randomizePrompt() {
  orderedKeys.forEach((key) => {
    const select = document.getElementById(key.replace(/\s/g, "") + "Select");
    if (!select) return;

    if (key === "Hair Accessories" || key === "Common Accessories") {
      const milliseconds = new Date().getMilliseconds();
      if (key === "Hair Accessories" && milliseconds % 3 === 0) {
        select.value = "";
        return;
      } else if (key === "Common Accessories" && milliseconds % 5 === 0) {
        select.value = "";
        return;
      }
    }

    const options = Array.from(select.options).filter((o) => !o.disabled && o.value);
    if (options.length > 0) {
      const randomOption = options[Math.floor(Math.random() * options.length)];
      select.value = randomOption.value;
    }
  });
  updatePrompt();
}

function copyToClipboard(text, indicatorId = "copyStatus") {
  return navigator.clipboard.writeText(text)
    .then(() => {
      const indicator = document.getElementById(indicatorId);
      indicator.style.display = indicatorId === "masterCopyIndicator" ? "block" : "inline-flex";
      setTimeout(() => {
        indicator.style.display = "none";
      }, 2000);
    })
    .catch((err) => {
      console.error("Failed to copy text: ", err);
      const textArea = document.createElement("textarea");
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      const indicator = document.getElementById(indicatorId);
      indicator.style.display = indicatorId === "masterCopyIndicator" ? "block" : "inline-flex";
      setTimeout(() => {
        indicator.style.display = "none";
      }, 2000);
    });
}

function getCategoryRefiner(category, value) {
  if (categoryRefiners[category] && categoryRefiners[category][value]) {
    const list = categoryRefiners[category][value];
    return list[Math.floor(Math.random() * list.length)];
  }
  return "";
}

function getStyleMoodLighting(promptText) {
  if (!matrix || Object.keys(matrix).length === 0) {
    return { mood: "", lighting: "" };
  }

  const lowerPrompt = promptText.toLowerCase();
  const key = Object.keys(matrix).find((styleKey) =>
    lowerPrompt.includes(styleKey.toLowerCase())
  );

  if (!key || !matrix[key]) return { mood: "", lighting: "" };

  const { moods = [], lighting = [] } = matrix[key];
  return {
    mood: moods.length > 0 ? moods[Math.floor(Math.random() * moods.length)] : "",
    lighting: lighting.length > 0 ? lighting[Math.floor(Math.random() * lighting.length)] : "",
  };
}

function cleanPhrasing(rawPrompt) {
  let result = rawPrompt;
  result = result.replace(/\bwith ([^,]+), with ([^,]+)/gi, "with $1 and $2");
  result = result.replace(/\bwearing ([^,]+), wearing ([^,]+)/gi, "wearing $1 and $2");
  result = result.replace(/,\s*$/, "");
  result = result.charAt(0).toUpperCase() + result.slice(1);
  if (!result.endsWith(".")) result += ".";
  return result;
}

function fixArticles(text) {
  // Remove double articles like "A a woman" or "A an adult"
  return text.replace(/\b(A|An)\s+(a|an)\s+/gi, (match, first, second) => {
    const nextWord = text.substring(match.length).split(/\s+/)[0];
    const vowelStart = /^[aeiouAEIOU]/.test(nextWord);
    return vowelStart ? "An " : "A ";
  });
}

function buildPromptFromTemplate() {
  const getVal = (label) => {
    const select = document.getElementById(label.replace(/\s/g, "") + "Select");
    return select?.value || "";
  };

  const subject = getVal("Subject");
  const hair = getVal("Hair Style");
  const hairColor = getVal("Hair Color");
  const body = getVal("Body Type");
  const clothing = getVal("Clothing");
  const accessories = getVal("Common Accessories");
  const hairAccessories = getVal("Hair Accessories");
  const environment = getVal("Environment");
  const style = getVal("Style");
  const mood = getVal("Mood");
  const lighting = getVal("Lighting");
  const camera = getVal("Camera");

  const hairRefiner = getCategoryRefiner("Hair Style", hair);
  const clothingRefiner = getCategoryRefiner("Clothing", clothing);
  const accessoryRefiner = getCategoryRefiner("Common Accessories", accessories);
  const hairAccessoryRefiner = getCategoryRefiner("Hair Accessories", hairAccessories);
  const bodyRefiner = getCategoryRefiner("Body Type", body);
  const moodRefiner = getCategoryRefiner("Mood", mood);

  const matrixResult = getStyleMoodLighting(style || "");
  const finalMood = mood || matrixResult.mood;
  const finalLighting = lighting || matrixResult.lighting;

  const appearance = [hairColor, hair, hairRefiner, body, bodyRefiner, clothing, clothingRefiner]
    .filter(Boolean).join(", ");
  const adornment = [hairAccessories, hairAccessoryRefiner, accessories, accessoryRefiner]
    .filter(Boolean).join(", ");
  const scene = environment ? `standing in ${environment}` : "";
  const styleMoodLight = [style, finalMood, moodRefiner, finalLighting]
    .filter(Boolean).join(", ");

  // Clean subject to avoid double articles
  const cleanSubject = subject ? subject.replace(/^(a|an)\s+/i, "") : "woman";
  const firstWord = cleanSubject.split(/\s+/)[0];
  const vowelStart = /^[aeiouAEIOU]/.test(firstWord);
  const article = vowelStart ? "An" : "A";

  const structuredParts = [
    `${article} ${cleanSubject}`,
    appearance ? `${appearance}` : "",
    adornment ? `adorned with ${adornment}` : "",
    scene,
    styleMoodLight ? `in a ${styleMoodLight}` : "",
    camera,
  ].filter(Boolean);

  const rawPrompt = structuredParts.join(", ").replace(/\s+,/g, ",").trim();
  const cleanedPrompt = fixArticles(rawPrompt);
  return cleanPhrasing(cleanedPrompt);
}

function refinePrompt() {
  const box = document.getElementById("promptBox");
  box.value = buildPromptFromTemplate();
  return box.value;
}

function applyStyleMoodMatrix() {
  const box = document.getElementById("promptBox");
  const current = box.value;

  if (!matrix || Object.keys(matrix).length === 0) return;

  const lowerPrompt = current.toLowerCase();
  const styleKey = Object.keys(matrix).find((k) =>
    lowerPrompt.includes(k.toLowerCase())
  );

  if (styleKey && matrix[styleKey]) {
    const { moods = [], lighting = [] } = matrix[styleKey];

    const hasMood = moods.some((m) => current.includes(m));
    if (!hasMood && moods.length > 0) {
      const randomMood = moods[Math.floor(Math.random() * moods.length)];
      box.value += `, ${randomMood}`;
    }

    const hasLighting = lighting.some((l) => current.includes(l));
    if (!hasLighting && lighting.length > 0) {
      const randomLighting = lighting[Math.floor(Math.random() * lighting.length)];
      box.value += `, ${randomLighting}`;
    }
  }
}

function expandDetails() {
  const box = document.getElementById("promptBox");
  const environmentDetails = [
    "with soft atmospheric depth",
    "surrounded by ambient environmental details",
    "with natural lighting effects",
  ];
  const detail = environmentDetails[Math.floor(Math.random() * environmentDetails.length)];
  if (!box.value.toLowerCase().includes(detail.toLowerCase())) {
    box.value += `, ${detail}`;
  }
}

function applyVisualBooster() {
  const box = document.getElementById("promptBox");
  const current = box.value.toLowerCase();
  let added = [];

  if (boosterSlots && Object.keys(boosterSlots).length > 0) {
    Object.entries(boosterSlots).forEach(([slot, options]) => {
      if (!Array.isArray(options)) return;

      const already = options.some((opt) => current.includes(opt.toLowerCase()));
      if (already) return;

      const available = options.filter((opt) => !current.includes(opt.toLowerCase()));
      if (available.length > 0) {
        const pick = available[Math.floor(Math.random() * available.length)];
        added.push(pick);
      }
    });
  }

  if (added.length > 0) {
    box.value += `, ${added.slice(0, 1).join(", ")}`;
  }
}

function setupEventListeners() {
  document.getElementById("copyBtn").addEventListener("click", () => {
    copyToClipboard(document.getElementById("promptBox").value);
  });

  document.getElementById("randomBtn").addEventListener("click", randomizePrompt);
  document.getElementById("refineBtn").addEventListener("click", refinePrompt);
  document.getElementById("styleMoodBtn").addEventListener("click", applyStyleMoodMatrix);
  document.getElementById("detailBtn").addEventListener("click", expandDetails);
  document.getElementById("boosterBtn").addEventListener("click", applyVisualBooster);
  document.getElementById("structuredPromptBtn").addEventListener("click", () => {
    const box = document.getElementById("promptBox");
    box.value = buildPromptFromTemplate();
  });

  document.getElementById("masterGenerateBtn").addEventListener("click", () => {
    randomizePrompt();
    setTimeout(() => {
refinePrompt();
applyStyleMoodMatrix();
expandDetails();
applyVisualBooster();
const finalPrompt = buildPromptFromTemplate();
document.getElementById("promptBox").value = finalPrompt;
copyToClipboard(finalPrompt, "masterCopyIndicator");
    }, 100);
  });

  // 🔧 FIX: toggle advanced section
  const toggle = document.getElementById("advancedToggle");
  const content = document.getElementById("advancedContent");
  const icon = toggle.querySelector(".toggle-icon");

  toggle.addEventListener("click", () => {
    const expanded = content.classList.contains("expanded");
    if (expanded) {
content.classList.remove("expanded");
content.classList.add("collapsed");
icon.classList.remove("expanded");
    } else {
content.classList.remove("collapsed");
content.classList.add("expanded");
icon.classList.add("expanded");
    }
  });
}


document.addEventListener("DOMContentLoaded", async () => {
  try {
    await loadAllData();
    hideLoadingAndShowUI();
    initControls();
    setupEventListeners();
  } catch (err) {
    console.error("Error loading JSON files:", err);
    showError(
      `Error loading data files: ${err.message}<br><br>Please make sure all JSON files (data.json, categoryRefiners.json, matrix.json, boosterSlots.json) are in the same directory as this HTML file.`
    );
  }
});
