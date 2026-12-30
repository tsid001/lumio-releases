/* Lumio Storefront & Admin Shared Client Engine (zero external dependencies) */
(function (global) {
  "use strict";

  const STORAGE_KEYS = {
    CMS_OVERRIDE: "lumio_cms_override_v1",
    ORDERS: "lumio_orders_v1",
    ADMIN_PASS: "lumio_admin_pass_v1",
    ADMIN_SETTINGS: "lumio_admin_settings_v1",
    DEMO_SEEDED: "lumio_demo_orders_seeded_v1"
  };

  const DEFAULT_PASS = "lumio2026";
  const RELEASE_BASE = "https://github.com/tsid001/lumio-releases/releases/download/v2.off";

  const DEFAULT_CONFIG = {
    brand: "Lumio",
    tagline: "Ambient Desk Lighting · Engineered by TSR",
    announcement: "Now accepting orders across Bangladesh · Sealed Offline Edition (v2.off) included",
    hero: {
      eyebrow: "Lumio · Ambient Desk Lamp",
      title: "Calm, responsive light for your desk.",
      subtitle: "Real-time screen & audio sync with zero cloud dependency. Crafted for clean workspaces, accurate whites (2000K–6500K), and distraction-free daily focus.",
      badge: "Sealed Offline Edition · v2.off",
      highlights: [
        "120 Hz flicker-free solid & ambient · 200 Hz Gaming & Audio USB sync",
        "GPU mipmap screen capture (<8 KB/frame) — zero video/game lag",
        "WORD1-WORD2 group pairing for conflict-free multi-lamp setups",
        "100% offline local privacy — no account, no cloud, no telemetry"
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
        subtitle: "1× Lumio Lamp · USB-C Cable · Windows & Android Offline Apps",
        price: 4490,
        comparePrice: 5200,
        currency: "৳",
        badge: "Best Seller",
        inStock: true,
        itemsIncluded: [
          "Lumio Ambient Desk Lamp (USB-C)",
          "High-speed USB data cable",
          "Lumio Sync for Windows (v2.off Offline)",
          "Lumio Companion for Android (v2.off Offline)",
          "12-month local hardware support (Bangladesh)"
        ]
      },
      {
        id: "lumio-dual",
        name: "Lumio Dual Desk Bundle",
        subtitle: "2× Lumio Lamps · Synchronized Left & Right Desk Setup",
        price: 8490,
        comparePrice: 10400,
        currency: "৳",
        badge: "Save ৳1,910",
        inStock: true,
        itemsIncluded: [
          "2× Lumio Ambient Desk Lamps (USB-C)",
          "2× High-speed USB data cables",
          "Pre-ready for WORD1-WORD2 multi-lamp group pairing",
          "Lumio Sync for Windows + Android Offline Apps",
          "12-month local hardware support (Bangladesh)"
        ]
      }
    ],
    deliveryZones: [
      { id: "inside_dhaka", label: "Inside Dhaka City", fee: 80, eta: "24–48 hrs" },
      { id: "sub_dhaka", label: "Gazipur, Savar, Narayanganj & Sub-Dhaka", fee: 100, eta: "2–3 days" },
      { id: "outside_dhaka", label: "Outside Dhaka (All 64 Districts)", fee: 150, eta: "2–4 days" }
    ],
    payment: {
      accountName: "Efazul Islam",
      accountNo: "4018 26644 3300",
      branch: "AB Bank, Board Bazar, Gazipur",
      bkash: "+8801998532970",
      reference: "Lumio_Desk",
      note: "Use Reference 'Lumio_Desk' when sending payment via bKash or AB Bank transfer. Enter your Sender Number and Transaction ID (TrxID) below for quick confirmation."
    },
    downloads: {
      version: "v2.off",
      edition: "Sealed Offline Edition",
      releaseNote: "Offline-only desktop and Android companion apps with zero OTA checks, hardware-bound verification, single-instance focus lock, USB hot-plug auto-reconnect, GPU mipmap zero-lag capture, and WORD1-WORD2 group pairing.",
      setupUrl: RELEASE_BASE + "/LumioSync-v2.off-Setup.exe",
      portableUrl: RELEASE_BASE + "/LumioSync-v2.off-Portable.exe",
      apkUrl: RELEASE_BASE + "/LumioSync-v2.off-Android.apk",
      qrImage: "assets/android-qr.png"
    },
    specs: [
      { k: "Software Edition", v: "Sealed Offline Edition (v2.off)" },
      { k: "Refresh Rate", v: "120 Hz solid & ambient · 200 Hz Gaming & Audio (USB)" },
      { k: "Screen Capture", v: "GPU mipmap downsample (<8 KB/frame, zero playback lag)" },
      { k: "White Range", v: "2000K – 6500K smooth Kelvin tuning" },
      { k: "Audio Visualizer", v: "Desktop loopback · 9 FX · 3-Band Mixing" },
      { k: "Connectivity", v: "USB Direct (Plug & Play) + Local Wi-Fi + Bluetooth Setup" },
      { k: "Group Pairing", v: "Short WORD1-WORD2 group code with leader hierarchy" },
      { k: "Windows App", v: "Windows 10 / 11 (x64) · Single-instance + Auto hot-plug" },
      { k: "Android App", v: "Android 8.0+ (API 26–35) · Companion remote" },
      { k: "Privacy & Security", v: "100% offline local control · Hardware-bound verification" }
    ],
    faq: [
      {
        q: "How do I place and confirm an order in Bangladesh?",
        a: "Choose your package and delivery area in the Order section below. Pay via bKash or AB Bank transfer using Reference 'Lumio_Desk', then enter your Sender Number and TrxID. We confirm orders within a few hours and dispatch via Steadfast, Pathao, RedX, or Sundarban Courier."
      },
      {
        q: "Is Cash on Delivery (COD) available?",
        a: "Yes. For Cash on Delivery outside Board Bazar, simply send the delivery charge via bKash first to confirm your order and pay the product amount on delivery."
      }
    ],
    footerNote: "Lumio Ambient Lighting · Engineered by TSR · Dhaka & Gazipur, Bangladesh"
  };

  const BD_DISTRICTS = [
    "Dhaka", "Gazipur", "Narayanganj", "Savar", "Chattogram", "Sylhet", "Rajshahi",
    "Khulna", "Barishal", "Rangpur", "Mymensingh", "Cumilla", "Bogura", "Jessore",
    "Cox's Bazar", "Brahmanbaria", "Tangail", "Narsingdi", "Feni", "Noakhali",
    "Dinajpur", "Kushtia", "Pabna", "Sirajganj", "Faridpur", "Other District"
  ];

  const COURIERS = ["Steadfast", "Pathao Courier", "RedX", "Sundarban Courier", "Self Delivery"];
  const ORDER_STATUSES = ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled"];
  const PAYMENT_STATUSES = ["unverified", "paid", "cod_due"];

  function deepClone(v) {
    return JSON.parse(JSON.stringify(v));
  }

  function safeJsonParse(raw, fallback) {
    try { return JSON.parse(raw); } catch { return fallback; }
  }

  function formatBDT(amount, currency) {
    const cur = currency || "৳";
    const num = Math.max(0, Math.round(Number(amount) || 0));
    return cur + num.toLocaleString("en-US");
  }

  function normalizeBdPhone(phone) {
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

  async function loadConfig() {
    let base = deepClone(DEFAULT_CONFIG);
    try {
      const resp = await fetch("site_config.json?t=" + Date.now(), { cache: "no-store" });
      if (resp.ok) {
        const remote = await resp.json();
        if (remote && typeof remote === "object") base = Object.assign({}, base, remote);
      }
    } catch {
      // Fallback to DEFAULT_CONFIG (e.g. file:// preview)
    }
    const overrideRaw = localStorage.getItem(STORAGE_KEYS.CMS_OVERRIDE);
    if (overrideRaw) {
      const ov = safeJsonParse(overrideRaw, null);
      if (ov && typeof ov === "object") {
        base = Object.assign({}, base, ov);
      }
    }
    return base;
  }

  function saveCmsOverride(cfg) {
    localStorage.setItem(STORAGE_KEYS.CMS_OVERRIDE, JSON.stringify(cfg));
  }

  function clearCmsOverride() {
    localStorage.removeItem(STORAGE_KEYS.CMS_OVERRIDE);
  }

  function hasCmsOverride() {
    return Boolean(localStorage.getItem(STORAGE_KEYS.CMS_OVERRIDE));
  }

  function seedDemoOrdersIfEmpty() {
    if (localStorage.getItem(STORAGE_KEYS.DEMO_SEEDED)) return;
    const existing = safeJsonParse(localStorage.getItem(STORAGE_KEYS.ORDERS) || "[]", []);
    if (existing.length > 0) {
      localStorage.setItem(STORAGE_KEYS.DEMO_SEEDED, "1");
      return;
    }
    const now = Date.now();
    const demo = [
      {
        id: "LUM-261230-D8K2",
        isDemo: true,
        createdAt: new Date(now - 1000 * 60 * 60 * 5).toISOString(),
        productId: "lumio-single",
        productName: "Lumio Ambient Desk Lamp",
        unitPrice: 4490,
        qty: 1,
        subtotal: 4490,
        zoneId: "inside_dhaka",
        zoneLabel: "Inside Dhaka City",
        deliveryFee: 80,
        total: 4570,
        customerName: "Tanvir Ahmed",
        phone: "+8801711223344",
        district: "Dhaka",
        address: "House 14, Road 6, Dhanmondi, Dhaka-1209",
        note: "Call before delivery after 5 PM",
        paymentMethod: "bkash",
        senderNumber: "01711223344",
        trxId: "BK9X4M2P7Q",
        reference: "Lumio_Desk",
        paymentStatus: "paid",
        orderStatus: "shipped",
        courier: "Steadfast",
        trackingId: "SF-BD-884120",
        adminNote: "Demo order — verified bKash"
      },
      {
        id: "LUM-261230-M4R9",
        isDemo: true,
        createdAt: new Date(now - 1000 * 60 * 45).toISOString(),
        productId: "lumio-dual",
        productName: "Lumio Dual Desk Bundle",
        unitPrice: 8490,
        qty: 1,
        subtotal: 8490,
        zoneId: "sub_dhaka",
        zoneLabel: "Gazipur, Savar, Narayanganj & Sub-Dhaka",
        deliveryFee: 100,
        total: 8590,
        customerName: "Nafisa Rahman",
        phone: "+8801912345678",
        district: "Gazipur",
        address: "Flat 4B, Board Bazar Main Road, Gazipur",
        note: "",
        paymentMethod: "bank",
        senderNumber: "AB Bank Transfer",
        trxId: "AB40182699",
        reference: "Lumio_Desk",
        paymentStatus: "unverified",
        orderStatus: "pending",
        courier: "Self Delivery",
        trackingId: "",
        adminNote: "Demo order — awaiting bank check"
      }
    ];
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(demo));
    localStorage.setItem(STORAGE_KEYS.DEMO_SEEDED, "1");
  }

  function getOrders() {
    seedDemoOrdersIfEmpty();
    const list = safeJsonParse(localStorage.getItem(STORAGE_KEYS.ORDERS) || "[]", []);
    return Array.isArray(list) ? list : [];
  }

  function saveOrders(list) {
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(list));
  }

  function getAdminSettings() {
    return Object.assign(
      { webhookUrl: "", ghRepo: "tsid001/lumio-releases", ghBranch: "main", ghToken: "" },
      safeJsonParse(localStorage.getItem(STORAGE_KEYS.ADMIN_SETTINGS) || "{}", {})
    );
  }

  function saveAdminSettings(s) {
    localStorage.setItem(STORAGE_KEYS.ADMIN_SETTINGS, JSON.stringify(s));
  }

  function getAdminPass() {
    return localStorage.getItem(STORAGE_KEYS.ADMIN_PASS) || DEFAULT_PASS;
  }

  function setAdminPass(next) {
    localStorage.setItem(STORAGE_KEYS.ADMIN_PASS, String(next || DEFAULT_PASS));
  }

  async function createOrder(orderInput) {
    const orders = getOrders();
    const order = Object.assign(
      {
        id: generateOrderId(),
        isDemo: false,
        createdAt: new Date().toISOString(),
        paymentStatus: orderInput.paymentMethod === "cod" ? "cod_due" : "unverified",
        orderStatus: "pending",
        courier: "Steadfast",
        trackingId: "",
        adminNote: ""
      },
      orderInput
    );
    orders.unshift(order);
    saveOrders(orders);

    const settings = getAdminSettings();
    if (settings.webhookUrl && /^https?:\/\//i.test(settings.webhookUrl)) {
      try {
        await fetch(settings.webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(order)
        });
      } catch {
        // Non-blocking best-effort webhook
      }
    }
    return order;
  }

  function updateOrder(id, patch) {
    const orders = getOrders();
    const idx = orders.findIndex(o => o.id === id);
    if (idx < 0) return null;
    orders[idx] = Object.assign({}, orders[idx], patch);
    saveOrders(orders);
    return orders[idx];
  }

  function deleteOrder(id) {
    saveOrders(getOrders().filter(o => o.id !== id));
  }

  function clearDemoOrders() {
    saveOrders(getOrders().filter(o => !o.isDemo));
  }

  function exportOrdersCsv(orders) {
    const headers = [
      "Order ID", "Date", "Customer", "Phone", "District", "Address",
      "Package", "Qty", "Subtotal", "Delivery Fee", "Total",
      "Payment Method", "Sender", "TrxID", "Reference", "Payment Status",
      "Order Status", "Courier", "Tracking ID", "Note"
    ];
    const esc = (v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
    const rows = [headers.map(esc).join(",")];
    (orders || getOrders()).forEach(o => {
      rows.push([
        o.id, o.createdAt, o.customerName, o.phone, o.district, o.address,
        o.productName, o.qty, o.subtotal, o.deliveryFee, o.total,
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
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 100);
  }

  async function publishConfigToGitHub(cfg, settings) {
    const repo = (settings.ghRepo || "tsid001/lumio-releases").trim();
    const branch = (settings.ghBranch || "main").trim();
    const token = (settings.ghToken || "").trim();
    if (!token) throw new Error("Add your GitHub Personal Access Token in Settings to publish live.");
    const apiUrl = "https://api.github.com/repos/" + repo + "/contents/site_config.json";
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
      throw new Error("GitHub read failed (" + getResp.status + "). Check repo/token.");
    }
    const jsonText = JSON.stringify(cfg, null, 2);
    const b64 = btoa(unescape(encodeURIComponent(jsonText)));
    const body = { message: "Update Lumio storefront config via Admin Portal", content: b64, branch: branch };
    if (sha) body.sha = sha;
    const putResp = await fetch(apiUrl, { method: "PUT", headers: hdr, body: JSON.stringify(body) });
    if (!putResp.ok) {
      const errTxt = await putResp.text().catch(() => "");
      throw new Error("Publish failed (" + putResp.status + "): " + errTxt.slice(0, 120));
    }
    return await putResp.json();
  }

  global.LumioStore = {
    DEFAULT_CONFIG,
    BD_DISTRICTS,
    COURIERS,
    ORDER_STATUSES,
    PAYMENT_STATUSES,
    deepClone,
    formatBDT,
    normalizeBdPhone,
    generateOrderId,
    loadConfig,
    saveCmsOverride,
    clearCmsOverride,
    hasCmsOverride,
    getOrders,
    saveOrders,
    createOrder,
    updateOrder,
    deleteOrder,
    clearDemoOrders,
    exportOrdersCsv,
    downloadFile,
    getAdminSettings,
    saveAdminSettings,
    getAdminPass,
    setAdminPass,
    publishConfigToGitHub
  };
})(window);
