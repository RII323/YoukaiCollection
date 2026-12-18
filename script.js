
const SUPABASE_URL = "https://iqfvfgocxdebdcdlwrfc.supabase.co";
const SUPABASE_KEY = "sb_publishable_I1EM2gG7RrrZVqFtoaynDw_qcyPSUZp";

const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const stickers = [
  ["ジバニャン", "N"], ["コマさん", "N"], ["コマじろう", "N"],
  ["ドンヨリーヌ", "N"], ["ホノボーノ", "N"], ["ノガッパ", "N"],
  ["バクロ婆", "N"], ["ひも爺", "N"], ["ムリカベ", "N"],
  ["ヒキコウモリ", "N"], ["ウィスパー", "R"], ["ケータ", "R"],
  ["フミちゃん", "R"], ["ロボニャン", "R"], ["じんめん犬", "R"],
  ["メラメライオン", "R"], ["りゅーくん", "R"], ["トパニャン", "SR"],
  ["エメラルニャン", "SR"], ["ルビーニャン", "SR"],
  ["サファイニャン", "SR"], ["ダイヤニャン", "SR"],
  ["ツチノコ", "SR"], ["オロチ", "UR"], ["キュウビ", "UR"],
  ["なまはげ", "UR"], ["ふぶき姫", "UR"], ["ブシニャン", "LR"],
  ["シークレット", "SEC"], ["ジバニャン", "5th"],
  ["コマさん&コマじろう", "5th"], ["ウィスパー", "5th"],
  ["オロチ&キュウビ", "5th"], ["ブシニャン", "5th"]
];

const storageKey = "youkaiCollectionCounts";
const collectionKey = "youkaiCollectionId";

let counts = {};
let collectionId = localStorage.getItem(collectionKey);
let currentCategory = "all";
let saveQueue = Promise.resolve();

const list = document.getElementById("sticker-list");
const search = document.getElementById("search");
const filter = document.getElementById("rarity-filter");
const categoryButtons = document.querySelectorAll(".category-btn");

const loginArea = document.getElementById("login-area");
const collectionInput = document.getElementById("collection-id-input");
const message = document.getElementById("login-message");

const appElements = [
  document.querySelector("header"),
  document.querySelector("main")
];

function showApp(show) {
  loginArea.hidden = show;
  appElements.forEach(element => {
    element.hidden = !show;
  });
}

function readLocalCounts() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {
    return {};
  }
}

function saveLocalCounts() {
  localStorage.setItem(storageKey, JSON.stringify(counts));
}

function createCollectionId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const random = Array.from(bytes, byte =>
    byte.toString(16).padStart(2, "0")
  ).join("").toUpperCase();

  return "YK-" + random;
}

async function loadCloudCounts(id) {
  const { data, error } = await db
    .from("collection_items")
    .select("sticker_id, quantity")
    .eq("collection_id", id);

  if (error) throw error;

  const newCounts = {};

  data.forEach(row => {
    newCounts[Number(row.sticker_id)] = row.quantity;
  });

  counts = newCounts;
  collectionId = id;

  localStorage.setItem(collectionKey, id);
  saveLocalCounts();

  render();
  updateCollectionInfo();
}

function updateCollectionInfo() {
  document.getElementById("current-collection-id").textContent =
    "コレクションID：" + collectionId;
}

async function saveCount(index) {
  const { error } = await db
    .from("collection_items")
    .upsert({
      collection_id: collectionId,
      sticker_id: String(index),
      quantity: counts[index]
    }, {
      onConflict: "collection_id,sticker_id"
    });

  if (error) {
    console.error("保存失敗:", error);
    alert("クラウド保存に失敗しました。");
  }
}

function changeCount(index, amount) {
  counts[index] = Math.max(0, (counts[index] || 0) + amount);

  saveLocalCounts();
  render();

  const idAtChange = collectionId;
  const quantityAtChange = counts[index];

  saveQueue = saveQueue.then(async () => {
    const { error } = await db
      .from("collection_items")
      .upsert({
        collection_id: idAtChange,
        sticker_id: String(index),
        quantity: quantityAtChange
      }, {
        onConflict: "collection_id,sticker_id"
      });

    if (error) {
      console.error("保存失敗:", error);
      alert("クラウド保存に失敗しました。");
    }
  });
}

async function createCollection() {
  message.textContent = "コレクションを作成中...";

  const newId = createCollectionId();

  try {
    await loadCloudCounts(newId);
    counts = {};
    saveLocalCounts();
    render();

    collectionId = newId;
    localStorage.setItem(collectionKey, newId);
    updateCollectionInfo();

    showApp(true);

    alert(
      "コレクションを作成しました！\n\n" +
      newId +
      "\n\nこのIDを必ず控えてください。"
    );
  } catch (error) {
    message.textContent = "作成失敗：" + error.message;
  }
}

async function joinCollection() {
  const inputId = collectionInput.value.trim().toUpperCase();

  if (!inputId) {
    message.textContent = "コレクションIDを入力してください。";
    return;
  }

  message.textContent = "読み込み中...";

  try {
    await loadCloudCounts(inputId);
    showApp(true);
  } catch (error) {
    message.textContent = "読み込み失敗：" + error.message;
  }
}

function changeCollection() {
  localStorage.removeItem(collectionKey);
  collectionId = null;
  counts = {};
  showApp(false);
  message.textContent = "";
  collectionInput.value = "";
}

document.getElementById("create-collection-button")
  .addEventListener("click", createCollection);

document.getElementById("join-collection-button")
  .addEventListener("click", joinCollection);

document.getElementById("copy-collection-id-button")
  .addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(collectionId);
      alert("IDをコピーしました！");
    } catch {
      alert("コピーできませんでした。IDを手動でコピーしてください。");
    }
  });

document.getElementById("change-collection-button")
  .addEventListener("click", changeCollection);

categoryButtons.forEach(button => {
  button.addEventListener("click", () => {
    currentCategory = button.dataset.category;

    categoryButtons.forEach(btn => {
      btn.classList.toggle("active", btn === button);
    });

    render();
  });
});

function render() {
  const keyword = search.value.trim().toLowerCase();
  const rarity = filter.value;

  const owned = stickers.filter(
    (sticker, index) => (counts[index] || 0) > 0
  ).length;

  const total = stickers.reduce(
    (sum, sticker, index) => sum + (counts[index] || 0), 0
  );

  document.getElementById("collection-count").textContent =
    `${owned} / 34 種 所持`;

  document.getElementById("collection-percent").textContent =
    `達成率 ${Math.round(owned / 34 * 100)}% ・合計 ${total}枚`;

  list.innerHTML = "";

  stickers.forEach((sticker, index) => {
    const [name, rank] = sticker;
    const count = counts[index] || 0;

    if (!name.toLowerCase().includes(keyword)) return;
    if (rarity !== "all" && rank !== rarity) return;
    if (currentCategory === "owned" && count === 0) return;
    if (currentCategory === "unowned" && count > 0) return;

    const card = document.createElement("article");
    card.className = `sticker ${count === 0 ? "unowned" : ""}`;

    card.innerHTML = `
      <div class="sticker-image"><img alt="${name}"></div>
      <div class="sticker-name">
        No.${String(index + 1).padStart(2, "0")} ${name}
      </div>
      <div class="rarity">${rank}</div>
      <div class="quantity">
        <button class="minus">−</button>
        <strong class="count-number">${count}<small>枚</small></strong>
        <button class="plus">＋</button>
      </div>
    `;

    const imageName = name.replace(/&/g, "＆");
    const suffix = rank === "5th" ? "_5th" : "";
    const imageBase = `Images/${imageName}${suffix}`;

    const img = card.querySelector(".sticker-image img");

    img.onerror = function () {
      if (!this.dataset.triedJpg) {
        this.dataset.triedJpg = "true";
        this.src = imageBase + ".jpg";
      } else {
        this.style.display = "none";
      }
    };

    img.src = imageBase + ".png";

    card.querySelector(".minus").disabled = count === 0;

    card.querySelector(".minus").addEventListener("click", () => {
      changeCount(index, -1);
    });

    card.querySelector(".plus").addEventListener("click", () => {
      changeCount(index, 1);
    });

    list.appendChild(card);
  });
}

search.addEventListener("input", render);
filter.addEventListener("change", render);

async function start() {
  showApp(false);

  if (!collectionId) return;

  try {
    await loadCloudCounts(collectionId);
    showApp(true);
  } catch (error) {
    localStorage.removeItem(collectionKey);
    collectionId = null;
    message.textContent = "保存データを読み込めませんでした。IDを入力してください。";
  }
}

start();
