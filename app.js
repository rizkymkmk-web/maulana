// =============================
// Multi Proyek • Professional (Vanilla JS + LocalStorage)
// =============================

// ---------- Utils ----------
const fmtIDR = (n) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR" }).format(Number(n) || 0);
const fmtNum = (n) => new Intl.NumberFormat("id-ID").format(Number(n) || 0);
const pad = (n) => String(n).padStart(2, "0");
const nowISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};
const nowHuman = () => new Date().toLocaleString("id-ID");
const byDesc = (a, b) => (b.createdAt || "").localeCompare(a.createdAt || "");

const uid = () => crypto?.randomUUID?.() || String(Date.now()) + Math.random().toString(16).slice(2);

// numeric-only (keep empty allowed)
const onlyDigits = (v) => (v || "").replace(/\D+/g, "");
const toNumber = (v) => Number(String(v || "").replace(/[^0-9.]/g, "")) || 0;

const STORAGE_KEYS = ["sales", "payroll", "hotel", "credit", "laundry", "workshop"];

const store = {
  get(key, fallback = []) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  },
  set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  },
  exportAll() {
    const data = {};
    for (const k of STORAGE_KEYS) data[k] = store.get(k, []);
    return { exportedAt: nowISO(), app: "multi-proyek", version: "pro-1", data };
  },
  importAll(payload) {
    if (!payload || typeof payload !== "object") throw new Error("File tidak valid.");
    const data = payload.data || payload;
    for (const k of STORAGE_KEYS) {
      if (Array.isArray(data[k])) store.set(k, data[k]);
    }
  },
  resetAll() {
    for (const k of STORAGE_KEYS) localStorage.removeItem(k);
  }
};

// ---------- Toast ----------
const $toasts = document.getElementById("toasts");
function toast(title, text = "", type = "info") {
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `
    <div class="toast__title">${escapeHtml(title)}</div>
    <div class="toast__text">${escapeHtml(text)}</div>
    <div class="toast__bar"><span></span></div>
  `;
  $toasts.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

// ---------- Escape ----------
function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// ---------- Router ----------
const routes = ["home", "sales", "payroll", "hotel", "credit", "laundry", "workshop"];
const views = Object.fromEntries(routes.map(r => [r, document.getElementById(`view-${r}`)]));
const navItems = Array.from(document.querySelectorAll(".nav__item[data-route]"));
const crumb = document.getElementById("crumb");

function setRoute(route) {
  const r = routes.includes(route) ? route : "home";
  location.hash = `#${r}`;
}
function renderRoute() {
  const route = (location.hash || "#home").replace("#", "");
  for (const r of routes) views[r].hidden = r !== route;
  navItems.forEach(b => b.classList.toggle("is-active", b.dataset.route === route));
  crumb.textContent = navItems.find(b => b.dataset.route === route)?.innerText?.trim() || "Dashboard";
  // close sidebar in mobile
  document.getElementById("sidebar").classList.remove("is-open");

  // refresh module view
  refreshAll();
}
window.addEventListener("hashchange", renderRoute);

// ---------- Sidebar toggle ----------
const sidebar = document.getElementById("sidebar");
document.getElementById("btnToggleSidebar").addEventListener("click", () => {
  sidebar.classList.toggle("is-open");
});

// ---------- Theme ----------
const themeBtn = document.getElementById("btnTheme");
const THEME_KEY = "mp_theme";
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  themeBtn.textContent = t === "light" ? "☀️" : "🌙";
}
applyTheme(localStorage.getItem(THEME_KEY) || "dark");
themeBtn.addEventListener("click", () => {
  const next = (document.documentElement.dataset.theme === "dark") ? "light" : "dark";
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
});

// ---------- Clock + year ----------
document.getElementById("year").textContent = String(new Date().getFullYear());
const clockEl = document.getElementById("clock");
setInterval(() => clockEl.textContent = nowHuman(), 1000);
clockEl.textContent = nowHuman();

// ---------- Global search shortcut ----------
const globalSearch = document.getElementById("globalSearch");
window.addEventListener("keydown", (e) => {
  if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
    e.preventDefault();
    globalSearch?.focus();
  }
});

// ---------- Modal ----------
const modal = document.getElementById("modal");
const modalTitle = document.getElementById("modalTitle");
const modalSub = document.getElementById("modalSub");
const modalForm = document.getElementById("modalForm");
const modalSubmit = document.getElementById("modalSubmit");

let modalState = { module: null, mode: "create", id: null };

function openModal({ title, sub, module, mode, id, fields, submitText }) {
  modalState = { module, mode, id };
  modalTitle.textContent = title;
  modalSub.textContent = sub || "";
  modalSubmit.textContent = submitText || "Simpan";
  modalForm.innerHTML = fields.map(renderField).join("");
  modal.classList.add("is-open");
  modalForm.querySelector("input,select,textarea")?.focus();
}
function closeModal() {
  modal.classList.remove("is-open");
  modalForm.innerHTML = "";
  modalState = { module: null, mode: "create", id: null };
}
modal.addEventListener("click", (e) => {
  if (e.target?.matches("[data-close-modal]")) closeModal();
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && modal.classList.contains("is-open")) closeModal();
});

// ---------- Confirm ----------
const confirmEl = document.getElementById("confirm");
const confirmText = document.getElementById("confirmText");
const confirmOk = document.getElementById("confirmOk");
let confirmAction = null;

function openConfirm(text, onOk) {
  confirmText.textContent = text;
  confirmAction = onOk;
  confirmEl.classList.add("is-open");
}
function closeConfirm() {
  confirmEl.classList.remove("is-open");
  confirmAction = null;
}
confirmEl.addEventListener("click", (e) => {
  if (e.target?.matches("[data-close-confirm]")) closeConfirm();
});
confirmOk.addEventListener("click", () => {
  try { confirmAction?.(); } finally { closeConfirm(); }
});

// ---------- Field renderer ----------
function renderField(f) {
  const id = `f_${f.name}`;
  const required = f.required ? "required" : "";
  const placeholder = f.placeholder ? `placeholder="${escapeHtml(f.placeholder)}"` : "";
  const value = f.value ?? "";
  const help = f.help ? `<div class="help">${escapeHtml(f.help)}</div>` : "";
  const full = f.full ? "full" : "";
  const attrs = (f.attrs || "").trim();

  if (f.type === "select") {
    const options = (f.options || []).map(o => {
      const ov = typeof o === "string" ? o : o.value;
      const ol = typeof o === "string" ? o : o.label;
      const sel = String(ov) === String(value) ? "selected" : "";
      return `<option value="${escapeHtml(ov)}" ${sel}>${escapeHtml(ol)}</option>`;
    }).join("");
    return `
      <div class="field ${full}">
        <label for="${id}">${escapeHtml(f.label)}</label>
        <select id="${id}" name="${escapeHtml(f.name)}" ${required} ${attrs}>${options}</select>
        ${help}
        <div class="error" data-error-for="${escapeHtml(f.name)}"></div>
      </div>
    `;
  }

  if (f.type === "textarea") {
    return `
      <div class="field ${full}">
        <label for="${id}">${escapeHtml(f.label)}</label>
        <textarea id="${id}" name="${escapeHtml(f.name)}" ${required} ${placeholder} ${attrs}>${escapeHtml(value)}</textarea>
        ${help}
        <div class="error" data-error-for="${escapeHtml(f.name)}"></div>
      </div>
    `;
  }

  // input
  const inputType = f.type || "text";
  const inputValue = inputType === "date" || inputType === "datetime-local" ? escapeHtml(value) : escapeHtml(String(value));
  return `
    <div class="field ${full}">
      <label for="${id}">${escapeHtml(f.label)}</label>
      <input id="${id}" name="${escapeHtml(f.name)}" type="${escapeHtml(inputType)}" value="${inputValue}" ${required} ${placeholder} ${attrs}/>
      ${help}
      <div class="error" data-error-for="${escapeHtml(f.name)}"></div>
    </div>
  `;
}

function setFieldError(name, message) {
  const el = modalForm.querySelector(`[data-error-for="${CSS.escape(name)}"]`);
  if (el) el.textContent = message || "";
}

// ---------- Generic helpers for tables ----------
function actionButtons(module, id) {
  return `
    <button class="btn ghost" data-action="edit" data-module="${module}" data-id="${id}">Edit</button>
    <button class="btn danger" data-action="delete" data-module="${module}" data-id="${id}">Hapus</button>
  `;
}
function statusSelect(module, id, value) {
  const opts = ["Masuk", "Proses", "Selesai", "Diambil"].map(s => {
    const sel = s === value ? "selected" : "";
    return `<option value="${s}" ${sel}>${s}</option>`;
  }).join("");
  return `<select data-action="status" data-module="${module}" data-id="${id}">${opts}</select>`;
}

function badgeForStatus(status) {
  const s = String(status || "Masuk");
  if (s === "Diambil") return `<span class="badge ok">${s}</span>`;
  if (s === "Selesai") return `<span class="badge warn">${s}</span>`;
  if (s === "Proses") return `<span class="badge">${s}</span>`;
  return `<span class="badge danger">${s}</span>`;
}

// ---------- Modules: Schemas ----------
const schemas = {
  sales: {
    title: "Penjualan",
    key: "sales",
    kpi: (items) => ({
      "Total Transaksi": fmtNum(items.length),
      "Omzet": fmtIDR(items.reduce((a, x) => a + toNumber(x.total), 0)),
      "Rata-rata / Transaksi": fmtIDR(items.length ? items.reduce((a, x) => a + toNumber(x.total), 0) / items.length : 0),
      "Terakhir Input": items[0]?.createdAt ? new Date(items[0].createdAt).toLocaleString("id-ID") : "—"
    }),
    form: (item = {}) => ({
      title: item.id ? "Edit Penjualan" : "Tambah Penjualan",
      sub: "Isi data transaksi penjualan.",
      fields: [
        { name:"nama", label:"Nama Pembeli", required:true, value:item.nama || "" },
        { name:"barang", label:"Nama Barang", required:true, value:item.barang || "" },
        { name:"qty", label:"Qty", type:"text", required:true, value:item.qty || "", attrs:'inputmode="numeric"', help:"Hanya angka." },
        { name:"harga", label:"Harga Satuan", type:"text", required:true, value:item.harga || "", attrs:'inputmode="numeric"', help:"Hanya angka. Contoh: 15000" },
      ]
    }),
    normalize: (raw) => {
      const qty = toNumber(raw.qty);
      const harga = toNumber(raw.harga);
      return { ...raw, qty, harga, total: qty * harga };
    },
    validate: (raw) => {
      const e = {};
      if (!raw.nama?.trim()) e.nama = "Nama wajib diisi.";
      if (!raw.barang?.trim()) e.barang = "Barang wajib diisi.";
      if (!onlyDigits(String(raw.qty)).trim()) e.qty = "Qty harus angka.";
      if (!onlyDigits(String(raw.harga)).trim()) e.harga = "Harga harus angka.";
      return e;
    },
    row: (x) => `
      <tr>
        <td>${escapeHtml(new Date(x.createdAt).toLocaleString("id-ID"))}</td>
        <td>${escapeHtml(x.nama)}</td>
        <td>${escapeHtml(x.barang)}</td>
        <td class="right">${fmtNum(x.qty)}</td>
        <td class="right">${fmtIDR(x.harga)}</td>
        <td class="right"><b>${fmtIDR(x.total)}</b></td>
        <td class="right">${actionButtons("sales", x.id)}</td>
      </tr>
    `,
    searchText: (x) => `${x.nama} ${x.barang}`.toLowerCase()
  },

  payroll: {
    title: "Penggajian",
    key: "payroll",
    kpi: (items) => ({
      "Total Pegawai": fmtNum(items.length),
      "Total Dibayar": fmtIDR(items.reduce((a, x) => a + toNumber(x.total), 0)),
      "Rata-rata Gaji": fmtIDR(items.length ? items.reduce((a, x) => a + toNumber(x.total), 0) / items.length : 0),
      "Terakhir Input": items[0]?.createdAt ? new Date(items[0].createdAt).toLocaleString("id-ID") : "—"
    }),
    form: (item = {}) => ({
      title: item.id ? "Edit Penggajian" : "Tambah Penggajian",
      sub: "Hitung gaji pokok + lembur + bonus.",
      fields: [
        { name:"nama", label:"Nama Pegawai", required:true, value:item.nama || "" },
        { name:"jabatan", label:"Jabatan", required:true, value:item.jabatan || "" },
        { name:"gajiPokok", label:"Gaji Pokok", type:"text", required:true, value:item.gajiPokok || "", attrs:'inputmode="numeric"' },
        { name:"lembur", label:"Lembur", type:"text", required:true, value:item.lembur || "", attrs:'inputmode="numeric"' },
        { name:"bonus", label:"Bonus", type:"text", required:true, value:item.bonus || "", attrs:'inputmode="numeric"' },
      ]
    }),
    normalize: (raw) => {
      const gajiPokok = toNumber(raw.gajiPokok);
      const lembur = toNumber(raw.lembur);
      const bonus = toNumber(raw.bonus);
      return { ...raw, gajiPokok, lembur, bonus, total: gajiPokok + lembur + bonus };
    },
    validate: (raw) => {
      const e = {};
      if (!raw.nama?.trim()) e.nama = "Nama wajib diisi.";
      if (!raw.jabatan?.trim()) e.jabatan = "Jabatan wajib diisi.";
      ["gajiPokok","lembur","bonus"].forEach(k => { if (!onlyDigits(String(raw[k])).trim()) e[k] = "Harus angka."; });
      return e;
    },
    row: (x) => `
      <tr>
        <td>${escapeHtml(new Date(x.createdAt).toLocaleString("id-ID"))}</td>
        <td>${escapeHtml(x.nama)}</td>
        <td>${escapeHtml(x.jabatan)}</td>
        <td class="right">${fmtIDR(x.gajiPokok)}</td>
        <td class="right">${fmtIDR(x.lembur)}</td>
        <td class="right">${fmtIDR(x.bonus)}</td>
        <td class="right"><b>${fmtIDR(x.total)}</b></td>
        <td class="right">${actionButtons("payroll", x.id)}</td>
      </tr>
    `,
    searchText: (x) => `${x.nama} ${x.jabatan}`.toLowerCase()
  },

  hotel: {
    title: "Reservasi Hotel",
    key: "hotel",
    kpi: (items) => ({
      "Total Reservasi": fmtNum(items.length),
      "Total Pendapatan": fmtIDR(items.reduce((a, x) => a + toNumber(x.total), 0)),
      "Rata-rata / Reservasi": fmtIDR(items.length ? items.reduce((a, x) => a + toNumber(x.total), 0) / items.length : 0),
      "Terakhir Input": items[0]?.createdAt ? new Date(items[0].createdAt).toLocaleString("id-ID") : "—"
    }),
    form: (item = {}) => ({
      title: item.id ? "Edit Reservasi" : "Tambah Reservasi",
      sub: "Durasi malam dihitung otomatis dari check-in/out.",
      fields: [
        { name:"nama", label:"Nama Tamu", required:true, value:item.nama || "" },
        { name:"kamar", label:"Tipe Kamar", required:true, value:item.kamar || "" },
        { name:"checkIn", label:"Check-in", type:"date", required:true, value:item.checkIn || "" },
        { name:"checkOut", label:"Check-out", type:"date", required:true, value:item.checkOut || "" },
        { name:"hargaMalam", label:"Harga per Malam", type:"text", required:true, value:item.hargaMalam || "", attrs:'inputmode="numeric"' },
      ]
    }),
    normalize: (raw) => {
      const hargaMalam = toNumber(raw.hargaMalam);
      const nights = calcNights(raw.checkIn, raw.checkOut);
      return { ...raw, hargaMalam, nights, total: nights * hargaMalam };
    },
    validate: (raw) => {
      const e = {};
      if (!raw.nama?.trim()) e.nama = "Nama wajib diisi.";
      if (!raw.kamar?.trim()) e.kamar = "Kamar wajib diisi.";
      if (!raw.checkIn) e.checkIn = "Check-in wajib.";
      if (!raw.checkOut) e.checkOut = "Check-out wajib.";
      if (raw.checkIn && raw.checkOut && calcNights(raw.checkIn, raw.checkOut) <= 0) e.checkOut = "Check-out harus setelah check-in.";
      if (!onlyDigits(String(raw.hargaMalam)).trim()) e.hargaMalam = "Harga harus angka.";
      return e;
    },
    row: (x) => `
      <tr>
        <td>${escapeHtml(new Date(x.createdAt).toLocaleString("id-ID"))}</td>
        <td>${escapeHtml(x.nama)}</td>
        <td>${escapeHtml(x.kamar)}</td>
        <td>${escapeHtml(x.checkIn)}</td>
        <td>${escapeHtml(x.checkOut)}</td>
        <td class="right">${fmtNum(x.nights)}</td>
        <td class="right">${fmtIDR(x.hargaMalam)}</td>
        <td class="right"><b>${fmtIDR(x.total)}</b></td>
        <td class="right">${actionButtons("hotel", x.id)}</td>
      </tr>
    `,
    searchText: (x) => `${x.nama} ${x.kamar}`.toLowerCase()
  },

  credit: {
    title: "Kredit Motor",
    key: "credit",
    kpi: (items) => ({
      "Total Pengajuan": fmtNum(items.length),
      "Total Harga": fmtIDR(items.reduce((a, x) => a + toNumber(x.harga), 0)),
      "Total DP": fmtIDR(items.reduce((a, x) => a + toNumber(x.dp), 0)),
      "Terakhir Input": items[0]?.createdAt ? new Date(items[0].createdAt).toLocaleString("id-ID") : "—"
    }),
    form: (item = {}) => ({
      title: item.id ? "Edit Kredit" : "Tambah Kredit",
      sub: "Angsuran/bln dihitung sederhana: (harga - dp + bunga) / tenor.",
      fields: [
        { name:"nama", label:"Nama Pembeli", required:true, value:item.nama || "" },
        { name:"motor", label:"Nama Motor", required:true, value:item.motor || "" },
        { name:"harga", label:"Harga Motor", type:"text", required:true, value:item.harga || "", attrs:'inputmode="numeric"' },
        { name:"dp", label:"DP", type:"text", required:true, value:item.dp || "", attrs:'inputmode="numeric"' },
        { name:"tenor", label:"Tenor (bulan)", type:"text", required:true, value:item.tenor || "", attrs:'inputmode="numeric"' },
        { name:"bunga", label:"Bunga (%)", type:"text", required:true, value:item.bunga || "", attrs:'inputmode="numeric"', help:"Contoh: 10 untuk 10%." },
      ]
    }),
    normalize: (raw) => {
      const harga = toNumber(raw.harga);
      const dp = toNumber(raw.dp);
      const tenor = Math.max(1, Math.floor(toNumber(raw.tenor)));
      const bunga = toNumber(raw.bunga); // percent
      const pokok = Math.max(0, harga - dp);
      const bungaNominal = pokok * (bunga / 100);
      const angsuran = (pokok + bungaNominal) / tenor;
      return { ...raw, harga, dp, tenor, bunga, angsuran: Math.round(angsuran) };
    },
    validate: (raw) => {
      const e = {};
      if (!raw.nama?.trim()) e.nama = "Nama wajib diisi.";
      if (!raw.motor?.trim()) e.motor = "Motor wajib diisi.";
      ["harga","dp","tenor","bunga"].forEach(k => { if (!onlyDigits(String(raw[k])).trim()) e[k] = "Harus angka."; });
      if (toNumber(raw.tenor) <= 0) e.tenor = "Tenor minimal 1.";
      if (toNumber(raw.dp) > toNumber(raw.harga)) e.dp = "DP tidak boleh lebih besar dari harga.";
      return e;
    },
    row: (x) => `
      <tr>
        <td>${escapeHtml(new Date(x.createdAt).toLocaleString("id-ID"))}</td>
        <td>${escapeHtml(x.nama)}</td>
        <td>${escapeHtml(x.motor)}</td>
        <td class="right">${fmtIDR(x.harga)}</td>
        <td class="right">${fmtIDR(x.dp)}</td>
        <td class="right">${fmtNum(x.tenor)}</td>
        <td class="right">${fmtNum(x.bunga)}%</td>
        <td class="right"><b>${fmtIDR(x.angsuran)}</b></td>
        <td class="right">${actionButtons("credit", x.id)}</td>
      </tr>
    `,
    searchText: (x) => `${x.nama} ${x.motor}`.toLowerCase()
  },

  laundry: {
    title: "Laundry",
    key: "laundry",
    kpi: (items) => ({
      "Order Masuk": fmtNum(items.filter(x => x.status === "Masuk").length),
      "Dalam Proses": fmtNum(items.filter(x => x.status === "Proses").length),
      "Selesai/Diambil": fmtNum(items.filter(x => ["Selesai","Diambil"].includes(x.status)).length),
      "Total Pendapatan": fmtIDR(items.reduce((a, x) => a + toNumber(x.total), 0)),
    }),
    form: (item = {}) => ({
      title: item.id ? "Edit Laundry" : "Tambah Laundry",
      sub: "Harga per kg otomatis 7000.",
      fields: [
        { name:"nama", label:"Nama", required:true, value:item.nama || "" },
        { name:"hp", label:"No HP", type:"text", required:true, value:item.hp || "", attrs:'inputmode="numeric"', help:"Hanya angka." },
        { name:"alamat", label:"Alamat", required:true, value:item.alamat || "", full:true },
        { name:"tgl", label:"Tanggal Order", type:"date", required:true, value:item.tgl || "" },
        { name:"berat", label:"Berat (kg)", type:"text", required:true, value:item.berat || "", attrs:'inputmode="numeric"', help:"Hanya angka, boleh desimal." },
        { name:"status", label:"Status", type:"select", required:true, value:item.status || "Masuk", options:["Masuk","Proses","Selesai","Diambil"] },
      ]
    }),
    normalize: (raw) => {
      const hp = onlyDigits(raw.hp);
      const berat = Number(String(raw.berat || "").replace(",", ".")) || 0;
      const hargaKg = 7000;
      return { ...raw, hp, berat, hargaKg, total: Math.round(berat * hargaKg) };
    },
    validate: (raw) => {
      const e = {};
      if (!raw.nama?.trim()) e.nama = "Nama wajib diisi.";
      if (!onlyDigits(String(raw.hp)).trim()) e.hp = "No HP harus angka.";
      if (!raw.alamat?.trim()) e.alamat = "Alamat wajib diisi.";
      if (!raw.tgl) e.tgl = "Tanggal wajib diisi.";
      if (!String(raw.berat || "").trim()) e.berat = "Berat wajib diisi.";
      const w = Number(String(raw.berat || "").replace(",", "."));
      if (!(w > 0)) e.berat = "Berat harus > 0.";
      return e;
    },
    row: (x) => `
      <tr>
        <td>${escapeHtml(new Date(x.createdAt).toLocaleString("id-ID"))}</td>
        <td>${escapeHtml(x.nama)}</td>
        <td>${escapeHtml(x.hp)}</td>
        <td>${escapeHtml(x.alamat)}</td>
        <td>${escapeHtml(x.tgl)}</td>
        <td class="right">${escapeHtml(String(x.berat))}</td>
        <td class="right">${fmtIDR(x.hargaKg)}</td>
        <td class="right"><b>${fmtIDR(x.total)}</b></td>
        <td>${statusSelect("laundry", x.id, x.status)} ${badgeForStatus(x.status)}</td>
        <td class="right">${actionButtons("laundry", x.id)}</td>
      </tr>
    `,
    searchText: (x) => `${x.nama} ${x.hp}`.toLowerCase()
  },

  workshop: {
    title: "Bengkel",
    key: "workshop",
    kpi: (items) => ({
      "Servis Masuk": fmtNum(items.filter(x => x.status === "Masuk").length),
      "Dalam Proses": fmtNum(items.filter(x => x.status === "Proses").length),
      "Selesai/Diambil": fmtNum(items.filter(x => ["Selesai","Diambil"].includes(x.status)).length),
      "Total Pendapatan": fmtIDR(items.reduce((a, x) => a + toNumber(x.total), 0)),
    }),
    form: (item = {}) => ({
      title: item.id ? "Edit Servis" : "Tambah Servis",
      sub: "No HP hanya angka. Total = jasa + sparepart.",
      fields: [
        { name:"nama", label:"Nama Pelanggan", required:true, value:item.nama || "" },
        { name:"hp", label:"No HP", type:"text", required:true, value:item.hp || "", attrs:'inputmode="numeric"', help:"Hanya angka." },
        { name:"tglMasuk", label:"Tanggal Masuk", type:"date", required:true, value:item.tglMasuk || "" },
        { name:"kendaraan", label:"Jenis Kendaraan", required:true, value:item.kendaraan || "" },
        { name:"plat", label:"Plat Nomor", required:true, value:item.plat || "", help:"Contoh: H 1234 AB" },
        { name:"servis", label:"Jenis Servis", required:true, value:item.servis || "", full:true },
        { name:"jasa", label:"Biaya Jasa", type:"text", required:true, value:item.jasa || "", attrs:'inputmode="numeric"' },
        { name:"sparepart", label:"Biaya Sparepart", type:"text", required:true, value:item.sparepart || "", attrs:'inputmode="numeric"' },
        { name:"status", label:"Status", type:"select", required:true, value:item.status || "Masuk", options:["Masuk","Proses","Selesai","Diambil"] },
      ]
    }),
    normalize: (raw) => {
      const hp = onlyDigits(raw.hp);
      const jasa = toNumber(raw.jasa);
      const sparepart = toNumber(raw.sparepart);
      const plat = String(raw.plat || "").toUpperCase().replace(/\s+/g, " ").trim();
      return { ...raw, hp, jasa, sparepart, plat, total: jasa + sparepart };
    },
    validate: (raw) => {
      const e = {};
      if (!raw.nama?.trim()) e.nama = "Nama wajib diisi.";
      if (!onlyDigits(String(raw.hp)).trim()) e.hp = "No HP harus angka.";
      if (!raw.tglMasuk) e.tglMasuk = "Tanggal masuk wajib.";
      if (!raw.kendaraan?.trim()) e.kendaraan = "Kendaraan wajib.";
      if (!raw.plat?.trim()) e.plat = "Plat wajib.";
      if (!raw.servis?.trim()) e.servis = "Jenis servis wajib.";
      ["jasa","sparepart"].forEach(k => { if (!onlyDigits(String(raw[k])).trim()) e[k] = "Harus angka."; });
      return e;
    },
    row: (x) => `
      <tr>
        <td>${escapeHtml(new Date(x.createdAt).toLocaleString("id-ID"))}</td>
        <td>${escapeHtml(x.nama)}</td>
        <td>${escapeHtml(x.hp)}</td>
        <td>${escapeHtml(x.tglMasuk)}</td>
        <td>${escapeHtml(x.kendaraan)}</td>
        <td><b>${escapeHtml(x.plat)}</b></td>
        <td>${escapeHtml(x.servis)}</td>
        <td class="right">${fmtIDR(x.jasa)}</td>
        <td class="right">${fmtIDR(x.sparepart)}</td>
        <td class="right"><b>${fmtIDR(x.total)}</b></td>
        <td>${statusSelect("workshop", x.id, x.status)} ${badgeForStatus(x.status)}</td>
        <td class="right">${actionButtons("workshop", x.id)}</td>
      </tr>
    `,
    searchText: (x) => `${x.nama} ${x.hp} ${x.plat}`.toLowerCase()
  },
};

// nights helper
function calcNights(checkIn, checkOut) {
  try {
    const a = new Date(checkIn);
    const b = new Date(checkOut);
    const ms = b - a;
    return Math.floor(ms / (1000 * 60 * 60 * 24));
  } catch { return 0; }
}

// ---------- Rendering ----------
function renderKpi(containerId, obj) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = Object.entries(obj).map(([k, v]) => `
    <div class="kpi-card">
      <div class="kpi-card__label">${escapeHtml(k)}</div>
      <div class="kpi-card__value">${escapeHtml(v)}</div>
      <div class="kpi-card__hint">Update realtime dari LocalStorage</div>
    </div>
  `).join("");
}

function renderTable(tableId, rowsHtml) {
  const tbody = document.querySelector(`#${CSS.escape(tableId)} tbody`);
  if (!tbody) return;
  tbody.innerHTML = rowsHtml || `<tr><td colspan="99" class="muted">Belum ada data.</td></tr>`;
}

function refreshStorageInfo() {
  const el = document.getElementById("storageInfo");
  if (!el) return;
  const bytes = STORAGE_KEYS.reduce((a, k) => a + (localStorage.getItem(k)?.length || 0), 0);
  el.textContent = `${fmtNum(bytes)} bytes`;
}

// Dashboard data
function refreshHome() {
  const all = STORAGE_KEYS.flatMap(k => store.get(k, []).map(x => ({ ...x, _module: k })));
  all.sort(byDesc);

  // KPI ringkas
  const totals = {
    "Total Data": fmtNum(all.length),
    "Total Pendapatan": fmtIDR(all.reduce((a, x) => a + toNumber(x.total || x.angsuran || 0), 0)),
    "Modul Aktif": fmtNum(STORAGE_KEYS.filter(k => store.get(k, []).length).length),
    "Update Terakhir": all[0]?.createdAt ? new Date(all[0].createdAt).toLocaleString("id-ID") : "—"
  };
  renderKpi("homeKpi", totals);

  // recent
  const recent = all.slice(0, 8).map(x => {
    const modName = schemas[x._module]?.title || x._module;
    const summary = (() => {
      if (x._module === "sales") return `${x.nama} • ${x.barang} x${x.qty}`;
      if (x._module === "payroll") return `${x.nama} • ${x.jabatan}`;
      if (x._module === "hotel") return `${x.nama} • ${x.kamar} • ${x.nights} malam`;
      if (x._module === "credit") return `${x.nama} • ${x.motor} • tenor ${x.tenor} bln`;
      if (x._module === "laundry") return `${x.nama} • ${x.hp} • ${x.berat} kg • ${x.status}`;
      if (x._module === "workshop") return `${x.nama} • ${x.plat} • ${x.status}`;
      return x.id;
    })();

    const total = x.total ?? x.angsuran ?? 0;
    return `
      <tr>
        <td>${escapeHtml(new Date(x.createdAt).toLocaleString("id-ID"))}</td>
        <td>${escapeHtml(modName)}</td>
        <td>${escapeHtml(summary)}</td>
        <td class="right"><b>${fmtIDR(total)}</b></td>
      </tr>
    `;
  }).join("");

  renderTable("homeRecent", recent);
}

// module refreshers
function refreshModule(module) {
  const schema = schemas[module];
  const items = store.get(schema.key, []).sort(byDesc);

  // KPI
  renderKpi(`${module}Kpi`, schema.kpi(items));

  // search
  const input = document.getElementById(`${module}Search`);
  const q = (input?.value || "").trim().toLowerCase();
  const filtered = q ? items.filter(x => schema.searchText(x).includes(q)) : items;

  // table
  const rows = filtered.map(schema.row).join("");
  renderTable(`${module}Table`, rows);
}

function refreshAll() {
  refreshStorageInfo();
  refreshHome();
  ["sales","payroll","hotel","credit","laundry","workshop"].forEach(refreshModule);
}

// ---------- Event: open add modal ----------
document.addEventListener("click", (e) => {
  const btn = e.target?.closest("[data-open-modal]");
  if (!btn) return;

  const module = String(btn.getAttribute("data-open-modal") || "").replace("Modal", "");
  const schema = schemas[module];
  if (!schema) return;

  const cfg = schema.form({});
  openModal({
    title: cfg.title,
    sub: cfg.sub,
    module,
    mode: "create",
    id: null,
    fields: cfg.fields,
    submitText: "Simpan"
  });

  // live numeric enforcement
  wireNumericInputs(module);
});

// ---------- Numeric enforcement inside modal ----------
function wireNumericInputs(module) {
  const schema = schemas[module];
  if (!schema) return;
  // enforce digits for selected fields
  const numericFields = ["qty","harga","gajiPokok","lembur","bonus","hargaMalam","harga","dp","tenor","bunga","hp","jasa","sparepart"];
  numericFields.forEach(name => {
    const el = modalForm.querySelector(`[name="${CSS.escape(name)}"]`);
    if (!el) return;
    el.addEventListener("input", () => {
      // laundry berat can be decimal
      if (name === "berat") return;
      el.value = onlyDigits(el.value);
    });
  });
  const hp = modalForm.querySelector('[name="hp"]');
  if (hp) hp.addEventListener("input", () => hp.value = onlyDigits(hp.value));
}

// ---------- Modal submit (create/edit) ----------
modalForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const module = modalState.module;
  const schema = schemas[module];
  if (!schema) return;

  // collect form
  const fd = new FormData(modalForm);
  const raw = Object.fromEntries(fd.entries());

  // validate
  const errs = schema.validate(raw);
  // clear previous errors
  modalForm.querySelectorAll("[data-error-for]").forEach(el => el.textContent = "");
  const keys = Object.keys(errs);
  if (keys.length) {
    keys.forEach(k => setFieldError(k, errs[k]));
    toast("Periksa input", "Masih ada field yang belum benar.");
    return;
  }

  // normalize
  const normalized = schema.normalize(raw);

  // upsert
  const items = store.get(schema.key, []);
  if (modalState.mode === "edit" && modalState.id) {
    const idx = items.findIndex(x => x.id === modalState.id);
    if (idx >= 0) items[idx] = { ...items[idx], ...normalized };
    toast("Berhasil", "Data diperbarui.");
  } else {
    items.push({
      id: uid(),
      createdAt: nowISO(),
      ...normalized
    });
    toast("Berhasil", "Data ditambahkan.");
  }
  store.set(schema.key, items);
  closeModal();
  refreshAll();
});

// ---------- Table actions (edit/delete/status) ----------
document.addEventListener("click", (e) => {
  const btn = e.target?.closest("[data-action]");
  if (!btn) return;
  const action = btn.getAttribute("data-action");
  const module = btn.getAttribute("data-module");
  const id = btn.getAttribute("data-id");
  if (!schemas[module]) return;

  if (action === "edit") {
    const schema = schemas[module];
    const items = store.get(schema.key, []);
    const item = items.find(x => x.id === id);
    if (!item) return toast("Gagal", "Data tidak ditemukan.");
    const cfg = schema.form(item);

    openModal({
      title: cfg.title,
      sub: cfg.sub,
      module,
      mode: "edit",
      id,
      fields: cfg.fields.map(f => ({ ...f, value: item[f.name] ?? f.value })),
      submitText: "Update"
    });
    wireNumericInputs(module);
  }

  if (action === "delete") {
    const schema = schemas[module];
    openConfirm("Yakin ingin menghapus data ini? Aksi tidak bisa dibatalkan.", () => {
      const items = store.get(schema.key, []).filter(x => x.id !== id);
      store.set(schema.key, items);
      toast("Terhapus", "Data sudah dihapus.");
      refreshAll();
    });
  }
});

document.addEventListener("change", (e) => {
  const sel = e.target?.closest('select[data-action="status"]');
  if (!sel) return;
  const module = sel.getAttribute("data-module");
  const id = sel.getAttribute("data-id");
  const schema = schemas[module];
  if (!schema) return;

  const items = store.get(schema.key, []);
  const idx = items.findIndex(x => x.id === id);
  if (idx < 0) return;
  items[idx].status = sel.value;
  store.set(schema.key, items);
  toast("Status diperbarui", `${schema.title}: ${sel.value}`);
  refreshAll();
});

// ---------- Search per module ----------
["sales","payroll","hotel","credit","laundry","workshop"].forEach(module => {
  const input = document.getElementById(`${module}Search`);
  const clear = document.getElementById(`${module}Clear`);
  if (input) input.addEventListener("input", () => refreshModule(module));
  if (clear) clear.addEventListener("click", () => { input.value=""; refreshModule(module); });
});

// ---------- Global Search ----------
globalSearch?.addEventListener("input", () => {
  const q = (globalSearch.value || "").trim().toLowerCase();
  if (!q) return;

  // find best match among modules
  const matches = [];
  for (const module of ["laundry","workshop","sales","payroll","hotel","credit"]) {
    const schema = schemas[module];
    const items = store.get(schema.key, []);
    const m = items.find(x => schema.searchText(x).includes(q));
    if (m) { matches.push({ module, item: m }); }
  }
  if (matches.length) {
    const { module } = matches[0];
    setRoute(module);
    // copy query into module search
    const input = document.getElementById(`${module}Search`);
    if (input) { input.value = globalSearch.value; refreshModule(module); }
  }
});

// ---------- Export / Import ----------
document.getElementById("btnExport").addEventListener("click", () => {
  const payload = store.exportAll();
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `multi-proyek-backup-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast("Export sukses", "File backup (JSON) sudah diunduh.");
});

document.getElementById("fileImport").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const payload = JSON.parse(text);
    store.importAll(payload);
    toast("Import sukses", "Data berhasil dipulihkan.");
    refreshAll();
  } catch (err) {
    toast("Import gagal", err?.message || "File tidak valid.");
  } finally {
    e.target.value = "";
  }
});

// ---------- Reset ----------
document.getElementById("btnReset").addEventListener("click", () => {
  openConfirm("Reset akan menghapus semua data demo (LocalStorage). Lanjutkan?", () => {
    store.resetAll();
    toast("Reset selesai", "Semua data dihapus.");
    refreshAll();
  });
});

// ---------- Init ----------
document.addEventListener("click", (e) => {
  const nav = e.target?.closest(".nav__item[data-route]");
  if (!nav) return;
  setRoute(nav.dataset.route);
});
renderRoute(); // show current hash route
refreshAll();
