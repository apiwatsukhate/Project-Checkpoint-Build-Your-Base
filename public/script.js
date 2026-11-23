let portfolios = [];
let editPortfolioModalInstance = null;
let editItemModalInstance = null;

function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char]
  );
}

function getEditPortfolioModal() {
  const el = document.querySelector("#editPortfolioModal");
  if (!el || !window.bootstrap) return null;
  if (!editPortfolioModalInstance) {
    editPortfolioModalInstance = new window.bootstrap.Modal(el);
  }
  return editPortfolioModalInstance;
}

function getEditItemModal() {
  const el = document.querySelector("#editItemModal");
  if (!el || !window.bootstrap) return null;
  if (!editItemModalInstance) {
    editItemModalInstance = new window.bootstrap.Modal(el);
  }
  return editItemModalInstance;
}

// โหลดข้อมูลจาก Server
async function loadPortfolios() {
  try {
    const res = await fetch("/api/portfolios");
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    portfolios = await res.json();
    renderPortfolios();
  } catch (err) {
    console.error("loadPortfolios error:", err);
    alert("ไม่สามารถโหลดข้อมูลจาก Server ได้: " + err.message);
  }
}

async function deletePortfolio(portfolioId, portfolioName) {
  const ok = confirm(`แน่ใจหรือไม่ว่าต้องการลบ Portfolio "${portfolioName}" และรายการทั้งหมดด้านใน?`);
  if (!ok) return;

  try {
    const res = await fetch(`/api/portfolios/${portfolioId}`, {
      method: "DELETE",
    });

    let result = {};
    try {
      result = await res.json();
    } catch (_) {}

    if (!res.ok) {
      alert("ลบ Portfolio ไม่สำเร็จ: " + (result.error || res.status));
      return;
    }

    await loadPortfolios();
    alert("ลบ Portfolio เรียบร้อยแล้ว!");
  } catch (err) {
    alert("เกิดข้อผิดพลาดในการเชื่อมต่อ Server ขณะลบ Portfolio");
  }
}

// ลบ Portfolio Item แต่ละรายการ
async function deletePortfolioItem(portfolioId, itemId, itemTitle) {
  const ok = confirm(`แน่ใจหรือไม่ว่าต้องการลบรายการ "${itemTitle}"?`);
  if (!ok) return;

  try {
    const res = await fetch(`/api/portfolios/${portfolioId}/items/${itemId}`, {
      method: "DELETE",
    });

    let result = {};
    try {
      result = await res.json();
    } catch (_) {}

    if (!res.ok) {
      alert("ลบ Item ไม่สำเร็จ: " + (result.error || res.status));
      return;
    }

    await loadPortfolios();
    alert("ลบ Portfolio Item เรียบร้อยแล้ว!");
  } catch (err) {
    alert("เกิดข้อผิดพลาดในการเชื่อมต่อ Server ขณะลบ Item");
  }
}

// เปิด Modal แก้ไขข้อมูลหลักของ Portfolio
function openEditPortfolioModal(portfolioId) {
  const portfolio = portfolios.find((p) => p.id === portfolioId);
  const form = document.querySelector("#edit-portfolio-form");
  const modal = getEditPortfolioModal();
  if (!portfolio || !form || !modal) return;

  form.elements["portfolioId"].value = portfolio.id;
  form.elements["displayedName"].value = portfolio.displayedName || portfolio.name || "";
  form.elements["whatIEnjoy"].value = portfolio.whatIEnjoy || "";
  form.elements["whatIveTried"].value = portfolio.whatIveTried || "";
  form.elements["whatImCuriousAbout"].value = portfolio.whatImCuriousAbout || "";

  modal.show();
}

// เปิด Modal แก้ไข Portfolio Item
function openEditItemModal(portfolioId, itemId) {
  const portfolio = portfolios.find((p) => p.id === portfolioId);
  const item = portfolio?.items?.find((i) => i.id === itemId);
  const form = document.querySelector("#edit-item-form");
  const modal = getEditItemModal();
  if (!portfolio || !item || !form || !modal) return;

  form.elements["portfolioId"].value = portfolio.id;
  form.elements["itemId"].value = item.id;
  form.elements["title"].value = item.title || "";
  form.elements["type"].value = item.type || "";
  form.elements["date"].value = item.date || "";
  form.elements["role"].value = item.role || "";
  form.elements["description"].value = item.description || "";
  form.elements["skills"].value = Array.isArray(item.skills) ? item.skills.join(", ") : "";
  form.elements["whatIDid"].value = item.reflection?.whatIDid || "";
  form.elements["whatILearned"].value = item.reflection?.whatILearned || "";
  form.elements["challenge"].value = item.reflection?.challenge || "";
  form.elements["nextStep"].value = item.reflection?.nextStep || "";
  form.elements["evidence"].value = Array.isArray(item.evidence) ? item.evidence[0] || "" : "";

  modal.show();
}

// บันทึกการแก้ไขข้อมูลหลักของ Portfolio
document.querySelector("#edit-portfolio-form")?.addEventListener("submit", async function (event) {
  event.preventDefault();
  const data = new FormData(this);
  const portfolioId = data.get("portfolioId");

  const payload = {
    displayedName: data.get("displayedName"),
    whatIEnjoy: data.get("whatIEnjoy"),
    whatIveTried: data.get("whatIveTried"),
    whatImCuriousAbout: data.get("whatImCuriousAbout"),
  };

  try {
    const res = await fetch(`/api/portfolios/${portfolioId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const result = await res.json();
    if (!res.ok) {
      alert("Error: " + result.error);
      return;
    }

    getEditPortfolioModal()?.hide();
    await loadPortfolios();
    alert("อัปเดตข้อมูล Portfolio เรียบร้อยแล้ว!");
  } catch (err) {
    alert("เกิดข้อผิดพลาดในการเชื่อมต่อ Server ขณะแก้ไข Portfolio");
  }
});

// บันทึกการแก้ไข Portfolio Item
document.querySelector("#edit-item-form")?.addEventListener("submit", async function (event) {
  event.preventDefault();
  const data = new FormData(this);
  const portfolioId = data.get("portfolioId");
  const itemId = data.get("itemId");

  const payload = {
    title: data.get("title"),
    type: data.get("type"),
    date: data.get("date"),
    role: data.get("role"),
    description: data.get("description"),
    skills: String(data.get("skills") || "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s !== ""),
    reflection: {
      whatIDid: data.get("whatIDid"),
      whatILearned: data.get("whatILearned"),
      challenge: data.get("challenge"),
      nextStep: data.get("nextStep"),
    },
    evidence: [String(data.get("evidence") || "").trim()],
  };

  try {
    const res = await fetch(`/api/portfolios/${portfolioId}/items/${itemId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const result = await res.json();
    if (!res.ok) {
      alert("Validation Error: " + result.error);
      return;
    }

    getEditItemModal()?.hide();
    await loadPortfolios();
    alert("อัปเดต Portfolio Item เรียบร้อยแล้ว!");
  } catch (err) {
    alert("เกิดข้อผิดพลาดในการเชื่อมต่อ Server ขณะแก้ไข Item");
  }
});

// สร้าง Portfolio ใหม่ผ่าน Server
document.querySelector("#portfolio-form").addEventListener("submit", async function (event) {
  event.preventDefault();
  const data = new FormData(this);

  const payload = {
    displayedName: data.get("displayedName"),
    whatIEnjoy: data.get("whatIEnjoy"),
    whatIveTried: data.get("whatIveTried"),
    whatImCuriousAbout: data.get("whatImCuriousAbout"),
  };

  try {
    const res = await fetch("/api/portfolios", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const result = await res.json();
    if (!res.ok) {
      alert("Error: " + result.error);
      return;
    }

    this.reset();
    await loadPortfolios();
    alert("Portfolio Created on Server!");
  } catch (err) {
    alert("Network error while creating portfolio.");
  }
});

// เพิ่ม Portfolio Item ปกติผ่าน Server
document.querySelector("#item-form").addEventListener("submit", async function (event) {
  event.preventDefault();
  const data = new FormData(this);
  const portfolioId = data.get("portfolioId");

  if (!portfolioId) {
    alert("Please select a Portfolio");
    return;
  }

  const payload = {
    title: data.get("title"),
    type: data.get("type"),
    date: data.get("date"),
    role: data.get("role"),
    description: data.get("description"),
    skills: data
      .get("skills")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s !== ""),
    reflection: {
      whatIDid: data.get("whatIDid"),
      whatILearned: data.get("whatILearned"),
      challenge: data.get("challenge"),
      nextStep: data.get("nextStep"),
    },
    evidence: [data.get("evidence").trim()],
  };

  try {
    const res = await fetch(`/api/portfolios/${portfolioId}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const result = await res.json();
    if (!res.ok) {
      alert("Validation Error: " + result.error);
      return;
    }

    this.reset();
    await loadPortfolios();
    alert("Portfolio Item Saved to Server!");
  } catch (err) {
    alert("Network error while saving item.");
  }
});

// แสดงผลรายการ Portfolio และอัปเดต Dropdown ทั้งหมด
function renderPortfolios() {
  const list = document.querySelector("#portfolio-list");
  const selects = document.querySelectorAll(".portfolio-select");

  list.innerHTML = "";
  selects.forEach((select) => {
    const currentVal = select.value;
    select.innerHTML = '<option value="">Select Portfolio</option>';
    portfolios.forEach((p) => {
      const option = document.createElement("option");
      option.value = p.id;
      option.textContent = p.displayedName || p.name;
      select.appendChild(option);
    });
    if (currentVal) select.value = currentVal;
  });

  portfolios.forEach((portfolio) => {
    const card = document.createElement("div");
    card.className = "card p-3 mb-3";

    const headerRow = document.createElement("div");
    headerRow.className = "d-flex justify-content-between align-items-start gap-2 mb-2 flex-wrap";

    const heading = document.createElement("h4");
    heading.className = "m-0 border-0 pb-0";
    heading.textContent = portfolio.displayedName || portfolio.name;

    const actionGroup = document.createElement("div");
    actionGroup.className = "d-flex gap-2";

    // ปุ่ม Edit ข้อมูลหลักของ Portfolio
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-sm btn-outline-primary";
    editBtn.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Edit';
    editBtn.title = "แก้ไขข้อมูล Portfolio";
    editBtn.addEventListener("click", () => openEditPortfolioModal(portfolio.id));

    // ปุ่ม Export เฉพาะ Portfolio นี้เป็น my-portfolio.json
    const exportBtn = document.createElement("a");
    exportBtn.href = `/api/portfolios/${portfolio.id}/export`;
    exportBtn.className = "btn btn-sm btn-export-json";
    exportBtn.innerHTML = '<i class="fa-solid fa-download"></i> Export JSON';
    exportBtn.title = "Download my-portfolio.json";

    // ปุ่ม Delete Portfolio
    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-sm btn-outline-danger";
    deleteBtn.innerHTML = '<i class="fa-solid fa-trash"></i> Delete';
    deleteBtn.title = "ลบ Portfolio นี้";
    deleteBtn.addEventListener("click", () =>
      deletePortfolio(portfolio.id, portfolio.displayedName || portfolio.name || "Portfolio")
    );

    actionGroup.append(editBtn, exportBtn, deleteBtn);
    headerRow.append(heading, actionGroup);

    const enjoy = document.createElement("p");
    enjoy.innerHTML = `<strong>Enjoy:</strong> ${escapeHTML(portfolio.whatIEnjoy)}`;

    const tried = document.createElement("p");
    tried.innerHTML = `<strong>Tried:</strong> ${escapeHTML(portfolio.whatIveTried)}`;

    const curious = document.createElement("p");
    curious.innerHTML = `<strong>Curious:</strong> ${escapeHTML(portfolio.whatImCuriousAbout)}`;

    card.append(headerRow, enjoy, tried, curious);

    (portfolio.items || []).forEach((item) => {
      const itemCard = document.createElement("div");
      itemCard.className = "border rounded p-3 mb-3";

      const itemHeader = document.createElement("div");
      itemHeader.className = "d-flex justify-content-between align-items-start gap-2 mb-2";

      const badgeHtml = item.hostGroup
        ? `<span class="badge bg-warning text-dark ms-2">Booth: ${escapeHTML(item.hostGroup)}</span>`
        : "";

      const title = document.createElement("h5");
      title.className = "m-0";
      title.innerHTML = `<i class="fa-solid fa-folder-open"></i> ${escapeHTML(item.title)} ${badgeHtml}`;

      const itemActions = document.createElement("div");
      itemActions.className = "d-flex gap-2 flex-shrink-0";

      const editItemBtn = document.createElement("button");
      editItemBtn.type = "button";
      editItemBtn.className = "btn btn-sm btn-outline-secondary";
      editItemBtn.innerHTML = '<i class="fa-solid fa-pen"></i> Edit';
      editItemBtn.title = "แก้ไขรายการนี้";
      editItemBtn.addEventListener("click", () => openEditItemModal(portfolio.id, item.id));

      const deleteItemBtn = document.createElement("button");
      deleteItemBtn.type = "button";
      deleteItemBtn.className = "btn btn-sm btn-outline-danger";
      deleteItemBtn.innerHTML = '<i class="fa-solid fa-trash"></i> Delete';
      deleteItemBtn.title = "ลบรายการนี้";
      deleteItemBtn.addEventListener("click", () =>
        deletePortfolioItem(portfolio.id, item.id, item.title || "Item")
      );

      itemActions.append(editItemBtn, deleteItemBtn);
      itemHeader.append(title, itemActions);

      const meta = document.createElement("p");
      meta.innerHTML = `<strong>Type:</strong> ${escapeHTML(item.type)} | <strong>Date:</strong> ${escapeHTML(item.date)} | <strong>Role:</strong> ${escapeHTML(item.role)}`;

      const description = document.createElement("p");
      description.innerHTML = `<strong>Description:</strong> ${escapeHTML(item.description)}`;

      const skills = document.createElement("p");
      skills.innerHTML = `<strong>Skills:</strong> ${escapeHTML((item.skills || []).join(", "))}`;

      const reflectionTitle = document.createElement("h6");
      reflectionTitle.innerHTML = '<i class="fa-solid fa-lightbulb"></i> Reflection';

      const reflection = document.createElement("div");
      reflection.innerHTML = `
        <p class="mb-1"><strong>What I did:</strong> ${escapeHTML(item.reflection?.whatIDid)}</p>
        <p class="mb-1"><strong>What I learned:</strong> ${escapeHTML(item.reflection?.whatILearned)}</p>
        <p class="mb-1"><strong>Challenge:</strong> ${escapeHTML(item.reflection?.challenge)}</p>
        <p class="mb-1"><strong>Next step:</strong> ${escapeHTML(item.reflection?.nextStep)}</p>
      `;

      const evidenceTitle = document.createElement("p");
      evidenceTitle.className = "mt-2 mb-0";
      evidenceTitle.innerHTML = "<strong>Evidence:</strong> ";

      if (Array.isArray(item.evidence) && item.evidence.length > 0) {
        const evidence = document.createElement("a");
        evidence.href = item.evidence[0];
        evidence.textContent = "View Evidence";
        evidence.target = "_blank";
        evidence.rel = "noopener noreferrer";
        evidenceTitle.appendChild(evidence);
      }

      itemCard.append(itemHeader, meta, description, skills, reflectionTitle, reflection, evidenceTitle);
      card.appendChild(itemCard);
    });

    list.appendChild(card);
  });
}

document.querySelector("#refresh-btn").addEventListener("click", loadPortfolios);

// เริ่มต้นโหลดข้อมูลจาก Server
loadPortfolios();