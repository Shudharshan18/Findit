(() => {
  "use strict";
  const STORAGE_ITEMS = "findit_items_v1";
  const STORAGE_USER = "findit_user_v1";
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
      if (Array.isArray(saved)) return saved;
    } catch (e) { console.warn("Could not read saved reports", e); }
    const demo = [
      {id:makeId(),type:"lost",category:"Electronics",name:"Samsung smartphone",description:"Black Samsung phone with a blue protective cover. A small sticker is on the back.",location:"College library",date:today,reporter:"Aarav",phone:"+91 98765 43210",email:"",image:"",createdAt:Date.now()-1000*60*35,recovered:false},
      {id:makeId(),type:"found",category:"Bags",name:"Black backpack",description:"Black backpack containing a few notebooks. Found near the seating area.",location:"Main auditorium",date:today,reporter:"Maya",phone:"+91 98765 43211",email:"",image:"",createdAt:Date.now()-1000*60*60*4,recovered:false},
      {id:makeId(),type:"lost",category:"Accessories",name:"Silver wrist watch",description:"Silver watch with a black strap. The back has a small engraving.",location:"College canteen",date:today,reporter:"Rohan",phone:"+91 98765 43212",email:"",image:"",createdAt:Date.now()-1000*60*60*24,recovered:false}
    ];
    localStorage.setItem(STORAGE_ITEMS, JSON.stringify(demo));
    return demo;
  }
  function loadUser() {
    try { return JSON.parse(localStorage.getItem(STORAGE_USER)) || null; }
    catch { return null; }
  }
  function makeId() { return "item_" + Date.now().toString(36) + Math.random().toString(36).slice(2,8); }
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
  function statusOf(item) { return item.recovered ? "recovered" : item.type; }
  function updateStats() {
    $("totalCount").textContent = items.length;
    $("lostCount").textContent = items.filter(i => i.type === "lost" && !i.recovered).length;
    $("foundCount").textContent = items.filter(i => i.type === "found" && !i.recovered).length;
  }
  function renderItems() {
    const query = $("searchInput").value.trim().toLowerCase();
    const status = $("statusFilter").value;
    const category = $("categoryFilter").value;
    const sort = $("sortFilter").value;
    let filtered = items.filter(item => {
      const haystack = [item.name,item.description,item.location,item.category].join(" ").toLowerCase();
      const matchesQuery = !query || haystack.includes(query);
      const matchesStatus = status === "all" || statusOf(item) === status;
      const matchesCategory = category === "all" || item.category === category;
      return matchesQuery && matchesStatus && matchesCategory;
    });
    filtered.sort((a,b) => sort === "newest" ? b.createdAt-a.createdAt : a.createdAt-b.createdAt);
    $("resultsCount").textContent = `${filtered.length} ${filtered.length === 1 ? "item" : "items"}`;
    $("emptyState").classList.toggle("hidden", filtered.length !== 0);
    $("itemsGrid").innerHTML = filtered.map(item => {
      const statusText = statusOf(item);
      const photo = item.image
        ? `<img src="${item.image}" alt="${escapeHTML(item.name)}">`
        : `<span aria-hidden="true">${categoryEmoji(item.category)}</span>`;
      return `<article class="item-card">
        <div class="item-photo">${photo}</div>
        <div class="item-body">
          <div class="item-top"><span class="status ${statusText}">${statusText.toUpperCase()}</span><span class="category">${escapeHTML(item.category)}</span></div>
          <h3>${escapeHTML(item.name)}</h3>
          <p class="item-description">${escapeHTML(item.description)}</p>
          <div class="item-meta"><span>📍 ${escapeHTML(item.location)}</span><span>📅 ${escapeHTML(prettyDate(item.date))}</span></div>
          <div class="card-actions"><button class="button button-primary" data-action="details" data-id="${item.id}">View details</button>
          ${isOwner(item) && !item.recovered ? `<button class="button button-outline" data-action="recover" data-id="${item.id}">Mark recovered</button>` : ""}</div>
        </div></article>`;
    }).join("");
    updateStats();
  }
  function categoryEmoji(category) {
    return ({Electronics:"📱",Bags:"🎒",Documents:"📄",Accessories:"⌚",Keys:"🔑",Clothing:"🧥",Other:"📦"})[category] || "📦";
  }
  function isOwner(item) {
    return currentUser && (item.ownerEmail === currentUser.email || item.reporter === currentUser.name);
  }
  function showDetails(id) {
    const item = items.find(i => i.id === id); if (!item) return;
    const statusText = statusOf(item);
    const image = item.image ? `<img class="detail-image" src="${item.image}" alt="${escapeHTML(item.name)}">` : `<div class="detail-placeholder">${categoryEmoji(item.category)}</div>`;
    const phoneHref = String(item.phone || "").replace(/[^\d+]/g,"");
    const ownerControls = isOwner(item) ? `<button class="button button-outline" data-action="edit" data-id="${item.id}">Edit report</button><button class="button button-outline" data-action="delete" data-id="${item.id}">Delete report</button>` : "";
    $("detailsContent").innerHTML = `${image}
      <div style="margin-top:15px"><span class="status ${statusText}">${statusText.toUpperCase()}</span></div>
      <h2 class="detail-title" id="detailsTitle">${escapeHTML(item.name)}</h2>
      <p class="detail-description">${escapeHTML(item.description)}</p>
      <div class="detail-list"><span>📂 Category: ${escapeHTML(item.category)}</span><span>📍 Location: ${escapeHTML(item.location)}</span><span>📅 Date: ${escapeHTML(prettyDate(item.date))}</span><span>👤 Reported by: ${escapeHTML(item.reporter)}</span></div>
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
  }
  function updateHeader() {
    $("userGreeting").textContent = currentUser ? `Hi, ${currentUser.name}` : "";
    $("authButton").textContent = currentUser ? "My account" : "Login / Register";
  }
  function handleAction(action,id) {
    const item = items.find(i => i.id === id); if (!item) return;
    if (action === "details") showDetails(id);
    if (action === "recover") {
      if (!isOwner(item)) return showToast("Sign in with the report owner's profile to update this report.");
      item.recovered = true; saveItems(); renderItems(); showToast("Item marked as recovered.");
    }
    if (action === "delete") {
      if (!isOwner(item)) return showToast("Only the report owner can delete this item.");
      if (confirm("Delete this report permanently?")) {
        items = items.filter(i => i.id !== id); saveItems(); closeModal("details"); renderItems(); showToast("Report deleted.");
      }
    }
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
      email:values.reporterEmail, image:selectedImage, recovered:existing?.recovered || false,
      createdAt:existing?.createdAt || Date.now(), ownerEmail:currentUser?.email || existing?.ownerEmail || ""
    };
    if (existing) items = items.map(i => i.id === editingId ? record : i);
    else items.unshift(record);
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