function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderWagesTable(data) {
  const body = document.getElementById("wages-body");
  if (!body) {
    return;
  }

  const lines = [];
  const residentialBenefitsMap = {};
  let rowCounter = 0;

  for (const level of data.levels) {
    lines.push(
      `<tr class="level-row"><td colspan="7">${escapeHtml(level.level)} - ${escapeHtml(level.title)}</td></tr>`
    );

    const levelMatch = String(level.level).match(/Level\s+(\d+)/i);
    const levelNumber = levelMatch ? Number(levelMatch[1]) : null;
    const nextLevel = levelNumber !== null ? levelNumber + 1 : null;

    const requirementTag = levelNumber === 1
      ? `<button type="button" class="requirement-tag open-class-gate" data-gate="level-2">Required to Advance to Level 2</button>`
      : levelNumber === 2
        ? `<button type="button" class="requirement-tag open-class-gate" data-gate="level-3">Required to Advance to Level 3</button>`
        : levelNumber === 3
          ? `<span class="requirement-tag">No further classes required</span>`
          : "";

    const classList = level.classesRequired && level.classesRequired.length > 0
      ? `${requirementTag}<ul>${level.classesRequired.map((entry) => `<li>${escapeHtml(entry)}</li>`).join("")}</ul>`
      : (nextLevel ? `${requirementTag}<span>No class gate listed for this level.</span>` : "");

    level.rows.forEach((row, idx) => {
      const rowId = `res-benefit-${rowCounter}`;
      rowCounter += 1;

      const benefitProfile = row.benefitProfile && data.benefitProfiles
        ? data.benefitProfiles[row.benefitProfile]
        : null;

      if (benefitProfile) {
        residentialBenefitsMap[rowId] = {
          classification: row.classification,
          title: benefitProfile.title,
          subtitle: benefitProfile.subtitle,
          items: benefitProfile.items,
          note: benefitProfile.note
        };
      }

      const benefitsButton = benefitProfile
        ? `<button type="button" class="btn table-btn open-residential-benefits" data-id="${escapeHtml(rowId)}">View Benefits</button>`
        : "<span class=\"fine-print\">No benefits profile</span>";

      lines.push(
        `<tr>
          <td class="level-cell">${escapeHtml(level.level)}</td>
          <td>${escapeHtml(row.classification)}</td>
          <td>${escapeHtml(row.milestone)}</td>
          <td class="rate">${formatCurrency(row.currentRate)}</td>
          <td class="rate">${formatCurrency(row.rate20260601)}</td>
          <td>${idx === 0 ? classList : ""}</td>
          <td>${benefitsButton.replace("View Benefits", "View")}</td>
        </tr>`
      );
    });
  }

  body.innerHTML = lines.join("");

  const updatedOn = document.getElementById("updated-on");
  if (updatedOn && data.updatedOn) {
    updatedOn.textContent = `Last updated: ${escapeHtml(data.updatedOn)}`;
  }

  wireResidentialBenefitsModal(residentialBenefitsMap);
}

function showResidentialBenefitsModal(benefitData) {
  const modal = document.getElementById("residential-benefits-modal");
  const title = document.getElementById("residential-benefits-title");
  const subtitle = document.getElementById("residential-benefits-subtitle");
  const content = document.getElementById("residential-benefits-content");

  if (!modal || !title || !subtitle || !content || !benefitData) {
    return;
  }

  title.textContent = `${benefitData.classification} Benefits`;
  subtitle.textContent = benefitData.subtitle || "Residential benefits details";

  const items = Array.isArray(benefitData.items) ? benefitData.items : [];
  const list = items.length > 0
    ? items.map((entry) => `<li>${escapeHtml(entry)}</li>`).join("")
    : "<li>No benefits details available yet.</li>";
  const note = benefitData.note ? `<p>${escapeHtml(benefitData.note)}</p>` : "";

  content.innerHTML = `
    <ul class="benefit-list">${list}</ul>
    ${note}
  `;

  modal.hidden = false;
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
}

function wireResidentialBenefitsModal(benefitsMap) {
  const modal = document.getElementById("residential-benefits-modal");
  const close = document.getElementById("residential-benefits-close");

  if (!modal || !close) {
    return;
  }

  document.querySelectorAll(".open-residential-benefits").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      const id = button.getAttribute("data-id");
      if (id && benefitsMap[id]) {
        showResidentialBenefitsModal(benefitsMap[id]);
      }
    });
  });

  function closeModal() {
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
  }

  close.onclick = closeModal;

  modal.onclick = (event) => {
    if (event.target === modal) {
      closeModal();
    }
  };

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) {
      closeModal();
    }
  });
}

function showClassGateModal(gate) {
  const modal = document.getElementById("class-gate-modal");
  const title = document.getElementById("class-gate-title");
  const subtitle = document.getElementById("class-gate-subtitle");
  const content = document.getElementById("class-gate-content");

  if (!modal || !title || !subtitle || !content || !gate) {
    return;
  }

  title.textContent = gate.title;
  subtitle.textContent = gate.subtitle;

  const list = Array.isArray(gate.classes) && gate.classes.length > 0
    ? gate.classes.map((entry) => `<li>${escapeHtml(entry)}</li>`).join("")
    : "<li>No class requirements listed.</li>";

  content.innerHTML = `
    <ul class="benefit-list">${list}</ul>
    <span class="class-gate-note">${escapeHtml(gate.note)}</span>
  `;

  modal.hidden = false;
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
}

function wireClassGateModal(gates) {
  const modal = document.getElementById("class-gate-modal");
  const close = document.getElementById("class-gate-close");

  if (!modal || !close || !gates) {
    return;
  }

  if (modal.dataset.wired === "true") {
    return;
  }
  modal.dataset.wired = "true";

  document.querySelectorAll(".open-class-gate").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      const gateId = button.getAttribute("data-gate");
      const gate = gates[gateId];
      if (gate) {
        showClassGateModal(gate);
      }
    });
  });

  function closeModal() {
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
  }

  close.addEventListener("click", closeModal);

  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) {
      closeModal();
    }
  });
}

async function loadResidentialWages() {
  const body = document.getElementById("wages-body");
  if (!body) {
    return;
  }

  try {
    const response = await fetch("../data/wages.json", { cache: "no-cache" });
    if (!response.ok) {
      throw new Error(`Failed to load wages data (${response.status})`);
    }

    const data = await response.json();
    renderWagesTable(data);

    const level1 = data.levels.find((entry) => String(entry.level).toLowerCase() === "level 1");
    const level2 = data.levels.find((entry) => String(entry.level).toLowerCase() === "level 2");

    const gates = {
      "level-2": {
        title: "Required Classes to Advance to Level 2",
        subtitle: "Complete these Level 1 classes before Level 2 advancement.",
        classes: level1 && Array.isArray(level1.classesRequired) ? level1.classesRequired : [],
        note: "Advancement gate: all classes listed are required."
      },
      "level-3": {
        title: "Required Classes to Advance to Level 3",
        subtitle: "Complete these Level 2 classes before Level 3 advancement.",
        classes: level2 && Array.isArray(level2.classesRequired) ? level2.classesRequired : [],
        note: "Advancement gate: all classes listed are required."
      }
    };

    const modal = document.getElementById("class-gate-modal");
    if (modal) {
      modal.dataset.wired = "";
    }
    wireClassGateModal(gates);
  } catch (error) {
    if (body) {
      body.innerHTML = "<tr><td colspan=\"7\">Unable to load wage data. Check docs/data/wages.json.</td></tr>";
    }
    console.error(error);
  }
}

function showBenefitsModal(classification) {
  const modal = document.getElementById("benefits-modal");
  const title = document.getElementById("benefits-title");
  const subtitle = document.getElementById("benefits-subtitle");
  const content = document.getElementById("benefits-content");

  if (!modal || !title || !subtitle || !content) {
    return;
  }

  title.textContent = `${classification.name} Benefits Snapshot`;
  subtitle.textContent = "Quick view for recruiter conversations";

  const benefits = Array.isArray(classification.benefits) ? classification.benefits : [];
  const chips = benefits.length > 0
    ? benefits.map((item) => `<li>${escapeHtml(item)}</li>`).join("")
    : "<li>No benefits details available yet for this classification.</li>";
  const notes = classification.benefitNotes
    ? `<p>${escapeHtml(classification.benefitNotes)}</p>`
    : "";

  content.innerHTML = `
    <ul class="benefit-list">${chips}</ul>
    ${notes}
  `;

  modal.hidden = false;
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
}

function wireInsideModal(classifications) {
  const modal = document.getElementById("benefits-modal");
  const close = document.getElementById("benefits-close");
  if (!modal || !close) {
    return;
  }

  if (modal.dataset.wired === "true") {
    return;
  }
  modal.dataset.wired = "true";

  document.querySelectorAll(".open-benefits").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      const targetId = button.getAttribute("data-id");
      const classification = classifications.find((entry) => entry.id === targetId);
      if (classification) {
        showBenefitsModal(classification);
      }
    });
  });

  function closeModal() {
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
  }

  close.addEventListener("click", closeModal);

  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) {
      closeModal();
    }
  });
}

function renderInsideWagesTable(data) {
  const apprenticeBody = document.getElementById("apprentice-wages-body");
  const journeymanBody = document.getElementById("journeyman-wages-body");
  const foremanBody = document.getElementById("foreman-wages-body");

  if (!apprenticeBody && !journeymanBody && !foremanBody) {
    return;
  }

  const progressionRequirements = {
    "apprentice-1": "Completion of 1000 hours",
    "apprentice-2": "Completion of 1000 hours and 1 year of school",
    "apprentice-3": "Completion of 1500 hours and 1 year of school",
    "apprentice-4": "Completion of 1500 hours and 1 year of school",
    "apprentice-5": "Completion of 1500 hours and 1 year of school",
    "apprentice-6": "Completion of 1500 hours and 1 year of school"
  };

  if (!data.classifications || data.classifications.length === 0) {
    if (apprenticeBody) {
      apprenticeBody.innerHTML = "<tr><td colspan=\"6\">Inside wage rows are ready for import. Add classifications to docs/data/inside-wages.json.</td></tr>";
    }
    if (journeymanBody) {
      journeymanBody.innerHTML = "<tr><td colspan=\"4\">Inside wage rows are ready for import. Add classifications to docs/data/inside-wages.json.</td></tr>";
    }
    if (foremanBody) {
      foremanBody.innerHTML = "<tr><td colspan=\"5\">Inside wage rows are ready for import. Add classifications to docs/data/inside-wages.json.</td></tr>";
    }
    return;
  }

  const apprentices = data.classifications.filter((entry) => entry.id.startsWith("apprentice-"));
  const journeyman = data.classifications.filter((entry) => entry.id === "journeyman");
  const foremen = data.classifications.filter((entry) => entry.id.startsWith("foreman-"));

  const apprenticeRows = apprentices.map((classification) => {
    const match = classification.name.match(/(\d+(?:st|nd|rd|th)\s+Period)\s+Apprentice\s+\((\d+%)\)/i);
    const period = match ? match[1] : classification.name;
    const scale = match ? match[2] : "-";
    const requirement = progressionRequirements[classification.id] || "See apprentice policies";

    return `
    <tr>
      <td>${escapeHtml(period)}</td>
      <td>${escapeHtml(scale)}</td>
      <td class="rate">${formatCurrency(classification.currentRate)}</td>
      <td class="rate">${formatCurrency(classification.rate20260601)}</td>
      <td>${escapeHtml(requirement)}</td>
      <td><button type="button" class="btn table-btn open-benefits" data-id="${escapeHtml(classification.id)}">View</button></td>
    </tr>`;
  });

  const journeymanRows = journeyman.map((classification) => `
    <tr>
      <td><button type="button" class="classification-link open-benefits" data-id="${escapeHtml(classification.id)}">${escapeHtml(classification.name)}</button></td>
      <td class="rate">${formatCurrency(classification.currentRate)}</td>
      <td class="rate">${formatCurrency(classification.rate20260601)}</td>
      <td><button type="button" class="btn table-btn open-benefits" data-id="${escapeHtml(classification.id)}">View</button></td>
    </tr>
  `);

  const foremanRows = foremen.map((classification) => {
    const premiumMatch = classification.name.match(/\(([^)]*\+\d+%)\)/);
    const premium = premiumMatch ? premiumMatch[1].replace(/.*(\+\d+%)/, "$1") : "-";

    return `
    <tr>
      <td><button type="button" class="classification-link open-benefits" data-id="${escapeHtml(classification.id)}">${escapeHtml(classification.name)}</button></td>
      <td>${escapeHtml(premium)}</td>
      <td class="rate">${formatCurrency(classification.currentRate)}</td>
      <td class="rate">${formatCurrency(classification.rate20260601)}</td>
      <td><button type="button" class="btn table-btn open-benefits" data-id="${escapeHtml(classification.id)}">View</button></td>
    </tr>`;
  });

  if (apprenticeBody) {
    apprenticeBody.innerHTML = apprenticeRows.length > 0
      ? apprenticeRows.join("")
      : "<tr><td colspan=\"6\">No apprenticeship rows found in data.</td></tr>";
  }

  if (journeymanBody) {
    journeymanBody.innerHTML = journeymanRows.length > 0
      ? journeymanRows.join("")
      : "<tr><td colspan=\"4\">No Journeyman rows found in data.</td></tr>";
  }

  if (foremanBody) {
    foremanBody.innerHTML = foremanRows.length > 0
      ? foremanRows.join("")
      : "<tr><td colspan=\"5\">No Foreman rows found in data.</td></tr>";
  }

  const modal = document.getElementById("benefits-modal");
  if (modal) {
    modal.dataset.wired = "";
  }

  const updatedOn = document.getElementById("inside-updated-on");
  if (updatedOn) {
    const parts = [];
    if (data.updatedOn) {
      parts.push(`Last updated: ${escapeHtml(data.updatedOn)}`);
    }
    if (data.sourceStatus) {
      parts.push(`Source: ${escapeHtml(data.sourceStatus)}`);
    }
    updatedOn.textContent = parts.join(" | ");
  }

  wireInsideModal(data.classifications);
}

async function loadInsideWages() {
  const apprenticeBody = document.getElementById("apprentice-wages-body");
  const journeymanBody = document.getElementById("journeyman-wages-body");
  const foremanBody = document.getElementById("foreman-wages-body");

  if (!apprenticeBody && !journeymanBody && !foremanBody) {
    return;
  }

  try {
    const response = await fetch("../data/inside-wages.json", { cache: "no-cache" });
    if (!response.ok) {
      throw new Error(`Failed to load inside data (${response.status})`);
    }

    const data = await response.json();
    renderInsideWagesTable(data);
  } catch (error) {
    if (apprenticeBody) {
      apprenticeBody.innerHTML = "<tr><td colspan=\"6\">Unable to load apprenticeship wage data. Check docs/data/inside-wages.json.</td></tr>";
    }
    if (journeymanBody) {
      journeymanBody.innerHTML = "<tr><td colspan=\"4\">Unable to load Journeyman wage data. Check docs/data/inside-wages.json.</td></tr>";
    }
    if (foremanBody) {
      foremanBody.innerHTML = "<tr><td colspan=\"5\">Unable to load Foreman wage data. Check docs/data/inside-wages.json.</td></tr>";
    }
    console.error(error);
  }
}

if (!window.__l26ResidentialLoaded) {
  window.__l26ResidentialLoaded = true;
  loadResidentialWages();
}

if (!window.__l26InsideLoaded) {
  window.__l26InsideLoaded = true;
  loadInsideWages();
}
