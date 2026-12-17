
const stickers = [
  ["ジバニャン", "N"],
  ["コマさん", "N", "🐶"],
  ["コマじろう", "N", "🐯"],
  ["ドンヨリーヌ", "N", "👻"],
  ["ホノボーノ", "N", "😊"],
  ["ノガッパ", "N", "🐸"],
  ["バクロ婆", "N", "👵"],
  ["ひも爺", "N", "🍙"],
  ["ムリカベ", "N", "🧱"],
  ["ヒキコウモリ", "N", "🦇"],
  ["ウィスパー", "R", "👻"],
  ["ケータ", "R", "🧢"],
  ["フミちゃん", "R", "🎀"],
  ["ロボニャン", "R", "🤖"],
  ["じんめん犬", "R", "🐕"],
  ["メラメライオン", "R", "🦁"],
  ["りゅーくん", "R", "🐉"],
  ["トパニャン", "SR", "💎"],
  ["エメラルニャン", "SR", "💚"],
  ["ルビーニャン", "SR", "❤️"],
  ["サファイニャン", "SR", "💙"],
  ["ダイヤニャン", "SR", "💠"],
  ["ツチノコ", "SR", "🐍"],
  ["オロチ", "UR", "🐍"],
  ["キュウビ", "UR", "🦊"],
  ["なまはげ", "UR", "👹"],
  ["ふぶき姫", "UR", "❄️"],
  ["ブシニャン", "LR", "⚔️"],
  ["シークレット", "SEC", "❔"],
  ["ジバニャン", "5th", "🐱"],
  ["コマさん&コマじろう", "5th", "🐶"],
  ["ウィスパー", "5th", "👻"],
  ["オロチ&キュウビ", "5th", "🐍"],
  ["ブシニャン", "5th", "⚔️"]
];

const storageKey = "youkaiCollectionCounts";

let counts = {};

try {
  counts = JSON.parse(localStorage.getItem(storageKey)) || {};
} catch {
  counts = {};
}

const list = document.getElementById("sticker-list");
const search = document.getElementById("search");
const filter = document.getElementById("rarity-filter");
let currentCategory = "all";

const categoryButtons = document.querySelectorAll(".category-btn");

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
    (s, i) => (counts[i] || 0) > 0
  ).length;

  const total = stickers.reduce(
    (sum, s, i) => sum + (counts[i] || 0), 0
  );

  document.getElementById("collection-count").textContent =
    `${owned} / 34 種 所持`;

  document.getElementById("collection-percent").textContent =
    `達成率 ${Math.round(owned / 34 * 100)}% ・合計 ${total}枚`;

  list.innerHTML = "";

  stickers.forEach((sticker, index) => {
    const [name, rank, emoji] = sticker;
    const count = counts[index] || 0;

    if (!name.toLowerCase().includes(keyword)) return;
    if (rarity !== "all" && rank !== rarity) return;
    if (currentCategory === "owned" && count === 0) return;
if (currentCategory === "unowned" && count > 0) return;

    const card = document.createElement("article");

    card.className = `sticker ${count === 0 ? "unowned" : ""}`;

    card.innerHTML = `
      <div class="sticker-image">
        <img alt="${name}">
        
      </div>

      <div class="sticker-name">
        No.${String(index + 1).padStart(2, "0")} ${name}
      </div>

      <div class="rarity">${rank}</div>

      <div class="quantity">
        <button class="minus">−</button>
        <strong class="count-number">
  ${count}<small>枚</small>
</strong>
        <button class="plus">＋</button>
      </div>
    `;

    // 画像ファイル名
    // 5thは末尾に _5th を追加
    // 全角＆のファイル名にも対応
    const imageName = name.replace(/&/g, "＆");
    const suffix = rank === "5th" ? "_5th" : "";
    const imageBase = `Images/${imageName}${suffix}`;

    // PNGを優先し、なければJPGを読み込む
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
      counts[index] = Math.max(0, (counts[index] || 0) - 1);
      save();
    });

    card.querySelector(".plus").addEventListener("click", () => {
      counts[index] = (counts[index] || 0) + 1;
      save();
    });

    list.appendChild(card);
  });
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(counts));
    render();
  } catch {
    alert("保存できませんでした。");
  }
}

search.addEventListener("input", render);
filter.addEventListener("change", render);

render();
