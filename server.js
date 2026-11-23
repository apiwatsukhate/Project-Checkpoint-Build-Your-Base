const express = require("express");
const fs = require("fs");
const path = require("path");
const {
  validatePortfolio,
  validatePortfolioItem,
  isDuplicateDisplayedName,
  isDuplicatePortfolioId,
  isDuplicateItemId,
} = require("./validator");
const { validateExchangeItem } = require("./item-exchange-validator");

const app = express();
const PORT = process.env.PORT || 3000;

const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "portfolio.json");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// สร้าง ID ที่ไม่ซ้ำในไฟล์แน่นอนแม้กดพร้อมกันในมิลลิวินาทีเดียวกัน
function generateUniqueId(prefix, existsFn) {
  let candidate = prefix + Date.now();
  let counter = 1;
  while (existsFn(candidate)) {
    candidate = `${prefix}${Date.now()}_${counter++}`;
  }
  return candidate;
}

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    const sample1Path = path.join(DATA_DIR, "sample-portfolio-1.json");
    const sample2Path = path.join(DATA_DIR, "sample-portfolio-2.json");
    const initialData = [];
    if (fs.existsSync(sample1Path)) {
      initialData.push(JSON.parse(fs.readFileSync(sample1Path, "utf8")));
    }
    if (fs.existsSync(sample2Path)) {
      initialData.push(JSON.parse(fs.readFileSync(sample2Path, "utf8")));
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2), "utf8");
  }
}

function readPortfolios() {
  ensureDataFile();
  const raw = fs.readFileSync(DATA_FILE, "utf8");
  return JSON.parse(raw || "[]");
}

function writePortfolios(portfolios) {
  ensureDataFile();
  fs.writeFileSync(DATA_FILE, JSON.stringify(portfolios, null, 2), "utf8");
}

// 1. ดึงข้อมูล Portfolio ทั้งหมด
app.get("/api/portfolios", (req, res) => {
  try {
    const portfolios = readPortfolios();
    res.json(portfolios);
  } catch (err) {
    res.status(500).json({ error: "Failed to read portfolios from server." });
  }
});

// 2. สร้าง Portfolio ใหม่ (ป้องกัน id ซ้ำ และ displayedName ซ้ำ)
app.post("/api/portfolios", (req, res) => {
  const error = validatePortfolio(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const portfolios = readPortfolios();
  const cleanName = (req.body.displayedName || req.body.name).trim();

  if (isDuplicateDisplayedName(portfolios, cleanName)) {
    return res.status(409).json({
      error: `ชื่อ "${cleanName}" มีอยู่ในระบบแล้ว กรุณาใช้ชื่ออื่น`,
    });
  }

  const requestedId = typeof req.body.id === "string" ? req.body.id.trim() : "";
  if (requestedId && isDuplicatePortfolioId(portfolios, requestedId)) {
    return res.status(409).json({
      error: `Duplicate Portfolio ID (${requestedId}): รหัสนี้มีอยู่ในไฟล์แล้ว`,
    });
  }

  const newId =
    requestedId ||
    generateUniqueId("portfolio", (id) => isDuplicatePortfolioId(portfolios, id));

  const newPortfolio = {
    id: newId,
    displayedName: cleanName,
    whatIEnjoy: req.body.whatIEnjoy.trim(),
    whatIveTried: req.body.whatIveTried.trim(),
    whatImCuriousAbout: req.body.whatImCuriousAbout.trim(),
    items: [],
  };

  portfolios.push(newPortfolio);
  writePortfolios(portfolios);
  res.status(201).json(newPortfolio);
});

// 3. เพิ่ม Portfolio Item ปกติ (ป้องกัน item id ซ้ำทั้งไฟล์)
app.post("/api/portfolios/:id/items", (req, res) => {
  const portfolios = readPortfolios();
  const portfolio = portfolios.find((p) => p.id === req.params.id);
  if (!portfolio) {
    return res.status(404).json({ error: "Portfolio not found." });
  }

  const error = validatePortfolioItem(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const requestedItemId = typeof req.body.id === "string" ? req.body.id.trim() : "";
  if (requestedItemId && isDuplicateItemId(portfolios, requestedItemId)) {
    return res.status(409).json({
      error: `Duplicate Item ID (${requestedItemId}): รหัส Item นี้มีอยู่ในไฟล์แล้ว`,
    });
  }

  const newItemId =
    requestedItemId ||
    generateUniqueId("item", (id) => isDuplicateItemId(portfolios, id));

  const newItem = {
    id: newItemId,
    title: req.body.title.trim(),
    type: req.body.type.trim(),
    date: req.body.date.trim(),
    role: req.body.role.trim(),
    description: req.body.description.trim(),
    skills: req.body.skills.map((s) => s.trim()).filter(Boolean),
    reflection: {
      whatIDid: req.body.reflection.whatIDid.trim(),
      whatILearned: req.body.reflection.whatILearned.trim(),
      challenge: req.body.reflection.challenge.trim(),
      nextStep: req.body.reflection.nextStep.trim(),
    },
    evidence: req.body.evidence.map((e) => e.trim()),
  };

  portfolio.items.push(newItem);
  writePortfolios(portfolios);
  res.status(201).json(newItem);
});

// 4. Import Portfolio Item จากบูธเพื่อน (ป้องกัน id ซ้ำทั้งใน Portfolio เดิมและทั้งไฟล์)
app.post("/api/portfolios/:id/import-item", (req, res) => {
  const portfolios = readPortfolios();
  const portfolio = portfolios.find((p) => p.id === req.params.id);
  if (!portfolio) {
    return res.status(404).json({ error: "Target portfolio not found." });
  }

  const { valid, error, item } = validateExchangeItem(req.body);
  if (!valid) {
    return res.status(400).json({ error });
  }

  if (isDuplicateItemId(portfolios, item.id)) {
    return res.status(409).json({
      error: `Duplicate Item ID (${item.id}): รายการนี้ถูกบันทึกในระบบแล้ว ไม่สามารถนำเข้าซ้ำได้`,
    });
  }

  const importedItem = {
    id: item.id,
    title: item.title.trim(),
    type: item.type.trim(),
    date: item.date.trim(),
    role: item.role.trim(),
    description: item.description.trim(),
    skills: item.skills.map((s) => s.trim()).filter(Boolean),
    reflection: {
      whatIDid: item.reflection.whatIDid.trim(),
      whatILearned: item.reflection.whatILearned.trim(),
      challenge: item.reflection.challenge.trim(),
      nextStep: item.reflection.nextStep.trim(),
    },
    evidence: item.evidence.map((e) => e.trim()),
    ...(item.challengeId && { challengeId: item.challengeId }),
    ...(item.hostGroup && { hostGroup: item.hostGroup }),
    ...(item.category && { category: item.category }),
    ...(item.schemaVersion && { schemaVersion: item.schemaVersion }),
  };

  portfolio.items.push(importedItem);
  writePortfolios(portfolios);
  res.status(201).json(importedItem);
});

// 5. แก้ไขข้อมูลหลักของ Portfolio (ป้องกัน displayedName ซ้ำกับ Portfolio อื่น)
app.put("/api/portfolios/:id", (req, res) => {
  const portfolios = readPortfolios();
  const idx = portfolios.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: "Portfolio not found." });
  }

  const error = validatePortfolio(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const cleanName = (req.body.displayedName || req.body.name).trim();
  if (isDuplicateDisplayedName(portfolios, cleanName, req.params.id)) {
    return res.status(409).json({
      error: `ชื่อ "${cleanName}" มีผู้ใช้งานแล้ว กรุณาใช้ชื่ออื่น`,
    });
  }

  portfolios[idx] = {
    ...portfolios[idx],
    displayedName: cleanName,
    whatIEnjoy: req.body.whatIEnjoy.trim(),
    whatIveTried: req.body.whatIveTried.trim(),
    whatImCuriousAbout: req.body.whatImCuriousAbout.trim(),
  };

  writePortfolios(portfolios);
  res.json(portfolios[idx]);
});

// 6. แก้ไข Portfolio Item ภายใน Portfolio
app.put("/api/portfolios/:id/items/:itemId", (req, res) => {
  const portfolios = readPortfolios();
  const portfolio = portfolios.find((p) => p.id === req.params.id);
  if (!portfolio) {
    return res.status(404).json({ error: "Portfolio not found." });
  }

  portfolio.items = portfolio.items || [];
  const itemIdx = portfolio.items.findIndex((item) => item.id === req.params.itemId);
  if (itemIdx === -1) {
    return res.status(404).json({ error: "Portfolio item not found." });
  }

  const error = validatePortfolioItem(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const existingItem = portfolio.items[itemIdx];
  portfolio.items[itemIdx] = {
    ...existingItem,
    title: req.body.title.trim(),
    type: req.body.type.trim(),
    date: req.body.date.trim(),
    role: req.body.role.trim(),
    description: req.body.description.trim(),
    skills: req.body.skills.map((s) => s.trim()).filter(Boolean),
    reflection: {
      whatIDid: req.body.reflection.whatIDid.trim(),
      whatILearned: req.body.reflection.whatILearned.trim(),
      challenge: req.body.reflection.challenge.trim(),
      nextStep: req.body.reflection.nextStep.trim(),
    },
    evidence: req.body.evidence.map((e) => e.trim()),
  };

  writePortfolios(portfolios);
  res.json(portfolio.items[itemIdx]);
});

// 7. ลบ Portfolio ทั้งรายการ
app.delete("/api/portfolios/:id", (req, res) => {
  const portfolios = readPortfolios();
  const idx = portfolios.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: "Portfolio not found." });
  }

  const [deleted] = portfolios.splice(idx, 1);
  writePortfolios(portfolios);
  res.json({ message: "Portfolio deleted.", deletedId: deleted.id });
});

// 8. ลบ Portfolio Item ภายใน Portfolio
app.delete("/api/portfolios/:id/items/:itemId", (req, res) => {
  const portfolios = readPortfolios();
  const portfolio = portfolios.find((p) => p.id === req.params.id);
  if (!portfolio) {
    return res.status(404).json({ error: "Portfolio not found." });
  }

  portfolio.items = portfolio.items || [];
  const itemIdx = portfolio.items.findIndex((item) => item.id === req.params.itemId);
  if (itemIdx === -1) {
    return res.status(404).json({ error: "Portfolio item not found." });
  }

  const [deletedItem] = portfolio.items.splice(itemIdx, 1);
  writePortfolios(portfolios);
  res.json({ message: "Portfolio item deleted.", deletedItemId: deletedItem.id });
});

// 9. Export เฉพาะ Portfolio รายบุคคล (my-portfolio.json)
app.get("/api/portfolios/:id/export", (req, res) => {
  const portfolios = readPortfolios();
  const portfolio = portfolios.find((p) => p.id === req.params.id);
  if (!portfolio) {
    return res.status(404).json({ error: "Portfolio not found." });
  }
  res.setHeader("Content-Disposition", 'attachment; filename="my-portfolio.json"');
  res.setHeader("Content-Type", "application/json");
  res.send(JSON.stringify(portfolio, null, 2));
});

app.listen(PORT, "0.0.0.0", () => {
  ensureDataFile();
  console.log(`Server is running on http://localhost:${PORT}`);
});