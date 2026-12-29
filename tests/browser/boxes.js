/**
 * Pemeriksa letak, dijalankan di dalam halaman. Jawabannya daftar masalah, kosong kalau rapi:
 * bertumpuk = dua kotak saling menutupi, menempel = isi kartu menyentuh garis atau sudut kartunya,
 * miring = tanda di tombol bulat tidak di tengah, keluar = tulisan keluar dari layar.
 */
export function layoutProblems() {
  const dialog = document.querySelector("dialog[open]");
  const roots = dialog ? [dialog] : [...document.querySelectorAll("header, .notice, main")];
  const found = new Set();
  const name = (element) => `${(element.closest("[class]")?.className ?? element.tagName).toString().trim().slice(0, 40)} "${(element.getAttribute("aria-label") || element.textContent).trim().slice(0, 22)}"`;
  const shown = (element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !element.closest(".sr-only, option, .side-columns, .waves, .materials");

  const isCard = (element) => {
    const style = getComputedStyle(element);
    if (style.display === "contents") return false;
    return Number.parseFloat(style.borderTopLeftRadius) >= 10 && (Number.parseFloat(style.borderTopWidth) > 0 || !/^(rgba\(0, 0, 0, 0\)|transparent)$/.test(style.backgroundColor) || style.backgroundImage !== "none");
  };

  // Yang terpotong wadah bergulir dihitung sebatas yang terlihat.
  const clipped = (element, box, kind) => {
    let { left, right, top, bottom } = box;
    for (let parent = kind === "tulisan" ? element : element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
      const { overflowX, overflowY } = getComputedStyle(parent);
      if (overflowX === "visible" && overflowY === "visible") continue;
      const edge = parent.getBoundingClientRect();
      if (overflowX !== "visible") { left = Math.max(left, edge.left); right = Math.min(right, edge.right); }
      if (overflowY !== "visible") { top = Math.max(top, edge.top); bottom = Math.min(bottom, edge.bottom); }
    }
    return { left, right, top, bottom, width: right - left, height: bottom - top };
  };

  const items = [];
  const add = (element, box, kind) => {
    const seen = clipped(element, box, kind);
    if (seen.width > 2 && seen.height > 2) items.push({ element, kind, box: seen });
  };
  for (const root of roots) {
    const words = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (words.nextNode()) {
      const parent = words.currentNode.parentElement;
      if (!words.currentNode.data.trim() || !shown(parent)) continue;
      const range = document.createRange();
      range.selectNodeContents(words.currentNode);
      for (const { left, right, top, bottom } of range.getClientRects()) {
        // Baris huruf punya ruang kosong di atas dan bawah. Yang dihitung bagian yang berisi huruf.
        const size = Number.parseFloat(getComputedStyle(parent).fontSize);
        const middle = (top + bottom) / 2;
        const half = size * 0.39;
        add(parent, { left, right, top: middle - half, bottom: middle + half }, "tulisan");
      }
    }
    for (const element of root.querySelectorAll("button, a, input:not(.sr-only), select, textarea, .pill, .surface-pill, .paper, .meter-line, .status-icon")) if (shown(element) && !element.matches(".zone-column")) add(element, element.getBoundingClientRect(), "benda");
    for (const element of root.querySelectorAll("p, span, strong, small")) if (shown(element) && isCard(element)) add(element, element.getBoundingClientRect(), "benda");
    for (const element of root.querySelectorAll(".solution-open img, .job-pictures img, .site-card img, .guide-steps img, .surface-tiles img")) if (shown(element)) add(element, element.getBoundingClientRect(), "gambar");
  }

  const owner = (element) => element.closest("button, a, label, select, .bubble, .dot, .runoff-slider, .rain-slider, .largest");
  const sticky = (element) => { for (let at = element; at && at !== document.body; at = at.parentElement) if (getComputedStyle(at).position === "sticky") return at; return null; };
  items.forEach((one, index) => items.slice(index + 1).forEach((two) => {
    if (one.element === two.element || one.element.contains(two.element) || two.element.contains(one.element)) return;
    const picture = [one, two].find(({ kind }) => kind === "gambar");
    const badge = [one, two].some(({ element }) => element.matches(".site-card .status-icon"));
    // Isi kartu lewat di belakang tombol yang menempel di bawah saat digulir.
    if (Boolean(sticky(one.element)) !== Boolean(sticky(two.element))) return;
    // Gambar boleh melewati area ketuk tetangganya, tetapi tidak boleh mengenai tulisan atau tombol bulat.
    const other = picture === one ? two : one;
    if (picture && !badge && other.kind !== "tulisan" && !other.element.matches(".round-button")) return;
    const mine = owner(one.element);
    if (mine && mine === owner(two.element) && !(picture && badge) && (one.kind === "benda" || two.kind === "benda")) return;
    const wide = Math.min(one.box.right, two.box.right) - Math.max(one.box.left, two.box.left);
    const high = Math.min(one.box.bottom, two.box.bottom) - Math.max(one.box.top, two.box.top);
    if (wide <= 1.5 || high <= 1.5) return;
    // Titik kecil di grafik berada di nilai paketnya, jadi letaknya tidak boleh digeser.
    if (one.element.matches(".dot, .dot *") && two.element.matches(".dot, .dot *")) return;
    if ([one, two].some(({ element }) => element.matches(".dot, .dot *")) && [one, two].some(({ element }) => element.matches(".bubble, .bubble *"))) return;
    // Di HP pendek gelembung tetangga sudah dipudarkan di bawah panahnya.
    if ([one, two].some(({ element }) => element.closest(".carousel-steps")) && [one, two].some(({ element }) => element.matches(".bubble, .bubble *, .bubble-glass"))) return;
    const round = (element) => element.matches(".bubble, .dot");
    if (round(one.element) && round(two.element)) {
      const apart = Math.hypot(one.box.left + one.box.right - two.box.left - two.box.right, one.box.top + one.box.bottom - two.box.top - two.box.bottom) / 2;
      const reach = ({ element, box }) => (element.matches(".dot") ? 5 : box.width / 2);
      if (apart >= reach(one) + reach(two) - 3) return;
    }
    // Seluruh kartu solusi bisa diketuk, jadi tombol + dan - memang berada di atas area ketuknya.
    const under = [one, two].find(({ element }) => element.matches(".solution-open"));
    if (under && [one, two].some(({ element }) => element.closest(".stepper"))) return;
    found.add(`bertumpuk: ${name(one.element)} × ${name(two.element)}`);
  }));

  // Jarak isi dari garis kartu, termasuk sudutnya yang membulat.
  const radius = (element, box) => Math.min(Number.parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0, box.width / 2, box.height / 2);
  const inside = (x, y, card, r, gap) => {
    const dx = Math.max(card.left + r - x, x - (card.right - r), 0);
    const dy = Math.max(card.top + r - y, y - (card.bottom - r), 0);
    return x >= card.left + gap && x <= card.right - gap && y >= card.top + gap && y <= card.bottom - gap && (dx === 0 || dy === 0 || Math.hypot(dx, dy) <= r - gap);
  };
  for (const { element, kind, box } of items) {
    // Tombol tanpa warna dan garis tidak punya tepi yang terlihat. Tulisannya tetap diperiksa.
    if (kind === "gambar" || (kind === "benda" && !isCard(element))) continue;
    let card = kind === "tulisan" ? element : element.parentElement;
    while (card && !roots.includes(card) && !(isCard(card) && !card.matches(".page"))) card = card.parentElement;
    if (!card || card.matches("header, main, .page, .panel, body")) continue;
    if (element.closest(".is-away")) continue;
    // Isi yang sedang digulir memang lewat di tepi wadahnya.
    if (card.scrollHeight > card.clientHeight + 2 && getComputedStyle(card).overflowY !== "visible") continue;
    const edge = card.getBoundingClientRect();
    // Yang memenuhi seluruh kartunya memang area ketuk kartu itu.
    if (kind === "benda" && box.width >= edge.width - 6 && box.height >= edge.height - 6) continue;
    const r = kind === "tulisan" ? 0 : radius(element, box);
    const inset = r * (1 - Math.SQRT1_2);
    const corners = [[box.left + inset, box.top + inset], [box.right - inset, box.top + inset], [box.left + inset, box.bottom - inset], [box.right - inset, box.bottom - inset]];
    const gap = kind === "tulisan" ? 2 : 1.5;
    if (corners.some(([x, y]) => !inside(x, y, edge, radius(card, edge), gap))) found.add(`menempel: ${name(element)} di ${name(card)}`);
  }

  for (const icon of roots.flatMap((root) => [...root.querySelectorAll("button > .icon:only-child, .add-zone-phone .icon")])) {
    const button = icon.parentElement;
    if (!shown(button)) continue;
    const [a, b] = [icon.getBoundingClientRect(), button.getBoundingClientRect()];
    if (Math.abs(a.left + a.right - b.left - b.right) > 2 || Math.abs(a.top + a.bottom - b.top - b.bottom) > 2) found.add(`miring: ${name(button)}`);
  }
  for (const { element, box } of items) if (box.right > innerWidth + 1 || box.left < -1) found.add(`keluar: ${name(element)}`);
  return [...found];
}
