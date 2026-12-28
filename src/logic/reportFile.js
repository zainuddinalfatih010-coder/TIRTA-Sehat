const escape = (text) => String(text).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const STYLE = `body{max-width:760px;margin:0 auto;padding:32px 20px;color:#08312f;font:16px/1.5 Outfit,system-ui,sans-serif}
h1{font-size:32px;line-height:1.2;margin:0 0 4px}h2{font-size:20px;margin:28px 0 8px;break-after:avoid}p{margin:6px 0}
table{width:100%;border-collapse:collapse}th,td{padding:7px 10px 7px 0;border-bottom:1px solid #d3e1dc;text-align:left;vertical-align:top}
tr{break-inside:avoid}.note{margin-top:28px;padding:14px 18px;border-radius:14px;background:#e6eeea}a{color:#0b5653;overflow-wrap:anywhere}`;

function block({ title, rows, head, lines }) {
  const cells = (row, tag) => `<tr>${row.map((cell) => `<${tag}>${escape(cell)}</${tag}>`).join("")}</tr>`;
  const table = rows ? `<table>${head ? `<thead>${cells(head, "th")}</thead>` : ""}<tbody>${rows.map((row) => cells(row, "td")).join("")}</tbody></table>` : "";
  return `<section><h2>${escape(title)}</h2>${table}${(lines ?? []).map((line) => `<p>${escape(line)}</p>`).join("")}</section>`;
}

/** Laporan sebagai satu berkas HTML utuh. Semua isian pengguna dibersihkan dulu supaya tidak dibaca sebagai kode. */
export function reportHtml({ language, title, subtitle, blocks, note }) {
  return `<!doctype html>
<html lang="${language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(title)}</title><style>${STYLE}</style></head>
<body><h1>${escape(title)}</h1><p>${escape(subtitle)}</p>${blocks.map(block).join("")}<p class="note">${escape(note)}</p></body></html>
`;
}

/** Membuka jendela cetak browser untuk laporan. Pengguna memilih "Simpan sebagai PDF" di sana. */
export function printHtml(html) {
  document.querySelector("iframe.print-frame")?.remove();
  return new Promise((resolve, reject) => {
    const frame = Object.assign(document.createElement("iframe"), { className: "print-frame", title: "PDF", srcdoc: html });
    frame.setAttribute("aria-hidden", "true");
    frame.onload = () => {
      try {
        frame.contentWindow.focus();
        frame.contentWindow.print();
        resolve();
      } catch (error) {
        reject(error);
      }
    };
    document.body.append(frame);
  });
}
