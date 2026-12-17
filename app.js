/* =========================================================
   CareFlow Lite - simple homecare visit manager
   Pure HTML + CSS + JavaScript. Data is kept in localStorage.
   All names, addresses and notes are invented (synthetic).
   ========================================================= */
"use strict";

/* ---------- 1. Small helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);

// Output escaping: stops user-typed text from running as HTML (XSS protection)
function esc(text) {
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(text ?? "").replace(/[&<>"']/g, c => map[c]);
}

function pad(n) { return String(n).padStart(2, "0"); }
function dateStr(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function today() { return dateStr(new Date()); }
function addDays(base, n) { const d = new Date(base); d.setDate(d.getDate() + n); return d; }
function prettyDate(s) {
  const d = new Date(s + "T00:00:00");
  return d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

// Password hashing (SHA-256). Real systems use bcrypt on the server; this is the browser demo version.
async function hash(text) {
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
  }
  let h = 5381; // fallback if crypto.subtle is unavailable
  for (const ch of text) h = ((h << 5) + h + ch.charCodeAt(0)) >>> 0;
  return "fb" + h.toString(16);
}

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove("show"), 3200);
}

/* ---------- 2. Data store (localStorage) ---------- */
const KEY = "careflow-lite-db";
let db;

async function seedData() {
  const d = n => dateStr(addDays(new Date(), n));
  const data = {
    users: [
      { id: "u1", name: "Coordinator Admin", role: "admin", username: "admin", pass: await hash("admin123") },
      { id: "u2", name: "Amina Wanjiru", role: "carer", username: "amina", pass: await hash("carer123"), carerId: "c1" },
      { id: "u3", name: "Brian Kato", role: "carer", username: "brian", pass: await hash("carer123"), carerId: "c2" },
      { id: "u4", name: "Grace Achieng", role: "carer", username: "grace", pass: await hash("carer123"), carerId: "c3" },
      { id: "u5", name: "Family of Margaret Holloway", role: "family", username: "family.margaret", pass: await hash("family123"), clientId: "k1" },
      { id: "u6", name: "Family of Samuel Odhiambo", role: "family", username: "family.samuel", pass: await hash("family123"), clientId: "k2" },
      { id: "u7", name: "Family of Edith Nakamura", role: "family", username: "family.edith", pass: await hash("family123"), clientId: "k3" }
    ],
    carers: [
      { id: "c1", name: "Amina Wanjiru", phone: "0700 111 001" },
      { id: "c2", name: "Brian Kato", phone: "0700 111 002" },
      { id: "c3", name: "Grace Achieng", phone: "0700 111 003" }
    ],
    clients: [
      { id: "k1", name: "Margaret Holloway", address: "12 Acacia Road", phone: "0711 222 001", notes: "Uses a walking frame. Likes tea at 10am." },
      { id: "k2", name: "Samuel Odhiambo", address: "4 Jacaranda Close", phone: "0711 222 002", notes: "Diabetic. Needs lunch prepared." },
      { id: "k3", name: "Edith Nakamura", address: "27 Baobab Lane", phone: "0711 222 003", notes: "Hard of hearing. Speak clearly." },
      { id: "k4", name: "Peter Lindqvist", address: "9 Mango Street", phone: "0711 222 004", notes: "Recovering from hip surgery." },
      { id: "k5", name: "Rose Mbeki", address: "31 Palm Avenue", phone: "0711 222 005", notes: "Enjoys a short walk when sunny." }
    ],
    visits: [
      { id: "v1", clientId: "k1", carerId: "c1", date: d(-3), start: "09:00", end: "09:45", task: "Morning wash and breakfast", status: "completed", notes: [{ text: "All went well. Ate a full breakfast.", at: d(-3) }] },
      { id: "v2", clientId: "k2", carerId: "c2", date: d(-2), start: "12:00", end: "12:45", task: "Lunch and medication reminder", status: "completed", notes: [{ text: "Blood sugar normal, lunch eaten.", at: d(-2) }] },
      { id: "v3", clientId: "k3", carerId: "c3", date: d(-1), start: "10:00", end: "10:30", task: "Companionship and tidy-up", status: "scheduled", notes: [] },
      { id: "v4", clientId: "k1", carerId: "c1", date: d(0), start: "00:30", end: "01:00", task: "Night check", status: "scheduled", notes: [] },
      { id: "v5", clientId: "k2", carerId: "c1", date: d(0), start: "09:00", end: "09:45", task: "Morning wash and breakfast", status: "scheduled", notes: [] },
      { id: "v6", clientId: "k4", carerId: "c2", date: d(0), start: "11:00", end: "11:45", task: "Exercises and shower", status: "scheduled", notes: [] },
      { id: "v7", clientId: "k5", carerId: "c3", date: d(0), start: "14:00", end: "14:45", task: "Short walk and shopping", status: "scheduled", notes: [] },
      { id: "v8", clientId: "k3", carerId: "c3", date: d(0), start: "18:00", end: "18:30", task: "Evening meal", status: "scheduled", notes: [] },
      { id: "v9", clientId: "k1", carerId: "c1", date: d(1), start: "09:00", end: "09:45", task: "Morning wash and breakfast", status: "scheduled", notes: [] },
      { id: "v10", clientId: "k4", carerId: "c2", date: d(2), start: "11:00", end: "11:45", task: "Exercises and shower", status: "scheduled", notes: [] }
    ]
  };
  return data;
}

function save() { localStorage.setItem(KEY, JSON.stringify(db)); }

async function loadData() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { db = JSON.parse(raw); return; }
  } catch (e) { /* fall through to seed */ }
  db = await seedData();
  save();
}

const byId = (list, id) => list.find(x => x.id === id);
const clientName = id => (byId(db.clients, id) || { name: "(deleted)" }).name;
const carerName = id => (byId(db.carers, id) || { name: "(deleted)" }).name;

/* ---------- 3. Visit logic ---------- */
function toMinutes(t) { const [h, m] = t.split(":").map(Number); return h * 60 + m; }

// completed / missed / scheduled - "missed" is worked out from the clock
function visitStatus(v) {
  if (v.status === "completed") return "completed";
  const endTime = new Date(v.date + "T" + v.end + ":00");
  return endTime < new Date() ? "missed" : "scheduled";
}

// Clash check: same date AND times overlap, for the same carer or the same client
function findClash(candidate, ignoreId) {
  return db.visits.find(v =>
    v.id !== ignoreId &&
    v.date === candidate.date &&
    (v.carerId === candidate.carerId || v.clientId === candidate.clientId) &&
    toMinutes(candidate.start) < toMinutes(v.end) &&
    toMinutes(candidate.end) > toMinutes(v.start)
  );
}

const sortVisits = list => [...list].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));

/* ---------- 4. Session / login ---------- */
let user = null;
let view = "";

function currentUser() {
  try { return db.users.find(u => u.id === sessionStorage.getItem("cf-user")) || null; }
  catch (e) { return null; }
}

$("#loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  const uName = $("#username").value.trim().toLowerCase();
  const pw = $("#password").value;
  const err = $("#loginError");
  if (!uName || !pw) { err.textContent = "Please enter your username and password."; return; }
  const found = db.users.find(u => u.username === uName);
  if (!found || found.pass !== await hash(pw)) { err.textContent = "Wrong username or password."; return; }
  err.textContent = "";
  sessionStorage.setItem("cf-user", found.id);
  $("#password").value = "";
  start();
});

document.querySelectorAll(".chip").forEach(btn =>
  btn.addEventListener("click", () => { $("#username").value = btn.dataset.u; $("#password").value = btn.dataset.p; })
);

$("#logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem("cf-user");
  user = null;
  $("#appScreen").hidden = true;
  $("#loginScreen").hidden = false;
});

/* ---------- 5. Navigation (role-based pages) ---------- */
const MENUS = {
  admin: [["dashboard", "Dashboard"], ["visits", "Visits"], ["clients", "Clients"], ["carers", "Carers"]],
  carer: [["myvisits", "My visits"]],
  family: [["family", "My relative's visits"]]
};

function start() {
  user = currentUser();
  if (!user) return;
  $("#loginScreen").hidden = true;
  $("#appScreen").hidden = false;
  $("#whoami").textContent = user.name + " (" + user.role + ")";
  view = MENUS[user.role][0][0];
  render();
}

function render() {
  // Access control: only show the pages this role is allowed to use
  const allowed = MENUS[user.role].map(m => m[0]);
  if (!allowed.includes(view)) view = allowed[0];

  $("#nav").innerHTML = MENUS[user.role]
    .map(([id, label]) => `<button data-view="${id}" class="${id === view ? "active" : ""}">${esc(label)}</button>`)
    .join("");

  const pages = { dashboard: pageDashboard, visits: pageVisits, clients: pageClients, carers: pageCarers, myvisits: pageMyVisits, family: pageFamily };
  $("#view").innerHTML = pages[view]();
}

$("#nav").addEventListener("click", e => {
  const b = e.target.closest("button[data-view]");
  if (b) { view = b.dataset.view; render(); }
});

/* ---------- 6. Pages ---------- */
function badge(v) { const s = visitStatus(v); return `<span class="badge ${s}">${s}</span>`; }

/* ----- Admin: dashboard ----- */
function pageDashboard() {
  const t = today();
  const todays = sortVisits(db.visits.filter(v => v.date === t));
  const missed = sortVisits(db.visits.filter(v => visitStatus(v) === "missed"));

  // Weekly summary: Monday to Sunday of the current week
  const now = new Date();
  const monday = addDays(now, -((now.getDay() + 6) % 7));
  const week = [...Array(7)].map((_, i) => dateStr(addDays(monday, i)));
  const weekVisits = db.visits.filter(v => week.includes(v.date));
  const done = weekVisits.filter(v => visitStatus(v) === "completed").length;
  const weekMissed = weekVisits.filter(v => visitStatus(v) === "missed").length;
  const perDay = week.map(d => db.visits.filter(v => v.date === d).length);
  const max = Math.max(1, ...perDay);

  const row = v => `<tr>
      <td data-label="Time">${esc(v.start)}-${esc(v.end)}</td>
      <td data-label="Client">${esc(clientName(v.clientId))}</td>
      <td data-label="Carer">${esc(carerName(v.carerId))}</td>
      <td data-label="Status">${badge(v)}</td></tr>`;
  const table = list => list.length
    ? `<table class="resp"><thead><tr><th>Time</th><th>Client</th><th>Carer</th><th>Status</th></tr></thead><tbody>${list.map(row).join("")}</tbody></table>`
    : `<p class="empty">Nothing to show.</p>`;
  const missedRows = missed.length
    ? `<table class="resp"><thead><tr><th>Date</th><th>Client</th><th>Carer</th><th>Time</th></tr></thead><tbody>${missed.map(v => `<tr>
        <td data-label="Date">${esc(prettyDate(v.date))}</td><td data-label="Client">${esc(clientName(v.clientId))}</td>
        <td data-label="Carer">${esc(carerName(v.carerId))}</td><td data-label="Time">${esc(v.start)}-${esc(v.end)}</td></tr>`).join("")}</tbody></table>`
    : `<p class="empty">No missed visits.</p>`;

  return `
    <div class="page-head"><h2>Dashboard</h2><span class="muted">${esc(prettyDate(t))}</span></div>
    <div class="stats">
      <div class="stat"><b>${todays.length}</b>Visits today</div>
      <div class="stat good"><b>${todays.filter(v => v.status === "completed").length}</b>Completed today</div>
      <div class="stat bad"><b>${missed.length}</b>Missed (all time)</div>
      <div class="stat"><b>${db.clients.length}</b>Clients</div>
    </div>
    <div class="card"><h3>Today's visits</h3>${table(todays)}</div>
    <div class="card"><h3>Missed visits</h3>${missedRows}</div>
    <div class="card"><h3>Weekly summary</h3>
      <p class="muted small">This week: ${weekVisits.length} visits, ${done} completed, ${weekMissed} missed.</p>
      <div class="bars">${week.map((d, i) => `<div class="bar ${d === t ? "today" : ""}"><b>${perDay[i]}</b><i style="height:${(perDay[i] / max) * 80}px"></i>${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}</div>`).join("")}</div>
    </div>`;
}

/* ----- Admin: visits ----- */
function pageVisits() {
  const rows = sortVisits(db.visits).map(v => `<tr>
      <td data-label="Date">${esc(prettyDate(v.date))}</td>
      <td data-label="Time">${esc(v.start)}-${esc(v.end)}</td>
      <td data-label="Client">${esc(clientName(v.clientId))}</td>
      <td data-label="Carer">${esc(carerName(v.carerId))}</td>
      <td data-label="Task">${esc(v.task)}</td>
      <td data-label="Status">${badge(v)}</td>
      <td class="actions">
        <button class="btn small" data-act="edit-visit" data-id="${v.id}">Edit</button>
        <button class="btn small danger" data-act="del-visit" data-id="${v.id}">Delete</button>
      </td></tr>`).join("");
  return `
    <div class="page-head"><h2>Visits</h2><button class="btn primary" data-act="add-visit">+ Schedule visit</button></div>
    <div class="card">${rows
      ? `<table class="resp"><thead><tr><th>Date</th><th>Time</th><th>Client</th><th>Carer</th><th>Task</th><th>Status</th><th></th></tr></thead><tbody>${rows}</tbody></table>`
      : `<p class="empty">No visits yet.</p>`}</div>`;
}

/* ----- Admin: clients ----- */
function pageClients() {
  const rows = db.clients.map(c => `<tr>
      <td data-label="Name">${esc(c.name)}</td>
      <td data-label="Address">${esc(c.address)}</td>
      <td data-label="Phone">${esc(c.phone)}</td>
      <td data-label="Notes">${esc(c.notes)}</td>
      <td class="actions">
        <button class="btn small" data-act="edit-client" data-id="${c.id}">Edit</button>
        <button class="btn small danger" data-act="del-client" data-id="${c.id}">Delete</button>
      </td></tr>`).join("");
  return `
    <div class="page-head"><h2>Clients</h2><button class="btn primary" data-act="add-client">+ Add client</button></div>
    <div class="card">${rows
      ? `<table class="resp"><thead><tr><th>Name</th><th>Address</th><th>Phone</th><th>Care notes</th><th></th></tr></thead><tbody>${rows}</tbody></table>`
      : `<p class="empty">No clients yet.</p>`}</div>`;
}

/* ----- Admin: carers ----- */
function pageCarers() {
  const rows = db.carers.map(c => `<tr>
      <td data-label="Name">${esc(c.name)}</td>
      <td data-label="Phone">${esc(c.phone)}</td>
      <td data-label="Visits">${db.visits.filter(v => v.carerId === c.id).length}</td>
      <td class="actions">
        <button class="btn small" data-act="edit-carer" data-id="${c.id}">Edit</button>
        <button class="btn small danger" data-act="del-carer" data-id="${c.id}">Delete</button>
      </td></tr>`).join("");
  return `
    <div class="page-head"><h2>Carers</h2><button class="btn primary" data-act="add-carer">+ Add carer</button></div>
    <div class="card">${rows
      ? `<table class="resp"><thead><tr><th>Name</th><th>Phone</th><th>Visits</th><th></th></tr></thead><tbody>${rows}</tbody></table>`
      : `<p class="empty">No carers yet.</p>`}</div>`;
}

/* ----- Carer: own visits ----- */
function visitCard(v, canEdit) {
  const s = visitStatus(v);
  const notes = v.notes.length
    ? `<div class="notes">${v.notes.map(n => `<p>&#128221; ${esc(n.text)} <span class="muted small">(${esc(n.at)})</span></p>`).join("")}</div>` : "";
  const client = byId(db.clients, v.clientId);
  const tools = canEdit ? `
      <form data-act="add-note" data-id="${v.id}">
        <input name="note" placeholder="Write a visit note..." maxlength="300" aria-label="Visit note">
        <button class="btn small" type="submit">Add note</button>
        ${v.status !== "completed" ? `<button class="btn small primary" type="button" data-act="complete" data-id="${v.id}">Mark complete</button>` : ""}
      </form>` : "";
  return `<div class="visit ${s}">
      <div class="visit-top"><strong>${esc(v.start)}-${esc(v.end)} &middot; ${esc(clientName(v.clientId))}</strong>${badge(v)}</div>
      <div>${esc(v.task)}</div>
      ${canEdit && client ? `<div class="muted small">${esc(client.address)} &middot; ${esc(client.phone)}<br>Care notes: ${esc(client.notes)}</div>` : ""}
      ${!canEdit ? `<div class="muted small">Carer: ${esc(carerName(v.carerId))}</div>` : ""}
      ${notes}${tools}
    </div>`;
}

function groupedVisits(list, canEdit) {
  if (!list.length) return `<div class="card empty">No visits to show.</div>`;
  let html = "", last = "";
  for (const v of sortVisits(list)) {
    if (v.date !== last) {
      last = v.date;
      html += `<div class="day-label">${v.date === today() ? "Today - " : ""}${esc(prettyDate(v.date))}</div>`;
    }
    html += visitCard(v, canEdit);
  }
  return html;
}

function pageMyVisits() {
  const mine = db.visits.filter(v => v.carerId === user.carerId);
  return `<div class="page-head"><h2>My visits</h2></div>${groupedVisits(mine, true)}`;
}

/* ----- Family: read-only ----- */
function pageFamily() {
  const c = byId(db.clients, user.clientId);
  // Family only ever sees visits for their own relative
  const list = db.visits.filter(v => v.clientId === user.clientId);
  return `<div class="page-head"><h2>Visits for ${esc(c ? c.name : "your relative")}</h2></div>
    <p class="muted">Read-only view.</p>${groupedVisits(list, false)}`;
}

/* ---------- 7. Forms (dialog) ---------- */
const dialog = $("#dialog");

function openDialog(title, fieldsHtml, onSubmit) {
  $("#dialogBody").innerHTML = `
    <h3>${esc(title)}</h3>
    <form id="dlgForm" novalidate>
      ${fieldsHtml}
      <p class="error" id="dlgError" role="alert"></p>
      <div class="dialog-actions">
        <button type="button" class="btn" id="dlgCancel">Cancel</button>
        <button type="submit" class="btn primary">Save</button>
      </div>
    </form>`;
  $("#dlgCancel").onclick = () => dialog.close();
  $("#dlgForm").onsubmit = async e => {
    e.preventDefault();
    const form = e.target;
    form.querySelectorAll(".invalid").forEach(el => el.classList.remove("invalid"));
    const err = await onSubmit(form);   // returns an error message, or nothing when OK
    if (err) { $("#dlgError").textContent = err; return; }
    save(); dialog.close(); render();
  };
  dialog.showModal();
}

// Validation helper: marks empty required fields
function requireFields(form, names) {
  let bad = null;
  for (const n of names) {
    const el = form.elements[n];
    if (!el.value.trim()) { el.classList.add("invalid"); bad = bad || el; }
  }
  if (bad) { bad.focus(); return "Please fill in the highlighted fields."; }
}

const phoneOk = p => /^[0-9 +()-]{7,20}$/.test(p);
const field = (id, label, value = "", type = "text") =>
  `<label for="${id}">${label}</label><input id="${id}" name="${id}" type="${type}" value="${esc(value)}">`;

/* ----- Client form ----- */
function clientForm(id) {
  const c = id ? byId(db.clients, id) : { name: "", address: "", phone: "", notes: "" };
  openDialog(id ? "Edit client" : "Add client",
    field("name", "Full name", c.name) + field("address", "Address", c.address) +
    field("phone", "Phone", c.phone) +
    `<label for="notes">Care notes</label><textarea id="notes" name="notes" rows="3">${esc(c.notes)}</textarea>`,
    form => {
      const e = requireFields(form, ["name", "address", "phone"]);
      if (e) return e;
      if (!phoneOk(form.phone.value.trim())) { form.phone.classList.add("invalid"); return "Enter a valid phone number."; }
      const data = { name: form.name.value.trim(), address: form.address.value.trim(), phone: form.phone.value.trim(), notes: form.notes.value.trim() };
      if (id) Object.assign(c, data);
      else db.clients.push({ id: "k" + uid(), ...data });
      toast(id ? "Client updated." : "Client added.");
    });
}

/* ----- Carer form (also creates a login for new carers) ----- */
function carerForm(id) {
  const c = id ? byId(db.carers, id) : { name: "", phone: "" };
  const extra = id ? "" : field("username", "Login username", "") + field("password", "Login password (min 6 characters)", "", "password");
  openDialog(id ? "Edit carer" : "Add carer",
    field("name", "Full name", c.name) + field("phone", "Phone", c.phone) + extra,
    async form => {
      const e = requireFields(form, id ? ["name", "phone"] : ["name", "phone", "username", "password"]);
      if (e) return e;
      if (!phoneOk(form.phone.value.trim())) { form.phone.classList.add("invalid"); return "Enter a valid phone number."; }
      if (id) {
        c.name = form.name.value.trim(); c.phone = form.phone.value.trim();
        const u = db.users.find(x => x.carerId === id); if (u) u.name = c.name;
      } else {
        const uName = form.username.value.trim().toLowerCase();
        if (form.password.value.length < 6) { form.password.classList.add("invalid"); return "Password must be at least 6 characters."; }
        if (db.users.some(x => x.username === uName)) { form.username.classList.add("invalid"); return "That username is already taken."; }
        const newId = "c" + uid();
        db.carers.push({ id: newId, name: form.name.value.trim(), phone: form.phone.value.trim() });
        db.users.push({ id: "u" + uid(), name: form.name.value.trim(), role: "carer", username: uName, pass: await hash(form.password.value), carerId: newId });
      }
      toast(id ? "Carer updated." : "Carer added.");
    });
}

/* ----- Visit form with clash check ----- */
function visitForm(id) {
  if (!db.clients.length || !db.carers.length) { toast("Add at least one client and one carer first."); return; }
  const v = id ? byId(db.visits, id) : { clientId: db.clients[0].id, carerId: db.carers[0].id, date: today(), start: "09:00", end: "09:45", task: "" };
  const opts = (list, sel) => list.map(x => `<option value="${esc(x.id)}" ${x.id === sel ? "selected" : ""}>${esc(x.name)}</option>`).join("");
  openDialog(id ? "Edit visit" : "Schedule visit",
    `<label for="clientId">Client</label><select id="clientId" name="clientId">${opts(db.clients, v.clientId)}</select>
     <label for="carerId">Carer</label><select id="carerId" name="carerId">${opts(db.carers, v.carerId)}</select>` +
    field("date", "Date", v.date, "date") + field("start", "Start time", v.start, "time") +
    field("end", "End time", v.end, "time") + field("task", "Task / purpose", v.task),
    form => {
      const e = requireFields(form, ["date", "start", "end", "task"]);
      if (e) return e;
      if (toMinutes(form.end.value) <= toMinutes(form.start.value)) { form.end.classList.add("invalid"); return "End time must be after the start time."; }
      const cand = { date: form.date.value, start: form.start.value, end: form.end.value, clientId: form.clientId.value, carerId: form.carerId.value };
      const clash = findClash(cand, id);
      if (clash) {
        const who = clash.carerId === cand.carerId ? carerName(clash.carerId) + " is" : clientName(clash.clientId) + " is";
        return `Clash: ${who} already booked ${clash.start}-${clash.end} on that day.`;
      }
      const data = { ...cand, task: form.task.value.trim() };
      if (id) Object.assign(v, data);
      else db.visits.push({ id: "v" + uid(), ...data, status: "scheduled", notes: [] });
      toast(id ? "Visit updated." : "Visit scheduled.");
    });
}

/* ---------- 8. Click / submit handling (event delegation) ---------- */
$("#view").addEventListener("click", e => {
  const b = e.target.closest("[data-act]");
  if (!b || b.tagName === "FORM") return;
  const { act, id } = b.dataset;

  if (act === "add-client") clientForm();
  else if (act === "edit-client") clientForm(id);
  else if (act === "add-carer") carerForm();
  else if (act === "edit-carer") carerForm(id);
  else if (act === "add-visit") visitForm();
  else if (act === "edit-visit") visitForm(id);

  else if (act === "del-visit") {
    if (confirm("Delete this visit?")) { db.visits = db.visits.filter(v => v.id !== id); save(); render(); toast("Visit deleted."); }
  } else if (act === "del-client") {
    if (confirm("Delete this client and all of their visits?")) {
      db.clients = db.clients.filter(c => c.id !== id);
      db.visits = db.visits.filter(v => v.clientId !== id);
      db.users = db.users.filter(u => u.clientId !== id);
      save(); render(); toast("Client deleted.");
    }
  } else if (act === "del-carer") {
    if (confirm("Delete this carer, their login and all of their visits?")) {
      db.carers = db.carers.filter(c => c.id !== id);
      db.visits = db.visits.filter(v => v.carerId !== id);
      db.users = db.users.filter(u => u.carerId !== id);
      save(); render(); toast("Carer deleted.");
    }
  } else if (act === "complete") {
    const v = byId(db.visits, id);
    if (v && v.carerId === user.carerId) { v.status = "completed"; save(); render(); toast("Visit marked complete."); }
  }
});

$("#view").addEventListener("submit", e => {
  const f = e.target.closest("form[data-act='add-note']");
  if (!f) return;
  e.preventDefault();
  const v = byId(db.visits, f.dataset.id);
  const text = f.elements.note.value.trim();
  if (!text) { f.elements.note.classList.add("invalid"); return; }
  if (v && v.carerId === user.carerId) {
    v.notes.push({ text, at: today() });
    save(); render(); toast("Note saved.");
  }
});

/* ---------- 9. Start the app ---------- */
(async function init() {
  await loadData();
  if (currentUser()) start();
})();
