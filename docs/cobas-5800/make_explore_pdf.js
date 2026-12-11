/* Build a bilingual (English / Bangla) interactive PDF of the
 * "Explore the cobas 5800 system" hotspot banner.
 *
 * The page is laid out as HTML and printed by Chromium, because Bangla needs
 * real text shaping (conjuncts, vowel-sign reordering) that plain PDF libraries
 * do not do. Interactivity is internal page links only, so it works in
 * Acrobat, Preview, Chrome and mobile viewers.
 *
 * Image and English texts:
 *   https://diagnostics.roche.com/global/en/products/instruments/cobas-5800-ins-6638.html
 *   https://roche.scene7.com/is/image/RocheDiaProd/5800_Hotspot_Banner?scl=1&fmt=png-alpha
 * Bangla texts are an unreviewed translation of the English ones.
 *
 * Usage: node make_explore_pdf.js   ->  cobas-5800-explore.pdf   (needs playwright)
 */
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");

const HERE = __dirname;
const b64 = f => fs.readFileSync(path.join(HERE, f)).toString("base64");

const W = 1280, H = 720, ORIG_W = 927, ORIG_H = 402, MARK = [14, 13];
const IMG_X = 40, IMG_W = W - 80, IMG_H = IMG_W * ORIG_H / ORIG_W, IMG_Y = H - 40 - IMG_H;
const SRC_W = 2880;                    // pixel width of the banner file
const RK = "র‍্যাক";   // "rack" in Bangla (ra + ZWJ + ya-phala)

// [data-left, data-top, { en: [title, body], bn: [title, body] }] — English exactly as published
const HOTSPOTS = [
  [356, 229, {
    en: ["Reagent cassette drawers", "Each drawer holds up to 3 reagent cassettes and is equipped with an RFID antenna so that the user can check the validity of the reagent cassettes before they are transported inside the system. Reagent cassettes can be loaded and unloaded continuously using these two drawers."],
    bn: ["রিএজেন্ট ক্যাসেট ড্রয়ার", "প্রতিটি ড্রয়ারে সর্বোচ্চ 3টি রিএজেন্ট ক্যাসেট রাখা যায় এবং এতে একটি RFID অ্যান্টেনা রয়েছে, যাতে রিএজেন্ট ক্যাসেটগুলো সিস্টেমের ভেতরে নেওয়ার আগে ব্যবহারকারী সেগুলোর বৈধতা যাচাই করতে পারেন। এই দুটি ড্রয়ার ব্যবহার করে রিএজেন্ট ক্যাসেট অবিরামভাবে লোড ও আনলোড করা যায়।"] }],
  [408, 238, {
    en: ["Bulk reagent drawer", "The bulk reagent drawer is loaded with dispensable reagents: wash reagent (1 x 4L), diluent (1 x 1L), and lysis reagent (2x 1L)."],
    bn: ["বাল্ক রিএজেন্ট ড্রয়ার", "বাল্ক রিএজেন্ট ড্রয়ারে বিতরণযোগ্য রিএজেন্ট লোড করা হয়: ওয়াশ রিএজেন্ট (1 x 4L), ডাইলুয়েন্ট (1 x 1L) এবং লাইসিস রিএজেন্ট (2 x 1L)।"] }],
  [429, 182, {
    en: ["Amplification plate drawer", "This drawer contains 2 positions for amplification plate cassettes (4 plates each) and 2 output positions (2 plates each) where the sealed amplification plates are placed by the instrument after the process."],
    bn: ["অ্যামপ্লিফিকেশন প্লেট ড্রয়ার", "এই ড্রয়ারে অ্যামপ্লিফিকেশন প্লেট ক্যাসেটের জন্য 2টি অবস্থান (প্রতিটিতে 4টি প্লেট) এবং 2টি আউটপুট অবস্থান (প্রতিটিতে 2টি প্লেট) রয়েছে, যেখানে প্রক্রিয়া শেষে যন্ত্রটি সিল করা অ্যামপ্লিফিকেশন প্লেটগুলো রাখে।"] }],
  [474, 182, {
    en: ["Control mini rack drawer", "The control mini racks contain the control material needed for carrying out IVD tests on the system. They are used as controls to monitor the functionality of reagent cassettes. Up to 16 control mini racks can be loaded into the control mini rack drawer."],
    bn: [`কন্ট্রোল মিনি ${RK} ড্রয়ার`, `কন্ট্রোল মিনি ${RK}ে সিস্টেমে IVD পরীক্ষা চালানোর জন্য প্রয়োজনীয় কন্ট্রোল উপাদান থাকে। রিএজেন্ট ক্যাসেটের কার্যকারিতা পর্যবেক্ষণের জন্য এগুলো কন্ট্রোল হিসেবে ব্যবহৃত হয়। কন্ট্রোল মিনি ${RK} ড্রয়ারে সর্বোচ্চ 16টি কন্ট্রোল মিনি ${RK} লোড করা যায়।`] }],
  [524, 181, {
    en: ["Sample loading area", "Samples can be loaded (and unloaded) continuously, without interrupting operation, using one of the three following sample carriers: 16-position tube carriers 5-position rack carriers Collection medium container carriers."],
    bn: ["নমুনা লোডিং এলাকা", `অপারেশন বন্ধ না করেই নমুনা অবিরামভাবে লোড (ও আনলোড) করা যায়, নিচের তিনটি নমুনা ক্যারিয়ারের যেকোনো একটি ব্যবহার করে: 16-পজিশন টিউব ক্যারিয়ার, 5-পজিশন ${RK} ক্যারিয়ার, কালেকশন মিডিয়াম কন্টেইনার ক্যারিয়ার।`] }],
  [465, 274, {
    en: ["Solid waste drawer", "This drawer contains a compartment for 1 solid waste bag with capacity for at least 20 runs or 480 samples. The instrument discards; processing plates, liquid waste plates, eluate tips and processing tips automatically after usage into the solid waste compartment."],
    bn: ["কঠিন বর্জ্য ড্রয়ার", "এই ড্রয়ারে 1টি কঠিন বর্জ্য ব্যাগের জন্য একটি কম্পার্টমেন্ট রয়েছে, যার ধারণক্ষমতা কমপক্ষে 20টি রান বা 480টি নমুনা। ব্যবহারের পর যন্ত্রটি প্রসেসিং প্লেট, তরল বর্জ্য প্লেট, এলুয়েট টিপ ও প্রসেসিং টিপ স্বয়ংক্রিয়ভাবে কঠিন বর্জ্য কম্পার্টমেন্টে ফেলে দেয়।"] }],
  [409, 313, {
    en: ["Liquid waste drawer", "This drawer contains 2 x 5L bottles for liquid waste. The liquid waste handling is fully automated. Hazardous waste can be separated from non-hazardous waste."],
    bn: ["তরল বর্জ্য ড্রয়ার", "এই ড্রয়ারে তরল বর্জ্যের জন্য 2 x 5L বোতল রয়েছে। তরল বর্জ্য ব্যবস্থাপনা সম্পূর্ণ স্বয়ংক্রিয়। বিপজ্জনক বর্জ্যকে অবিপজ্জনক বর্জ্য থেকে আলাদা রাখা যায়।"] }],
  [540, 330, {
    en: ["Processing plate, liquid waste plate, eluate tip tray and processing tip tray drawers", ""],
    bn: ["প্রসেসিং প্লেট, তরল বর্জ্য প্লেট, এলুয়েট টিপ ট্রে এবং প্রসেসিং টিপ ট্রে ড্রয়ার", ""] }],
];

const UI = {
  en: { title: "Explore the cobas<sup>®</sup> 5800 system", hint: "Select a hotspot to see what each part does", prev: "Previous", next: "Next", close: "Close" },
  bn: { title: "cobas<sup>®</sup> 5800 সিস্টেম ঘুরে দেখুন", hint: "প্রতিটি অংশের কাজ দেখতে একটি হটস্পট নির্বাচন করুন", prev: "আগের", next: "পরের", close: "বন্ধ করুন" },
};
const LANGS = [["en", "English"], ["bn", "বাংলা"]];

const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const xy = (l, t) => [IMG_X + (l + MARK[0]) / ORIG_W * IMG_W, IMG_Y + (t + MARK[1]) / ORIG_H * IMG_H];
const id = (lang, state) => `${lang}-${state}`;          // state: "overview" | "spot3"
const GLASS = `<svg viewBox="-10 -10 20 20"><g fill="none" stroke="#fff" stroke-linecap="round"><circle cx="-1.5" cy="-1.5" r="5" stroke-width="1.6"/><path d="M2.2 2.2 6 6" stroke-width="1.6"/><path d="M-3.7-1.5H.7M-1.5-3.7V.7" stroke-width="1.2"/></g></svg>`;

function page(lang, active) {
  const t = UI[lang], state = active === null ? "overview" : `spot${active}`, n = HOTSPOTS.length;
  const toggle = LANGS.map(([l, name]) => l === lang
    ? `<span class="on" lang="${l}">${name}</span>`
    : `<a href="#${id(l, state)}" lang="${l}">${name}</a>`).join("");
  const spots = HOTSPOTS.map(([l, tp], i) => {
    const [x, y] = xy(l, tp);
    return `<a class="spot${i === active ? " active" : ""}" style="left:${x}px;top:${y}px" href="#${id(lang, i === active ? "overview" : `spot${i}`)}">${GLASS}</a>`;
  }).join("");

  let detail = `<p class="hint">${t.hint}</p>`;
  if (active !== null) {
    const [l, tp, text] = HOTSPOTS[active], [title, body] = text[lang], [x, y] = xy(l, tp);
    const k = 300 / 420, zx = 90, zy = IMG_Y + (IMG_H - 300) / 2 + 10;
    const bx = (l + MARK[0]) * SRC_W / ORIG_W * k - 150, by = (tp + MARK[1]) * SRC_W / ORIG_W * k - 150;
    detail = `
      <svg class="wire" width="${W}" height="${H}"><line x1="${zx + 308}" y1="${zy + 150}" x2="${x}" y2="${y}"/></svg>
      <div class="zoom" style="left:${zx}px;top:${zy}px;background-size:${SRC_W * k}px auto;background-position:${-bx}px ${-by}px"></div>
      <div class="cardwrap"><div class="card">
        <a class="close" href="#${id(lang, "overview")}" aria-label="${t.close}"><svg viewBox="0 0 14 14"><path d="M1 1l12 12M13 1L1 13" stroke="#5f6368" stroke-width="1.6" stroke-linecap="round"/></svg></a>
        <h2>${esc(title)}</h2>${body ? `<p>${esc(body)}</p>` : ""}
        <nav><a href="#${id(lang, `spot${(active + n - 1) % n}`)}">&lt;&nbsp; ${t.prev}</a><span>${active + 1} / ${n}</span><a href="#${id(lang, `spot${(active + 1) % n}`)}">${t.next} &nbsp;&gt;</a></nav>
      </div></div>`;
  }
  return `<section class="page" id="${id(lang, state)}" lang="${lang}">
    <h1>${t.title}</h1><div class="lang">${toggle}</div>
    <div class="panel"></div>${detail}${spots}</section>`;
}

const font = (file, weight, range) => `@font-face{font-family:"Noto Sans Bengali";font-weight:${weight};src:url(data:font/woff2;base64,${b64("fonts/" + file)}) format("woff2");unicode-range:${range}}`;
const BN = "U+0951-0952,U+0964-0965,U+0980-09FE,U+1CD0,U+1CD2,U+1CD5-1CD6,U+1CD8,U+1CE1,U+1CEA,U+1CED,U+1CF2,U+1CF5-1CF7,U+200C-200D,U+20B9,U+25CC,U+A8F1";
const LATIN = "U+0000-00FF,U+2000-200B,U+200E-206F";

const html = `<!doctype html><html><head><meta charset="utf-8"><title>Explore the cobas 5800 system</title><style>
${font("noto-sans-bengali-bengali-400-normal.woff2", 400, BN)}${font("noto-sans-bengali-bengali-700-normal.woff2", 700, BN)}
${font("noto-sans-bengali-latin-400-normal.woff2", 400, LATIN)}${font("noto-sans-bengali-latin-700-normal.woff2", 700, LATIN)}
@page{size:${W}px ${H}px;margin:0}
*{box-sizing:border-box}html,body{margin:0}
body{font-family:"Noto Sans Bengali",sans-serif;color:#1a1a1a;-webkit-print-color-adjust:exact;print-color-adjust:exact}
a{text-decoration:none;color:inherit}
.page{position:relative;width:${W}px;height:${H}px;overflow:hidden;background:#fff;break-after:page}
h1{position:absolute;left:${IMG_X}px;top:34px;margin:0;font-size:30px;font-weight:400;line-height:1.3}
h1 sup{font-size:.45em;vertical-align:.9em}
.lang{position:absolute;right:${IMG_X}px;top:38px;display:flex;border:1.5px solid #0b41cd;border-radius:999px;overflow:hidden;font-size:14px;line-height:1}
.lang>*{padding:9px 18px 8px;color:#0b41cd}
.lang .on{background:#0b41cd;color:#fff;font-weight:700}
.panel{position:absolute;left:${IMG_X}px;top:${IMG_Y}px;width:${IMG_W}px;height:${IMG_H}px;background:#f5f5f5 url(data:image/png;base64,${b64("5800_Hotspot_Banner.png")}) 0 0/100% 100% no-repeat}
.hint{position:absolute;left:${IMG_X + 28}px;top:${IMG_Y + 22}px;margin:0;font-size:14px;color:#5f6368}
.spot{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:#0b41cd;display:block}
.spot svg{width:100%;height:100%;display:block}
.spot.active{box-shadow:0 0 0 4px #fff,0 0 0 6px #0b41cd}
.wire{position:absolute;left:0;top:0}.wire line{stroke:#0b41cd;stroke-width:1.2;stroke-dasharray:3 3}
.zoom{position:absolute;width:300px;height:300px;border-radius:10px;outline:8px solid #fff;background:#f5f5f5 url(data:image/png;base64,${b64("5800_Hotspot_Banner.png")}) no-repeat}
.cardwrap{position:absolute;left:${W - IMG_X - 40 - 340}px;top:${IMG_Y}px;width:340px;height:${IMG_H}px;display:flex;align-items:center}
.card{position:relative;width:100%;background:#fff;border-radius:12px;padding:24px 24px 18px 28px;box-shadow:2px 3px 0 #d9dde3}
.card::before{content:"";position:absolute;left:0;top:12px;bottom:12px;width:4px;background:#0b41cd}
.card h2{margin:0 26px 10px 0;font-size:19px;line-height:1.35;font-weight:700}
.card p{margin:0;font-size:14px;line-height:1.55;color:#3c4043}
:lang(bn) .card p{line-height:1.7}
.close{position:absolute;right:12px;top:12px;width:28px;height:28px;padding:7px;display:block}.close svg{display:block}
nav{display:flex;justify-content:space-between;align-items:center;margin-top:18px;font-size:12.5px;color:#5f6368}
nav a{color:#0b41cd;font-weight:700;padding:6px 0}
</style></head><body>
${LANGS.map(([l]) => [null, ...HOTSPOTS.keys()].map(a => page(l, a)).join("\n")).join("\n")}
</body></html>`;

(async () => {
  const browser = await chromium.launch();
  const p = await browser.newPage();
  await p.setContent(html, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  const out = path.join(HERE, "cobas-5800-explore.pdf");
  await p.pdf({ path: out, width: W + "px", height: H + "px", printBackground: true, preferCSSPageSize: true });
  await browser.close();
  console.log("wrote", out, Math.round(fs.statSync(out).size / 1024), "KB");
})();
