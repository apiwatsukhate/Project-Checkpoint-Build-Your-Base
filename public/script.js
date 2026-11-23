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

function isNameDuplicateInList(name, excludeId = null) {
  const target = String(name ?? "").trim().toLowerCase();
  if (!target) return false;
  return portfolios.some((p) => {
    if (excludeId && p.id === excludeId) return false;
    return String(p.displayedName || p.name || "").trim().toLowerCase() === target;
  });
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
// บันทึกการแก้ไขข้อมูลหลักของ Portfolio
document.querySelector("#edit-portfolio-form")?.addEventListener("submit", async function (event) {
  event.preventDefault();
  const data = new FormData(this);
  const editPortfolioId = String(data.get("portfolioId") || "").trim();
  const cleanEditName = String(data.get("displayedName") || "").trim();

  if (isNameDuplicateInList(cleanEditName, editPortfolioId)) {
    alert(`ชื่อ "${cleanEditName}" มีอยู่ในระบบแล้ว กรุณาใช้ชื่ออื่น`);
    return;
  }

  const payload = {
    displayedName: cleanEditName,
    whatIEnjoy: String(data.get("whatIEnjoy") || "").trim(),
    whatIveTried: String(data.get("whatIveTried") || "").trim(),
    whatImCuriousAbout: String(data.get("whatImCuriousAbout") || "").trim(),
  };

  try {
    const res = await fetch(`/api/portfolios/${encodeURIComponent(editPortfolioId)}`, {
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
    console.error("Edit portfolio error:", err);
    alert("เกิดข้อผิดพลาดในการเชื่อมต่อ Server ขณะแก้ไข Portfolio");
  }
});

// สร้าง Portfolio ใหม่ผ่าน Server
const portfolioForm = document.querySelector("#portfolio-form");
let isSubmittingPortfolio = false;

portfolioForm?.addEventListener("submit", async function (event) {
  event.preventDefault();
  event.stopImmediatePropagation();

  if (isSubmittingPortfolio) return;

  const data = new FormData(this);
  const cleanName = String(data.get("displayedName") || "").trim();

  if (!cleanName) {
    alert("กรุณากรอกชื่อ Portfolio");
    return;
  }

  if (isNameDuplicateInList(cleanName)) {
    alert(`ชื่อ "${cleanName}" มีอยู่ในระบบแล้ว กรุณาใช้ชื่ออื่น`);
    return;
  }

  isSubmittingPortfolio = true;
  try {
    const payload = {
      displayedName: cleanName,
      whatIEnjoy: String(data.get("whatIEnjoy") || "").trim(),
      whatIveTried: String(data.get("whatIveTried") || "").trim(),
      whatImCuriousAbout: String(data.get("whatImCuriousAbout") || "").trim(),
    };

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
    alert("สร้าง Portfolio เรียบร้อยแล้ว!");
  } catch (err) {
    alert("เกิดข้อผิดพลาดในการเชื่อมต่อ Server ขณะสร้าง Portfolio");
  } finally {
    isSubmittingPortfolio = false;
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

  if (!portfolios.length) {
    list.innerHTML = `
      <div class="portfolio-empty">
        <i class="fa-solid fa-folder-open"></i>
        <p class="m-0">ยังไม่มี Portfolio ในระบบ ลองสร้าง Portfolio แรกทางด้านบนได้เลย</p>
      </div>
    `;
    return;
  }

  portfolios.forEach((portfolio) => {
    const card = document.createElement("article");
    card.className = "card portfolio-card";

    // ส่วนหัวการ์ด Portfolio
    const headerRow = document.createElement("div");
    headerRow.className = "portfolio-card-header";

    const titleWrap = document.createElement("div");
    titleWrap.className = "d-flex align-items-center gap-2 flex-wrap";

    const heading = document.createElement("h4");
    heading.className = "m-0 border-0 pb-0";
    heading.textContent = portfolio.displayedName || portfolio.name;

    const itemCountBadge = document.createElement("span");
    itemCountBadge.className = "portfolio-count-badge";
    itemCountBadge.textContent = `${(portfolio.items || []).length} items`;

    titleWrap.append(heading, itemCountBadge);

    const actionGroup = document.createElement("div");
    actionGroup.className = "portfolio-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-sm btn-outline-primary";
    editBtn.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Edit';
    editBtn.title = "แก้ไขข้อมูล Portfolio";
    editBtn.addEventListener("click", () => openEditPortfolioModal(portfolio.id));

    const exportBtn = document.createElement("a");
    exportBtn.href = `/api/portfolios/${portfolio.id}/export`;
    exportBtn.className = "btn btn-sm btn-export-json";
    exportBtn.innerHTML = '<i class="fa-solid fa-download"></i> Export JSON';
    exportBtn.title = "Download my-portfolio.json";

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-sm btn-outline-danger";
    deleteBtn.innerHTML = '<i class="fa-solid fa-trash"></i> Delete';
    deleteBtn.title = "ลบ Portfolio นี้";
    deleteBtn.addEventListener("click", () =>
      deletePortfolio(portfolio.id, portfolio.displayedName || portfolio.name || "Portfolio")
    );

    actionGroup.append(editBtn, exportBtn, deleteBtn);
    headerRow.append(titleWrap, actionGroup);

    // กล่องสรุปข้อมูลโปรไฟล์
    const bioBox = document.createElement("div");
    bioBox.className = "portfolio-bio-box";
    bioBox.innerHTML = `
      <div class="bio-row">
        <span class="bio-label"><i class="fa-solid fa-heart"></i> Enjoy</span>
        <span class="bio-text">${escapeHTML(portfolio.whatIEnjoy)}</span>
      </div>
      <div class="bio-row">
        <span class="bio-label"><i class="fa-solid fa-compass"></i> Tried</span>
        <span class="bio-text">${escapeHTML(portfolio.whatIveTried)}</span>
      </div>
      <div class="bio-row">
        <span class="bio-label"><i class="fa-solid fa-sparkles"></i> Curious</span>
        <span class="bio-text">${escapeHTML(portfolio.whatImCuriousAbout)}</span>
      </div>
    `;

    card.append(headerRow, bioBox);

    // รายการ Items ด้านใน Portfolio
    const itemsContainer = document.createElement("div");
    itemsContainer.className = "portfolio-items-list";

    (portfolio.items || []).forEach((item) => {
      const itemCard = document.createElement("div");
      itemCard.className = "portfolio-item-card";

      const itemHeader = document.createElement("div");
      itemHeader.className = "portfolio-item-header";

      const badgeHtml = item.hostGroup
        ? `<span class="booth-tag"><i class="fa-solid fa-store"></i> ${escapeHTML(item.hostGroup)}</span>`
        : "";

      const title = document.createElement("h5");
      title.className = "m-0";
      title.innerHTML = `<i class="fa-solid fa-award"></i> <span>${escapeHTML(item.title)}</span> ${badgeHtml}`;

      const itemActions = document.createElement("div");
      itemActions.className = "portfolio-item-actions";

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

      const meta = document.createElement("div");
      meta.className = "item-meta";
      meta.innerHTML = `
        <span><i class="fa-regular fa-folder"></i> ${escapeHTML(item.type)}</span>
        <span><i class="fa-regular fa-calendar"></i> ${escapeHTML(item.date)}</span>
        <span><i class="fa-regular fa-user"></i> ${escapeHTML(item.role)}</span>
      `;

      const description = document.createElement("p");
      description.className = "item-description";
      description.textContent = item.description || "";

      const skillsList = Array.isArray(item.skills) ? item.skills.filter(Boolean) : [];
      const skillsWrap = document.createElement("div");
      skillsWrap.className = "item-skills";
      skillsList.forEach((skill) => {
        const chip = document.createElement("span");
        chip.className = "skill-chip";
        chip.textContent = skill;
        skillsWrap.appendChild(chip);
      });

      const reflectionBox = document.createElement("div");
      reflectionBox.className = "item-reflection";
      reflectionBox.innerHTML = `
        <div class="reflection-heading"><i class="fa-solid fa-lightbulb"></i> Reflection</div>
        <div class="reflection-grid">
          <div><strong>What I did:</strong> ${escapeHTML(item.reflection?.whatIDid)}</div>
          <div><strong>What I learned:</strong> ${escapeHTML(item.reflection?.whatILearned)}</div>
          <div><strong>Challenge:</strong> ${escapeHTML(item.reflection?.challenge)}</div>
          <div><strong>Next step:</strong> ${escapeHTML(item.reflection?.nextStep)}</div>
        </div>
      `;

      const footerRow = document.createElement("div");
      footerRow.className = "item-footer";

      if (Array.isArray(item.evidence) && item.evidence.length > 0 && item.evidence[0]) {
        const evidence = document.createElement("a");
        evidence.href = item.evidence[0];
        evidence.className = "evidence-link";
        evidence.innerHTML = '<i class="fa-solid fa-arrow-up-right-from-square"></i> View Evidence';
        evidence.target = "_blank";
        evidence.rel = "noopener noreferrer";
        footerRow.appendChild(evidence);
      }

      itemCard.append(itemHeader, meta, description, skillsWrap, reflectionBox, footerRow);
      itemsContainer.appendChild(itemCard);
    });

    card.appendChild(itemsContainer);
    list.appendChild(card);
  });
}

document.querySelector("#refresh-btn").addEventListener("click", loadPortfolios);

// เริ่มต้นโหลดข้อมูลจาก Server
loadPortfolios();