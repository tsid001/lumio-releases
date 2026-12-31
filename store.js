/* Lumio Storefront, Manual, Order & Admin Shared Client Engine */
(function (global) {
  "use strict";

  const STORAGE_KEYS = {
    CMS_OVERRIDE: "lumio_cms_override_v2",
    PENDING_MEDIA: "lumio_pending_media_v2",
    ORDERS: "lumio_orders_v2",
    ADMIN_PASS_HASH: "lumio_admin_pass_hash_v2",
    ADMIN_SETTINGS: "lumio_admin_settings_v2"
  };

  // Salted SHA-256 hash only — plaintext passcode is never stored anywhere
  const PASS_SALT = "lumio_admin_salt_2026:";
  const DEFAULT_PASS_HASH = "5427df243ef636902b9d969fa30a8b4d2c11ff287cb38d4a36140b1f95da3d7f";
  const RELEASE_BASE = "https://github.com/tsid001/lumio-releases/releases/download/v2.off";

  const DEFAULT_CONFIG = {
    brand: "Lumio",
    tagline: "Precision Ambient Desk Lighting · Engineered by TSR",
    announcement: "Direct shipping via Steadfast & Pathao · Advance payment ৳1,000 to confirm your order",
    hero: {
      eyebrow: "Lumio · Ambient Desk Lamp",
      title: "Responsive light, engineered for modern desks.",
      subtitle: "Ultra-fluid screen sync, true desktop audio visualization, and studio-grade whites (2000K–6500K). Built to run directly on your local network and USB with zero subscriptions or cloud delays.",
      highlights: [
        "Up to 200 Hz USB sync & 120 Hz flicker-free solid lighting",
        "GPU mipmap capture (<8 KB/frame) — zero game or video lag",
        "Direct desktop audio loopback with 9 reactive effects",
        "Human-readable group codes for multi-lamp setups"
      ],
      images: [
        { src: "assets/hero-lamp.png", alt: "Lumio Ambient Desk Lamp" },
        { src: "assets/desk-sync.png", alt: "Lumio desktop screen sync setup" },
        { src: "assets/mobile-control.png", alt: "Lumio Android companion app" },
        { src: "assets/alt-omni.png", alt: "Lumio 360-degree ambient lighting" }
      ]
    },
    products: [
      {
        id: "lumio-single",
        name: "Lumio Ambient Desk Lamp",
        subtitle: "1× Lumio Lamp · USB-C Data Cable · Windows & Android Apps",
        price: 1500,
        comparePrice: 1850,
        currency: "৳",
        badge: "Best Seller",
        inStock: true,
        itemsIncluded: [
          "1× Lumio Ambient Desk Lamp (USB-C)",
          "High-speed USB data cable",
          "Lumio Sync for Windows & Lumio for Android",
          "Quick start & multi-device pairing guide"
        ]
      },
      {
        id: "lumio-dual",
        name: "Lumio Dual Desk Bundle",
        subtitle: "2× Lumio Lamps · Synchronized Left & Right Desk Setup",
        price: 2800,
        comparePrice: 3700,
        currency: "৳",
        badge: "Save ৳200",
        inStock: true,
        itemsIncluded: [
          "2× Lumio Ambient Desk Lamps (USB-C)",
          "2× High-speed USB data cables",
          "Ready for synchronized Left / Right or Mirror Pair setup",
          "Lumio Sync for Windows & Lumio for Android"
        ]
      }
    ],
    advancePayment: 1000,
    deliveryZones: [
      { id: "inside_dhaka", label: "Inside Dhaka City", fee: 80, eta: "24–48 hrs" },
      { id: "sub_dhaka", label: "Gazipur, Savar & Narayanganj", fee: 100, eta: "2–3 days" },
      { id: "outside_dhaka", label: "Outside Dhaka (All Districts)", fee: 150, eta: "2–4 days" }
    ],
    couriers: ["Steadfast", "Pathao"],
    payment: {
      accountName: "Efazul Islam",
      accountNo: "4018 26644 3300",
      branch: "AB Bank, Gazipur",
      bkash: "+8801998532970",
      reference: "Lumio_Desk",
      note: "Send ৳1,000 advance (or full total) via bKash or AB Bank using Reference 'Lumio_Desk'. Enter your Sender Number and Transaction ID (TrxID) for quick confirmation."
    },
    ordersSheetUrl: "",
    uniqueFeatures: [],
    setupGuide: [],
    downloads: {
      setupUrl: RELEASE_BASE + "/LumioSync-v2.off-Setup.exe",
      portableUrl: RELEASE_BASE + "/LumioSync-v2.off-Portable.exe",
      apkUrl: RELEASE_BASE + "/LumioSync-v2.off-Android.apk",
      qrImage: "assets/android-qr.png",
      note: "Lamp firmware updates are packaged inside Lumio Sync and the Android app and can be pushed directly to older lamps whenever needed."
    },
    specs: [],
    faq: [],
    footerNote: "Lumio Ambient Desk Lighting · Engineered by TSR · Dhaka & Gazipur"
  };

  const BD_DISTRICTS = [
    "Dhaka", "Gazipur", "Narayanganj", "Savar", "Chattogram", "Sylhet", "Rajshahi",
    "Khulna", "Barishal", "Rangpur", "Mymensingh", "Cumilla", "Bogura", "Jessore",
    "Cox's Bazar", "Brahmanbaria", "Tangail", "Narsingdi", "Feni", "Noakhali",
    "Dinajpur", "Kushtia", "Pabna", "Sirajganj", "Faridpur", "Other District"
  ];
  const COURIERS = ["Steadfast", "Pathao"];
  const ORDER_STATUSES = ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled"];
  const PAYMENT_STATUSES = ["unverified", "advance_paid", "full_paid"];

  function deepClone(v) { return JSON.parse(JSON.stringify(v)); }
  function safeJsonParse(raw, fb) { try { return JSON.parse(raw); } catch { return fb; } }

  function formatBDT(amount, currency) {
    const cur = currency || "৳";
    const num = Math.max(0, Math.round(Number(amount) || 0));
    return cur + num.toLocaleString("en-US");
  }

  function normalizePhone(phone) {
    const d = String(phone || "").replace(/[^\d+]/g, "");
    if (/^\+8801[3-9]\d{8}$/.test(d)) return d;
    if (/^8801[3-9]\d{8}$/.test(d)) return "+" + d;
    if (/^01[3-9]\d{8}$/.test(d)) return "+88" + d;
    return "";
  }

  function generateOrderId() {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let rnd = "";
    for (let i = 0; i < 4; i++) rnd += chars[Math.floor(Math.random() * chars.length)];
    return "LUM-" + yy + mm + dd + "-" + rnd;
  }

  async function hashPasscode(raw) {
    const enc = new TextEncoder().encode(PASS_SALT + String(raw || ""));
    const buf = await crypto.subtle.digest("SHA-256", enc);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
  }

  function getStoredPassHash() {
    return localStorage.getItem(STORAGE_KEYS.ADMIN_PASS_HASH) || DEFAULT_PASS_HASH;
  }

  async function verifyPasscode(raw) {
    const h = await hashPasscode(raw);
    return h === getStoredPassHash();
  }

  async function setNewPasscode(raw) {
    const h = await hashPasscode(raw);
    localStorage.setItem(STORAGE_KEYS.ADMIN_PASS_HASH, h);
    return h;
  }

  let backendProbePromise = null;
  let isCloudflareApi = false;

  async function detectBackend() {
    if (!backendProbePromise) {
      backendProbePromise = (async () => {
        try {
          const resp = await fetch("/api/health", { cache: "no-store" });
          if (resp.ok) {
            const data = await resp.json();
            if (data && data.ok && data.mode === "cloudflare-pages") {
              isCloudflareApi = true;
              return true;
            }
          }
        } catch { }
        isCloudflareApi = false;
        return false;
      })();
    }
    return backendProbePromise;
  }

  function hasCloudflareApi() {
    return isCloudflareApi;
  }

  async function loadConfig() {
    await detectBackend();
    let base = deepClone(DEFAULT_CONFIG);
    try {
      const targetUrl = isCloudflareApi ? "/api/config?t=" + Date.now() : "site_config.json?t=" + Date.now();
      const resp = await fetch(targetUrl, { cache: "no-store" });
      if (resp.ok) {
        const remote = await resp.json();
        if (remote && typeof remote === "object") base = Object.assign({}, base, remote);
      }
    } catch { }
    const ovRaw = localStorage.getItem(STORAGE_KEYS.CMS_OVERRIDE);
    if (ovRaw) {
      const ov = safeJsonParse(ovRaw, null);
      if (ov && typeof ov === "object") base = Object.assign({}, base, ov);
    }
    return base;
  }

  function saveCmsOverride(cfg) { localStorage.setItem(STORAGE_KEYS.CMS_OVERRIDE, JSON.stringify(cfg)); }
  function clearCmsOverride() { localStorage.removeItem(STORAGE_KEYS.CMS_OVERRIDE); }
  function hasCmsOverride() { return Boolean(localStorage.getItem(STORAGE_KEYS.CMS_OVERRIDE)); }

  function getPendingMedia() {
    return safeJsonParse(localStorage.getItem(STORAGE_KEYS.PENDING_MEDIA) || "{}", {});
  }
  function savePendingMedia(obj) {
    localStorage.setItem(STORAGE_KEYS.PENDING_MEDIA, JSON.stringify(obj));
  }
  function clearPendingMedia() {
    localStorage.removeItem(STORAGE_KEYS.PENDING_MEDIA);
  }

  function getOrders() {
    const list = safeJsonParse(localStorage.getItem(STORAGE_KEYS.ORDERS) || "[]", []);
    return Array.isArray(list) ? list : [];
  }
  function saveOrders(list) { localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(list)); }

  function getAdminSettings() {
    return Object.assign(
      { ghRepo: "tsid001/lumio-releases", ghBranch: "main", ghToken: "" },
      safeJsonParse(localStorage.getItem(STORAGE_KEYS.ADMIN_SETTINGS) || "{}", {})
    );
  }
  function saveAdminSettings(s) { localStorage.setItem(STORAGE_KEYS.ADMIN_SETTINGS, JSON.stringify(s)); }

  async function createOrder(orderInput, cfg) {
    await detectBackend();
    if (isCloudflareApi) {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderInput)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || !data.order) {
        throw new Error(data.error || ("Order failed (" + res.status + ")"));
      }
      const orders = getOrders();
      orders.unshift(data.order);
      saveOrders(orders);
      return Object.assign({}, data.order, { cloudSynced: true });
    }

    const order = Object.assign(
      {
        id: generateOrderId(),
        createdAt: new Date().toISOString(),
        paymentStatus: "unverified",
        orderStatus: "pending",
        courier: COURIERS.includes(orderInput.courier) ? orderInput.courier : "Steadfast",
        trackingId: "",
        adminNote: ""
      },
      orderInput
    );
    const orders = getOrders();
    orders.unshift(order);
    saveOrders(orders);

    const sheetUrl = (cfg && cfg.ordersSheetUrl) || "";
    let sheetSynced = false;
    if (sheetUrl && /^https:\/\/script\.google\.com\//i.test(sheetUrl)) {
      try {
        const res = await fetch(sheetUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "create", order })
        });
        if (res.ok) sheetSynced = true;
      } catch {
        try {
          await fetch(sheetUrl, {
            method: "POST",
            mode: "no-cors",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ action: "create", order })
          });
          sheetSynced = true;
        } catch { }
      }
    }
    return Object.assign({}, order, { sheetSynced });
  }

  async function trackOrders(query, cfg) {
    await detectBackend();
    const q = String(query || "").trim();
    const qUp = q.toUpperCase();
    const qPhone = normalizePhone(q);
    const byId = new Map();

    // Local matches
    getOrders().forEach(o => {
      if (o.id.toUpperCase() === qUp || (qPhone && normalizePhone(o.phone) === qPhone)) {
        byId.set(o.id, o);
      }
    });

    if (isCloudflareApi) {
      try {
        const r = await fetch("/api/orders/track?q=" + encodeURIComponent(q), { cache: "no-store" });
        if (r.ok) {
          const data = await r.json();
          if (data && Array.isArray(data.orders)) {
            data.orders.forEach(o => byId.set(o.id, o));
          }
        }
      } catch { }
      return Array.from(byId.values());
    }

    // Live Google Sheet lookup (non-PII fields)
    const sheetUrl = (cfg && cfg.ordersSheetUrl) || "";
    if (sheetUrl && /^https:\/\/script\.google\.com\//i.test(sheetUrl)) {
      try {
        const r = await fetch(sheetUrl + "?action=track&q=" + encodeURIComponent(q), { cache: "no-store" });
        if (r.ok) {
          const data = await r.json();
          if (data && Array.isArray(data.orders)) {
            data.orders.forEach(o => byId.set(o.id, o));
          }
        }
      } catch { }
    }
    return Array.from(byId.values());
  }

  async function adminFetch(path, options) {
    const res = await fetch(path, Object.assign({ credentials: "same-origin" }, options || {}));
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || ("Request failed (" + res.status + ")"));
    }
    return data;
  }

  async function adminCheckSession() {
    try {
      const data = await adminFetch("/api/admin/me", { cache: "no-store" });
      return Boolean(data && data.authenticated);
    } catch {
      return false;
    }
  }

  async function adminLogin(passcode) {
    const res = await fetch("/api/admin/login", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passcode })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || "Incorrect passcode." };
    }
    return { ok: true };
  }

  async function adminLogout() {
    try {
      await fetch("/api/admin/logout", { method: "POST", credentials: "same-origin" });
    } catch { }
  }

  async function adminLoadConfig() {
    const data = await adminFetch("/api/admin/config", { cache: "no-store" });
    return data.config;
  }

  async function adminSaveConfig(cfg) {
    return await adminFetch("/api/admin/config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ config: cfg })
    });
  }

  async function adminListOrders() {
    const data = await adminFetch("/api/admin/orders", { cache: "no-store" });
    const orders = Array.isArray(data.orders) ? data.orders : [];
    saveOrders(orders);
    return orders;
  }

  async function adminCreateOrder(orderInput) {
    const data = await adminFetch("/api/admin/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(orderInput)
    });
    return data.order;
  }

  async function adminUpdateOrder(id, patch) {
    const data = await adminFetch("/api/admin/orders/" + encodeURIComponent(id), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch)
    });
    return data.order;
  }

  async function adminDeleteOrder(id) {
    return await adminFetch("/api/admin/orders/" + encodeURIComponent(id), {
      method: "DELETE"
    });
  }

  async function adminUploadMedia(path, contentType, dataBase64) {
    return await adminFetch("/api/admin/media", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path, contentType, dataBase64 })
    });
  }

  async function adminChangePasscode(newPasscode) {
    return await adminFetch("/api/admin/passcode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newPasscode })
    });
  }

  async function fetchSheetOrders(cfg, passHash) {
    const sheetUrl = (cfg && cfg.ordersSheetUrl) || "";
    if (!sheetUrl) throw new Error("Google Sheets Web App URL is not set.");
    const res = await fetch(sheetUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "list", passHash })
    });
    if (!res.ok) throw new Error("Sheet request failed (" + res.status + ")");
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || "Failed to load orders");
    saveOrders(data.orders || []);
    return data.orders || [];
  }

  async function updateSheetOrder(cfg, passHash, id, patch) {
    const sheetUrl = (cfg && cfg.ordersSheetUrl) || "";
    if (!sheetUrl) return false;
    try {
      const res = await fetch(sheetUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "update", passHash, id, patch })
      });
      if (res.ok) return true;
    } catch { }
    return false;
  }

  async function deleteSheetOrder(cfg, passHash, id) {
    const sheetUrl = (cfg && cfg.ordersSheetUrl) || "";
    if (!sheetUrl) return false;
    try {
      const res = await fetch(sheetUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "delete", passHash, id })
      });
      if (res.ok) return true;
    } catch { }
    return false;
  }

  function updateOrderLocal(id, patch) {
    const orders = getOrders();
    const idx = orders.findIndex(o => o.id === id);
    if (idx < 0) return null;
    orders[idx] = Object.assign({}, orders[idx], patch);
    saveOrders(orders);
    return orders[idx];
  }

  function deleteOrderLocal(id) { saveOrders(getOrders().filter(o => o.id !== id)); }

  function exportOrdersCsv(orders) {
    const headers = [
      "Order ID", "Date", "Customer", "Phone", "District", "Address",
      "Package", "Qty", "Subtotal", "Delivery Fee", "Total", "Advance", "Due On Delivery",
      "Payment Method", "Sender", "TrxID", "Reference", "Payment Status",
      "Order Status", "Courier", "Tracking ID", "Note"
    ];
    const esc = (v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
    const rows = [headers.map(esc).join(",")];
    (orders || getOrders()).forEach(o => {
      rows.push([
        o.id, o.createdAt, o.customerName, o.phone, o.district, o.address,
        o.productName, o.qty, o.subtotal, o.deliveryFee, o.total, o.advanceAmount, o.dueOnDelivery,
        o.paymentMethod, o.senderNumber, o.trxId, o.reference, o.paymentStatus,
        o.orderStatus, o.courier, o.trackingId, o.note
      ].map(esc).join(","));
    });
    return rows.join("\r\n");
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 100);
  }

  async function publishFileToGitHub(repoPath, base64Content, message, settings) {
    const repo = (settings.ghRepo || "tsid001/lumio-releases").trim();
    const branch = (settings.ghBranch || "main").trim();
    const token = (settings.ghToken || "").trim();
    if (!token) throw new Error("Add your GitHub token in Settings to publish live.");
    const apiUrl = "https://api.github.com/repos/" + repo + "/contents/" + repoPath;
    const hdr = {
      Authorization: "Bearer " + token,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json"
    };
    let sha = undefined;
    const getResp = await fetch(apiUrl + "?ref=" + encodeURIComponent(branch), { headers: hdr });
    if (getResp.ok) {
      const existing = await getResp.json();
      sha = existing.sha;
    } else if (getResp.status !== 404) {
      throw new Error("GitHub read failed (" + getResp.status + ").");
    }
    const body = { message: message || ("Update " + repoPath), content: base64Content, branch };
    if (sha) body.sha = sha;
    const putResp = await fetch(apiUrl, { method: "PUT", headers: hdr, body: JSON.stringify(body) });
    if (!putResp.ok) {
      const errTxt = await putResp.text().catch(() => "");
      throw new Error("Publish failed (" + putResp.status + "): " + errTxt.slice(0, 100));
    }
    return await putResp.json();
  }

  async function publishConfigToGitHub(cfg, settings) {
    const jsonText = JSON.stringify(cfg, null, 2);
    const b64 = btoa(unescape(encodeURIComponent(jsonText)));
    return await publishFileToGitHub("site_config.json", b64, "Update site_config.json via Admin", settings);
  }

  async function fetchReleaseArchive() {
    const res = await fetch("https://api.github.com/repos/tsid001/lumio-releases/releases?per_page=10", { cache: "no-store" });
    if (!res.ok) return [];
    const rels = await res.json();
    if (!Array.isArray(rels)) return [];
    return rels.map(r => {
      const assets = (r.assets || [])
        .filter(a => {
          const n = String(a.name || "").toLowerCase();
          // Strictly hide all firmware binaries & manifests from public website
          return (n.endsWith(".exe") || n.endsWith(".apk")) && !n.includes("firmware");
        })
        .map(a => ({
          name: a.name,
          url: a.browser_download_url,
          kind: String(a.name).toLowerCase().endsWith(".apk")
            ? "Android App (.apk)"
            : (String(a.name).toLowerCase().includes("portable") ? "Lumio Sync Portable" : "Lumio Sync Installer")
        }));
      return { date: (r.published_at || "").slice(0, 10), name: r.name || "Lumio Release", assets };
    }).filter(r => r.assets.length > 0);
  }

  global.LumioStore = {
    DEFAULT_CONFIG,
    BD_DISTRICTS,
    COURIERS,
    ORDER_STATUSES,
    PAYMENT_STATUSES,
    deepClone,
    formatBDT,
    normalizePhone,
    generateOrderId,
    hashPasscode,
    getStoredPassHash,
    verifyPasscode,
    setNewPasscode,
    detectBackend,
    hasCloudflareApi,
    loadConfig,
    saveCmsOverride,
    clearCmsOverride,
    hasCmsOverride,
    getPendingMedia,
    savePendingMedia,
    clearPendingMedia,
    getOrders,
    saveOrders,
    createOrder,
    trackOrders,
    adminCheckSession,
    adminLogin,
    adminLogout,
    adminLoadConfig,
    adminSaveConfig,
    adminListOrders,
    adminCreateOrder,
    adminUpdateOrder,
    adminDeleteOrder,
    adminUploadMedia,
    adminChangePasscode,
    fetchSheetOrders,
    updateSheetOrder,
    deleteSheetOrder,
    updateOrderLocal,
    deleteOrderLocal,
    exportOrdersCsv,
    downloadFile,
    getAdminSettings,
    saveAdminSettings,
    publishFileToGitHub,
    publishConfigToGitHub,
    fetchReleaseArchive
  };
})(window);
