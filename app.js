const TOTAL_DAYS = 60;
const DEFAULT_START_DATE = "2026-07-01";
const STORAGE_KEY = "hySummerVocabTextProgress";
const PROFILE_KEY = "hySummerVocabProfile";

const state = {
  selectedDay: 1,
  hidden: false,
  records: {},
  profile: {},
  vocab: []
};

const $ = (selector) => document.querySelector(selector);

const els = {
  classInput: $("#classInput"),
  seatInput: $("#seatInput"),
  nameInput: $("#nameInput"),
  startDateInput: $("#startDateInput"),
  dateLabel: $("#dateLabel"),
  taskTitle: $("#taskTitle"),
  dayInput: $("#dayInput"),
  prevDayBtn: $("#prevDayBtn"),
  nextDayBtn: $("#nextDayBtn"),
  dailyWordList: $("#dailyWordList"),
  hideListBtn: $("#hideListBtn"),
  markAllBtn: $("#markAllBtn"),
  todayBtn: $("#todayBtn"),
  readCheck: $("#readCheck"),
  spellCheck: $("#spellCheck"),
  confidenceInput: $("#confidenceInput"),
  confidenceLabel: $("#confidenceLabel"),
  completeBtn: $("#completeBtn"),
  saveState: $("#saveState"),
  progressRing: $("#progressRing"),
  progressNumber: $("#progressNumber"),
  progressText: $("#progressText"),
  calendarGrid: $("#calendarGrid"),
  streakText: $("#streakText"),
  searchInput: $("#searchInput"),
  bankMeta: $("#bankMeta"),
  bankList: $("#bankList"),
  printBtn: $("#printBtn"),
  exportBtn: $("#exportBtn"),
  exportDialog: $("#exportDialog"),
  exportText: $("#exportText"),
  copyExportBtn: $("#copyExportBtn")
};

function loadJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function clampDay(value) {
  const numeric = Number.parseInt(value, 10);
  if (Number.isNaN(numeric)) return 1;
  return Math.min(TOTAL_DAYS, Math.max(1, numeric));
}

function addDays(dateString, offset) {
  const date = new Date(`${dateString}T00:00:00`);
  date.setDate(date.getDate() + offset);
  return date;
}

function formatDate(date) {
  return new Intl.DateTimeFormat("zh-TW", {
    month: "2-digit",
    day: "2-digit",
    weekday: "short"
  }).format(date);
}

function getDayFromToday() {
  const start = new Date(`${els.startDateInput.value || DEFAULT_START_DATE}T00:00:00`);
  const today = new Date();
  start.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  const diff = Math.floor((today - start) / 86400000) + 1;
  return clampDay(diff);
}

function getRecord(day = state.selectedDay) {
  return state.records[String(day)] || {};
}

function setRecord(day, patch) {
  const key = String(day);
  state.records[key] = {
    ...state.records[key],
    ...patch,
    updatedAt: new Date().toISOString()
  };
  saveJson(STORAGE_KEY, state.records);
}

function dailyWords(day = state.selectedDay) {
  return state.vocab.filter((word) => word.day === day);
}

function masteredIds(record = getRecord()) {
  return new Set(record.mastered || []);
}

function isComplete(record) {
  return Boolean(record.completedAt);
}

function completeCount() {
  return Object.values(state.records).filter(isComplete).length;
}

function currentStreak() {
  let streak = 0;
  for (let day = 1; day <= TOTAL_DAYS; day += 1) {
    if (isComplete(getRecord(day))) streak += 1;
    else if (day <= state.selectedDay) streak = 0;
  }
  return streak;
}

function renderCalendar() {
  els.calendarGrid.innerHTML = "";
  for (let day = 1; day <= TOTAL_DAYS; day += 1) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "day-cell";
    button.textContent = day;
    button.title = `第 ${day} 天`;
    if (day === state.selectedDay) button.classList.add("is-active");
    if (isComplete(getRecord(day))) button.classList.add("is-done");
    button.addEventListener("click", () => selectDay(day));
    els.calendarGrid.append(button);
  }
}

function renderProgress() {
  const done = completeCount();
  const percent = Math.round((done / TOTAL_DAYS) * 100);
  els.progressRing.style.setProperty("--value", `${percent * 3.6}deg`);
  els.progressNumber.textContent = `${percent}%`;
  els.progressText.textContent = `${done} / ${TOTAL_DAYS} 天`;
  els.streakText.textContent = `連續 ${currentStreak()} 天`;
}

function renderDailyWords() {
  const words = dailyWords();
  const record = getRecord();
  const mastered = masteredIds(record);

  els.dailyWordList.innerHTML = "";
  els.dailyWordList.classList.toggle("is-hidden", state.hidden);
  words.forEach((word, index) => {
    const card = document.createElement("label");
    card.className = "word-card";
    if (mastered.has(word.id)) card.classList.add("is-mastered");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = mastered.has(word.id);
    checkbox.addEventListener("change", () => toggleWordMastered(word.id, checkbox.checked));

    const body = document.createElement("div");
    const number = document.createElement("span");
    number.className = "word-number";
    number.textContent = `${index + 1}.`;

    const term = document.createElement("strong");
    term.className = "word-term";
    term.textContent = word.term;

    const details = document.createElement("div");
    details.className = "word-details";
    if (word.zh) {
      const zh = document.createElement("span");
      zh.textContent = word.zh;
      details.append(zh);
    }

    body.append(number, term, details);
    card.append(checkbox, body);
    els.dailyWordList.append(card);
  });

}

function renderTask() {
  const record = getRecord();
  const taskDate = addDays(els.startDateInput.value || DEFAULT_START_DATE, state.selectedDay - 1);

  els.dayInput.value = state.selectedDay;
  els.dateLabel.textContent = `${formatDate(taskDate)} | Day ${state.selectedDay}`;
  els.taskTitle.textContent = `第 ${state.selectedDay} 天`;
  els.readCheck.checked = Boolean(record.read);
  els.spellCheck.checked = Boolean(record.spell);
  els.confidenceInput.value = record.confidence || 3;
  els.confidenceLabel.textContent = els.confidenceInput.value;
  els.saveState.textContent = record.completedAt
    ? `完成於 ${new Date(record.completedAt).toLocaleString("zh-TW")}`
    : "尚未完成";

  state.hidden = false;
  els.hideListBtn.textContent = "遮住單字";
  renderDailyWords();
  renderCalendar();
  renderProgress();
}

function renderBank() {
  const query = els.searchInput.value.trim().toLowerCase();
  const filtered = state.vocab.filter((word) => {
    const haystack = `${word.term} ${word.level || ""} day ${word.day}`.toLowerCase();
    const enriched = `${word.zh || ""}`.toLowerCase();
    return `${haystack} ${enriched}`.includes(query);
  });

  els.bankMeta.innerHTML = "";
  const meta = document.createElement("span");
  meta.textContent = query
    ? `找到 ${filtered.length} / ${state.vocab.length} 個`
    : `共 ${state.vocab.length} 個單字，分成 ${TOTAL_DAYS} 天`;
  els.bankMeta.append(meta);

  els.bankList.innerHTML = "";
  for (const word of filtered) {
    const item = document.createElement("div");
    item.className = "bank-item";

    const term = document.createElement("strong");
    term.textContent = word.zh ? `${word.term}｜${word.zh}` : word.term;

    item.append(term);
    els.bankList.append(item);
  }
}

function selectDay(day) {
  state.selectedDay = clampDay(day);
  renderTask();
}

function saveCurrentField() {
  setRecord(state.selectedDay, {
    read: els.readCheck.checked,
    spell: els.spellCheck.checked,
    confidence: Number(els.confidenceInput.value),
  });
  renderProgress();
  renderCalendar();
}

function toggleWordMastered(wordId, checked) {
  const record = getRecord();
  const ids = masteredIds(record);
  if (checked) ids.add(wordId);
  else ids.delete(wordId);
  setRecord(state.selectedDay, { mastered: [...ids].sort((a, b) => a - b) });
  renderDailyWords();
}

function saveProfile() {
  state.profile = {
    className: els.classInput.value.trim(),
    seat: els.seatInput.value.trim(),
    name: els.nameInput.value.trim(),
    startDate: els.startDateInput.value || DEFAULT_START_DATE
  };
  saveJson(PROFILE_KEY, state.profile);
}

function completeToday() {
  const words = dailyWords();
  const mastered = masteredIds(getRecord());
  setRecord(state.selectedDay, {
    read: els.readCheck.checked,
    spell: els.spellCheck.checked,
    confidence: Number(els.confidenceInput.value),
    mastered: [...mastered].sort((a, b) => a - b),
    masteredCount: mastered.size,
    wordCount: words.length,
    completedAt: new Date().toISOString()
  });
  renderTask();
}

function markAllToday() {
  const ids = dailyWords().map((word) => word.id);
  setRecord(state.selectedDay, { mastered: ids });
  renderDailyWords();
}

function buildExport() {
  const profile = state.profile;
  const rows = [
    ["班級", "學號", "姓名", "天數", "日期", "單字數", "已熟數", "朗讀", "默寫", "熟練度", "完成時間", "本日單字", "中文翻譯"].join(",")
  ];

  for (let day = 1; day <= TOTAL_DAYS; day += 1) {
    const record = getRecord(day);
    const words = dailyWords(day);
    const mastered = masteredIds(record);
    const taskDate = addDays(profile.startDate || DEFAULT_START_DATE, day - 1);
    rows.push([
      profile.className || "",
      profile.seat || "",
      profile.name || "",
      day,
      taskDate.toISOString().slice(0, 10),
      words.length,
      mastered.size,
      record.read ? "Y" : "",
      record.spell ? "Y" : "",
      record.confidence || "",
      record.completedAt ? new Date(record.completedAt).toLocaleString("zh-TW") : "",
      words.map((word) => word.term).join("; "),
      words.map((word) => word.zh || "").join("; ")
    ].map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","));
  }

  return rows.join("\n");
}

async function loadVocabulary() {
  const response = await fetch("assets/vocabulary.json");
  if (!response.ok) {
    throw new Error("Cannot load vocabulary.json");
  }
  const data = await response.json();
  state.vocab = data.items;
}

async function init() {
  await loadVocabulary();
  state.records = loadJson(STORAGE_KEY, {});
  state.profile = loadJson(PROFILE_KEY, {});

  els.classInput.value = state.profile.className || "";
  els.seatInput.value = state.profile.seat || "";
  els.nameInput.value = state.profile.name || "";
  els.startDateInput.value = state.profile.startDate || DEFAULT_START_DATE;
  state.selectedDay = getDayFromToday();

  [els.classInput, els.seatInput, els.nameInput, els.startDateInput].forEach((input) => {
    input.addEventListener("input", () => {
      saveProfile();
      renderTask();
    });
  });

  [els.readCheck, els.spellCheck].forEach((input) => {
    input.addEventListener("change", saveCurrentField);
  });

  els.confidenceInput.addEventListener("input", () => {
    els.confidenceLabel.textContent = els.confidenceInput.value;
    saveCurrentField();
  });
  els.dayInput.addEventListener("change", () => selectDay(els.dayInput.value));
  els.prevDayBtn.addEventListener("click", () => selectDay(state.selectedDay - 1));
  els.nextDayBtn.addEventListener("click", () => selectDay(state.selectedDay + 1));
  els.todayBtn.addEventListener("click", () => selectDay(getDayFromToday()));
  els.hideListBtn.addEventListener("click", () => {
    state.hidden = !state.hidden;
    els.dailyWordList.classList.toggle("is-hidden", state.hidden);
    els.hideListBtn.textContent = state.hidden ? "顯示單字" : "遮住單字";
  });
  els.markAllBtn.addEventListener("click", markAllToday);
  els.searchInput.addEventListener("input", renderBank);
  els.completeBtn.addEventListener("click", completeToday);
  els.printBtn.addEventListener("click", () => window.print());
  els.exportBtn.addEventListener("click", () => {
    saveProfile();
    els.exportText.value = buildExport();
    els.exportDialog.showModal();
  });
  els.copyExportBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(els.exportText.value);
    } catch {
      els.exportText.focus();
      els.exportText.select();
      document.execCommand("copy");
    }
    els.copyExportBtn.textContent = "已複製";
    setTimeout(() => {
      els.copyExportBtn.textContent = "複製";
    }, 1200);
  });

  saveProfile();
  renderTask();
  renderBank();
}

init().catch((error) => {
  els.dailyWordList.textContent = "單字資料載入失敗，請確認 assets/vocabulary.json 存在。";
  console.error(error);
});
