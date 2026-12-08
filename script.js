(() => {
  "use strict";
  const STORAGE_ITEMS = "findit_items_v1";
  const STORAGE_USER = "findit_user_v1";
  const TRACK_STATUSES = {
    open: { label: "Open", className: "open" },
    in_contact: { label: "In contact", className: "in-contact" },
    recovered: { label: "Recovered", className: "recovered" },
    closed: { label: "Closed", className: "closed" }
  };
  const $ = (id) => document.getElementById(id);
  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[ch]));
  const today = new Date().toISOString().slice(0,10);
  let items = loadItems();
  let currentUser = loadUser();
  let selectedImage = "";
  let toastTimer;

  function loadItems() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_ITEMS));
      if (Array.isArray(saved)) return saved.map(normalizeItem);
    } catch (e) { console.warn("Could not read saved reports", e); }
    const demo = [
      makeDemoItem({type:"lost",category:"Electronics",name:"Samsung smartphone",description:"Black Samsung phone with a blue protective cover. A small sticker is on the back.",location:"College library",reporter:"Aarav",phone:"+91 98765 43210",createdAt:Date.now()-1000*60*35}),
      makeDemoItem({type:"found",category:"Bags",name:"Black backpack",description:"Black backpack containing a few notebooks. Found near the seating area.",location:"Main auditorium",reporter:"Maya",phone:"+91 98765 43211",createdAt:Date.now()-1000*60*60*4,status:"in_contact"}),
      makeDemoItem({type:"lost",category:"Accessories",name:"Silver wrist watch",description:"Silver watch with a black strap. The back has a small engraving.",location:"College canteen",reporter:"Rohan",phone:"+91 98765 43212",createdAt:Date.now()-1000*60*60*24})
    ];
    localStorage.setItem(STORAGE_ITEMS, JSON.stringify(demo));
    return demo;
  }
  function loadUser() {
    try { return JSON.parse(localStorage.getItem(STORAGE_USER)) || null; }
    catch { return null; }
  }
  function makeId() { return "item_" + Date.now().toString(36) + Math.random().toString(36).slice(2,8); }
  function makeDemoItem({ type, category, name, description, location, reporter, phone, createdAt, status = "open" }) {
    const item = {
      id: makeId(), type, category, name, description, location, date: today,
      reporter, phone, email: "", image: "", createdAt, ownerEmail: "", status,
      statusHistory: [{ status, at: createdAt, by: reporter }]
    };
    item.recovered = status === "recovered";
    return item;
  }
  function normalizeItem(item) {
    const createdAt = item.createdAt || Date.now();
    const status = item.status || (item.recovered ? "recovered" : "open");
    item.status = TRACK_STATUSES[status] ? status : "open";
    item.recovered = item.status === "recovered";
    if (!Array.isArray(item.statusHistory) || !item.statusHistory.length) {
      item.statusHistory = [{ status: item.status, at: createdAt, by: item.reporter || "Reporter" }];
    }
    return item;
  }
  function trackStatusOf(item) { return TRACK_STATUSES[item.status]?.label || "Open"; }
  function trackStatusClass(item) { return TRACK_STATUSES[item.status]?.className || "open"; }
  function matchesStatusFilter(item, filter) {
    if (filter === "all") return true;
    if (filter === "lost") return item.type === "lost" && !["recovered", "closed"].includes(item.status);
    if (filter === "found") return item.type === "found" && !["recovered", "closed"].includes(item.status);
    return item.status === filter;
  }
  function statusOptionsMarkup(selected) {
    return Object.entries(TRACK_STATUSES).map(([value, meta]) =>
      `<option value="${value}" ${value === selected ? "selected" : ""}>${meta.label}</option>`
    ).join("");
  }
  function formatStatusTime(at) {
    const d = new Date(at);
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  }
  function setItemStatus(item, nextStatus, actor) {
    if (!TRACK_STATUSES[nextStatus] || item.status === nextStatus) return false;
    item.status = nextStatus;
    item.recovered = nextStatus === "recovered";
    item.statusHistory.push({ status: nextStatus, at: Date.now(), by: actor || "Owner" });
    return true;
  }
  function saveItems() {
    try { localStorage.setItem(STORAGE_ITEMS, JSON.stringify(items)); return true; }
    catch (err) {
      showToast("Storage is full. Try using a smaller image.");
      return false;
    }
  }
  function showToast(message) {
    const el = $("toast"); el.textContent = message; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
  }
  function prettyDate(value) {
    if (!value) return "Date not provided";
    const d = new Date(value + "T00:00:00");
    return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"});
  }
  function updateStats() {
    $("totalCount").textContent = items.length;
    $("lostCount").textContent = items.filter(i => i.type === "lost" && !["recovered", "closed"].includes(i.status)).length;
    $("foundCount").textContent = items.filter(i => i.type === "found" && !["recovered", "closed"].includes(i.status)).length;
  }
  function renderItems() {
    const query = $("searchInput").value.trim().toLowerCase();
    const status = $("statusFilter").value;
    const category = $("categoryFilter").value;
    const sort = $("sortFilter").value;
    let filtered = items.filter(item => {
      const haystack = [item.name,item.description,item.location,item.category].join(" ").toLowerCase();
      const matchesQuery = !query || haystack.includes(query);
      const matchesStatus = matchesStatusFilter(item, status);
      const matchesCategory = category === "all" || item.category === category;
      return matchesQuery && matchesStatus && matchesCategory;
    });
    filtered.sort((a,b) => sort === "newest" ? b.createdAt-a.createdAt : a.createdAt-b.createdAt);
    $("resultsCount").textContent = `${filtered.length} ${filtered.length === 1 ? "item" : "items"}`;
    $("emptyState").classList.toggle("hidden", filtered.length !== 0);
    $("itemsGrid").innerHTML = filtered.map(item => {
      const trackClass = trackStatusClass(item);
      const trackLabel = trackStatusOf(item);
      const photo = item.image
        ? `<img src="${item.image}" alt="${escapeHTML(item.name)}">`
        : `<span aria-hidden="true">${categoryEmoji(item.category)}</span>`;
      const ownerStatus = isOwner(item) ? `<label class="card-status-label">Status<select class="card-status-select" data-action="set-status" data-id="${item.id}" aria-label="Change report status">${statusOptionsMarkup(item.status)}</select></label>` : "";
      return `<article class="item-card">
        <div class="item-photo">${photo}</div>
        <div class="item-body">
          <div class="item-top"><div class="item-badges"><span class="type ${item.type}">${item.type.toUpperCase()}</span><span class="status ${trackClass}">${trackLabel.toUpperCase()}</span></div><span class="category">${escapeHTML(item.category)}</span></div>
          <h3>${escapeHTML(item.name)}</h3>
          <p class="item-description">${escapeHTML(item.description)}</p>
          <div class="item-meta"><span>📍 ${escapeHTML(item.location)}</span><span>📅 ${escapeHTML(prettyDate(item.date))}</span></div>
          ${ownerStatus}
          <div class="card-actions"><button class="button button-primary" data-action="details" data-id="${item.id}">View details</button>
          ${isOwner(item) ? `<button class="button button-outline button-danger" type="button" data-action="delete" data-id="${item.id}">Delete</button>` : ""}</div>
        </div></article>`;
    }).join("");
    updateStats();
  }
  function categoryEmoji(category) {
    return ({Electronics:"📱",Bags:"🎒",Documents:"📄",Accessories:"⌚",Keys:"🔑",Clothing:"🧥",Other:"📦"})[category] || "📦";
  }
  function isOwner(item) {
    if (!currentUser) return false;
    const ownerEmail = String(item.ownerEmail || "").trim().toLowerCase();
    if (ownerEmail && ownerEmail === currentUser.email) return true;
    return String(item.reporter || "").trim().toLowerCase() === String(currentUser.name || "").trim().toLowerCase();
  }
  function deleteItem(id) {
    const item = items.find(i => i.id === id);
    if (!item) return;
    if (!isOwner(item)) return showToast("Sign in as the report owner to delete this item.");
    if (!confirm(`Delete "${item.name}" permanently? This cannot be undone.`)) return;
    items = items.filter(i => i.id !== id);
    if (editingId === id) {
      editingId = null;
      $("reportForm").reset();
      $("itemDate").value = today;
      selectedImage = "";
      $("imagePreview").classList.add("hidden");
      $("reportForm").querySelector("button[type=submit]").textContent = "Publish report";
      $("formMessage").textContent = "";
    }
    saveItems();
    closeModal("details");
    renderItems();
    showToast("Report deleted.");
  }
  function showDetails(id) {
    const item = items.find(i => i.id === id); if (!item) return;
    const trackClass = trackStatusClass(item);
    const trackLabel = trackStatusOf(item);
    const image = item.image ? `<img class="detail-image" src="${item.image}" alt="${escapeHTML(item.name)}">` : `<div class="detail-placeholder">${categoryEmoji(item.category)}</div>`;
    const phoneHref = String(item.phone || "").replace(/[^\d+]/g,"");
    const history = [...item.statusHistory].reverse().map(entry => {
      const meta = TRACK_STATUSES[entry.status] || TRACK_STATUSES.open;
      return `<li><span class="status ${meta.className}">${meta.label.toUpperCase()}</span><span>${escapeHTML(formatStatusTime(entry.at))} · ${escapeHTML(entry.by || "Owner")}</span></li>`;
    }).join("");
    const ownerTracker = isOwner(item) ? `<div class="status-tracker">
      <div class="status-tracker-head"><h3>Status tracker</h3><p class="muted">Assign or update the report status as the case moves forward.</p></div>
      <label>Current status<select id="detailStatusSelect" data-id="${item.id}">${statusOptionsMarkup(item.status)}</select></label>
      <button class="button button-primary" type="button" data-action="update-status" data-id="${item.id}">Save status</button>
      <ol class="status-history">${history}</ol>
    </div>` : `<div class="status-tracker readonly"><h3>Status history</h3><ol class="status-history">${history}</ol></div>`;
    const ownerControls = isOwner(item) ? `<button class="button button-outline" type="button" data-action="edit" data-id="${item.id}">Edit report</button><button class="button button-outline button-danger" type="button" data-action="delete" data-id="${item.id}">Delete report</button>` : "";
    $("detailsContent").innerHTML = `${image}
      <div class="detail-badges"><span class="type ${item.type}">${item.type.toUpperCase()}</span><span class="status ${trackClass}">${trackLabel.toUpperCase()}</span></div>
      <h2 class="detail-title" id="detailsTitle">${escapeHTML(item.name)}</h2>
      <p class="detail-description">${escapeHTML(item.description)}</p>
      <div class="detail-list"><span>📂 Category: ${escapeHTML(item.category)}</span><span>📍 Location: ${escapeHTML(item.location)}</span><span>📅 Date: ${escapeHTML(prettyDate(item.date))}</span><span>👤 Reported by: ${escapeHTML(item.reporter)}</span></div>
      ${ownerTracker}
      <div class="detail-actions"><a class="button button-primary" href="tel:${escapeHTML(phoneHref)}">Call reporter</a>
      ${item.email ? `<a class="button button-light" href="mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent("Regarding: "+item.name)}">Email reporter</a>` : ""}
      ${ownerControls}</div>`;
    $("detailsModal").classList.remove("hidden");
  }
  function closeModal(which) { $(which === "details" ? "detailsModal" : "authModal").classList.add("hidden"); }
  function openAuth() {
    $("authTitle").textContent = currentUser ? "Your account" : "Sign in";
    $("authName").value = currentUser?.name || "";
    $("authEmail").value = currentUser?.email || "";
    $("authName").disabled = !!currentUser;
    $("authEmail").disabled = !!currentUser;
    $("authForm").classList.toggle("hidden", !!currentUser);
    $("logoutButton").classList.toggle("hidden", !currentUser);
    $("authMessage").textContent = currentUser ? `Signed in as ${currentUser.email}` : "";
    $("authModal").classList.remove("hidden");
  }
  function setUser(user) {
    currentUser = user;
    if (user) localStorage.setItem(STORAGE_USER, JSON.stringify(user));
    else localStorage.removeItem(STORAGE_USER);
    updateHeader();
    renderItems();
  }
  function updateHeader() {
    $("userGreeting").textContent = currentUser ? `Hi, ${currentUser.name}` : "";
    $("authButton").textContent = currentUser ? "My account" : "Login / Register";
  }
  function handleAction(action,id) {
    const item = items.find(i => i.id === id); if (!item) return;
    if (action === "details") showDetails(id);
    if (action === "update-status") {
      if (!isOwner(item)) return showToast("Sign in with the report owner's profile to update this report.");
      const select = $("detailStatusSelect");
      const next = select?.value;
      if (!setItemStatus(item, next, currentUser?.name)) return showToast("Choose a different status to update this report.");
      if (!saveItems()) return;
      showDetails(id);
      renderItems();
      showToast(`Status updated to ${trackStatusOf(item)}.`);
    }
    if (action === "delete") deleteItem(id);
    if (action === "edit") {
      if (!isOwner(item)) return;
      $("reportType").value = item.type; $("itemCategory").value = item.category;
      $("itemName").value = item.name; $("itemDescription").value = item.description;
      $("itemLocation").value = item.location; $("itemDate").value = item.date;
      $("reporterName").value = item.reporter; $("reporterPhone").value = item.phone;
      $("reporterEmail").value = item.email || ""; selectedImage = item.image || "";
      editingId = item.id; $("reportForm").querySelector("button[type=submit]").textContent = "Save changes";
      closeModal("details"); location.hash = "report"; showToast("Edit the details and save your changes.");
    }
  }
  let editingId = null;

  $("reportForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const fields = ["reportType","itemCategory","itemName","itemDescription","itemLocation","itemDate","reporterName","reporterPhone","reporterEmail"];
    const values = Object.fromEntries(fields.map(id => [id,$(id).value.trim()]));
    if (!values.reportType || !values.itemCategory || !values.itemName || !values.itemDescription || !values.itemLocation || !values.itemDate || !values.reporterName || !values.reporterPhone) {
      $("formMessage").textContent = "Please complete all required fields."; return;
    }
    if (!/^[+()\d\s-]{7,20}$/.test(values.reporterPhone)) {
      $("formMessage").textContent = "Enter a valid contact number."; return;
    }
    const existing = editingId ? items.find(i => i.id === editingId) : null;
    const record = {
      id: editingId || makeId(), type:values.reportType, category:values.itemCategory,
      name:values.itemName, description:values.itemDescription, location:values.itemLocation,
      date:values.itemDate, reporter:values.reporterName, phone:values.reporterPhone,
      email:values.reporterEmail, image:selectedImage,
      status:existing?.status || "open",
      statusHistory:existing?.statusHistory || [{ status:"open", at:Date.now(), by:values.reporterName }],
      recovered:(existing?.status || "open") === "recovered",
      createdAt:existing?.createdAt || Date.now(), ownerEmail:currentUser?.email || existing?.ownerEmail || ""
    };
    if (existing) items = items.map(i => i.id === editingId ? record : i);
    else {
      record.statusHistory = [{ status: "open", at: record.createdAt, by: values.reporterName }];
      items.unshift(record);
    }
    if (!saveItems()) return;
    renderItems(); $("reportForm").reset(); $("itemDate").value = today;
    selectedImage = ""; editingId = null; $("imagePreview").classList.add("hidden");
    $("reportForm").querySelector("button[type=submit]").textContent = "Publish report";
    $("formMessage").textContent = "Your report has been saved in this browser.";
    showToast(existing ? "Report updated successfully." : "Your report has been published.");
    $("browse").scrollIntoView({behavior:"smooth"});
  });

  $("itemImage").addEventListener("change", (event) => {
    const file = event.target.files?.[0]; if (!file) return;
    if (!file.type.startsWith("image/")) { showToast("Please choose an image file."); event.target.value=""; return; }
    if (file.size > 2*1024*1024) { showToast("Image must be smaller than 2 MB."); event.target.value=""; return; }
    const reader = new FileReader();
    reader.onload = () => {
      selectedImage = reader.result;
      $("imagePreview").innerHTML = `<img src="${selectedImage}" alt="Selected item preview">`;
      $("imagePreview").classList.remove("hidden");
    };
    reader.readAsDataURL(file);
  });

  ["searchInput","statusFilter","categoryFilter","sortFilter"].forEach(id => $(id).addEventListener(id==="searchInput" ? "input" : "change", renderItems));
  $("clearFilters").addEventListener("click", () => {
    $("searchInput").value=""; $("statusFilter").value="all"; $("categoryFilter").value="all"; $("sortFilter").value="newest"; renderItems();
  });
  $("itemsGrid").addEventListener("click", event => {
    const button = event.target.closest("button[data-action]"); if (button) handleAction(button.dataset.action,button.dataset.id);
  });
  $("itemsGrid").addEventListener("change", event => {
    const select = event.target.closest("select[data-action='set-status']");
    if (!select) return;
    const item = items.find(i => i.id === select.dataset.id);
    if (!item) return;
    if (!isOwner(item)) {
      select.value = item.status;
      return showToast("Sign in with the report owner's profile to update this report.");
    }
    if (!setItemStatus(item, select.value, currentUser?.name)) return;
    if (!saveItems()) { select.value = item.status; return; }
    renderItems();
    showToast(`Status updated to ${trackStatusOf(item)}.`);
  });
  $("detailsContent").addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (button) handleAction(button.dataset.action, button.dataset.id);
  });
  document.addEventListener("click", event => {
    const close = event.target.closest("[data-close]"); if (close) closeModal(close.dataset.close);
    const prefill = event.target.closest("[data-prefill]");
    if (prefill) $("reportType").value = prefill.dataset.prefill;
  });
  document.addEventListener("keydown", event => { if (event.key==="Escape") { closeModal("details"); closeModal("auth"); } });
  $("authButton").addEventListener("click", openAuth);
  $("authForm").addEventListener("submit", event => {
    event.preventDefault();
    const name=$("authName").value.trim(), email=$("authEmail").value.trim().toLowerCase();
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { $("authMessage").textContent="Enter a valid name and email."; return; }
    setUser({name,email}); closeModal("auth"); showToast(`Welcome, ${name}!`);
  });
  $("logoutButton").addEventListener("click", () => { setUser(null); closeModal("auth"); showToast("You have signed out."); });
  $("year").textContent = new Date().getFullYear();
  $("itemDate").value = today;
  updateHeader(); renderItems();
})();