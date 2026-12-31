/* Lumio Cloudflare Pages Advanced Mode Worker (_worker.js)
 * Edge API + D1 SQLite storage + server-side HMAC session auth.
 * Zero plaintext passcodes or secrets in source.
 */

const PASS_SALT = "lumio_admin_salt_2026:";
const SESSION_COOKIE_NAME = "lumio_admin_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const SESSION_MAX_AGE_S = 12 * 60 * 60;
const MAX_JSON_BODY_BYTES = 128 * 1024;
const MAX_MEDIA_BASE64_CHARS = 1250000;
const ALLOWED_COURIERS = new Set(["Steadfast", "Pathao"]);
const ALLOWED_PAY_METHODS = new Set(["bkash", "bank"]);
const ALLOWED_PAY_OPTIONS = new Set(["advance", "full"]);
const ALLOWED_PAY_STATUSES = new Set(["unverified", "advance_paid", "full_paid"]);
const ALLOWED_ORDER_STATUSES = new Set(["pending", "confirmed", "packed", "shipped", "delivered", "cancelled"]);
const ALLOWED_MEDIA_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const BLOCKED_PUBLIC_PATHS = new Set([
  "/google_sheets_orders.gs",
  "/_headers",
  "/_routes.json",
  "/_worker.js"
]);

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()"
};

function withSecurityHeaders(response, extraHeaders) {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    headers.set(k, v);
  }
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      headers.set(k, v);
    }
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

function jsonResponse(data, status, extraHeaders) {
  const headers = new Headers(SECURITY_HEADERS);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      headers.set(k, v);
    }
  }
  return new Response(JSON.stringify(data), { status: status || 200, headers });
}

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex) {
  if (typeof hex !== "string" || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) {
    return null;
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

async function sha256Bytes(text) {
  const data = new TextEncoder().encode(String(text || ""));
  return new Uint8Array(await crypto.subtle.digest("SHA-256", data));
}

async function sha256Hex(text) {
  return toHex(await sha256Bytes(text));
}

async function timingSafeEqualString(a, b) {
  const [ah, bh] = await Promise.all([sha256Bytes(a), sha256Bytes(b)]);
  return crypto.subtle.timingSafeEqual(ah, bh);
}

async function hmacSignHex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return toHex(sig);
}

function randomCode(len) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < len; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

function generateOrderId() {
  const now = new Date();
  const yy = String(now.getUTCFullYear()).slice(-2);
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(now.getUTCDate()).padStart(2, "0");
  return `LUM-${yy}${mm}${dd}-${randomCode(4)}`;
}

function normalizePhone(phone) {
  const d = String(phone || "").replace(/[^\d+]/g, "");
  if (/^\+8801[3-9]\d{8}$/.test(d)) return d;
  if (/^8801[3-9]\d{8}$/.test(d)) return "+" + d;
  if (/^01[3-9]\d{8}$/.test(d)) return "+88" + d;
  return "";
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx < 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = v;
  }
  return out;
}

function buildSessionCookie(token, isHttps, maxAge) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${token}`,
    "HttpOnly",
    "SameSite=Strict",
    "Path=/",
    `Max-Age=${maxAge}`
  ];
  if (isHttps) parts.push("Secure");
  return parts.join("; ");
}

async function createSessionToken(secret) {
  const exp = String(Date.now() + SESSION_TTL_MS);
  const nonceBytes = new Uint8Array(16);
  crypto.getRandomValues(nonceBytes);
  const nonce = toHex(nonceBytes);
  const payload = `${exp}.${nonce}`;
  const sig = await hmacSignHex(secret, payload);
  return `${payload}.${sig}`;
}

async function verifySession(request, env) {
  if (!env.SESSION_SECRET) return false;
  const cookies = parseCookies(request.headers.get("Cookie") || "");
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [expStr, nonce, sigHex] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp <= Date.now()) return false;
  if (!/^[0-9a-f]{32}$/i.test(nonce)) return false;
  if (!fromHex(sigHex)) return false;
  const expectedSig = await hmacSignHex(env.SESSION_SECRET, `${expStr}.${nonce}`);
  return timingSafeEqualString(sigHex.toLowerCase(), expectedSig.toLowerCase());
}

async function readJsonBody(request, maxBytes) {
  const limit = maxBytes || MAX_JSON_BODY_BYTES;
  const cl = request.headers.get("Content-Length");
  if (cl && Number(cl) > limit) {
    throw new Error("BODY_TOO_LARGE");
  }
  const text = await request.text();
  if (text.length > limit) {
    throw new Error("BODY_TOO_LARGE");
  }
  if (!text.trim()) return {};
  return JSON.parse(text);
}

async function loadSiteConfig(env, request) {
  if (env.DB) {
    const row = await env.DB.prepare("SELECT config_json FROM site_config WHERE id = 1").first();
    if (row && row.config_json) {
      return JSON.parse(row.config_json);
    }
  }
  if (env.ASSETS) {
    const assetUrl = new URL("/site_config.json", request.url);
    const resp = await env.ASSETS.fetch(new Request(assetUrl.toString()));
    if (resp.ok) {
      return await resp.json();
    }
  }
  return null;
}

function mapOrderRow(row) {
  return {
    id: row.id,
    createdAt: row.created_at,
    productId: row.product_id,
    productName: row.product_name,
    unitPrice: Number(row.unit_price),
    qty: Number(row.qty),
    subtotal: Number(row.subtotal),
    zoneId: row.zone_id,
    zoneLabel: row.zone_label,
    deliveryFee: Number(row.delivery_fee),
    total: Number(row.total),
    advanceAmount: Number(row.advance_amount),
    dueOnDelivery: Number(row.due_on_delivery),
    paymentOption: row.payment_option,
    customerName: row.customer_name,
    phone: row.phone,
    district: row.district,
    address: row.address,
    note: row.note || "",
    paymentMethod: row.payment_method,
    senderNumber: row.sender_number,
    trxId: row.trx_id,
    reference: row.reference,
    paymentStatus: row.payment_status,
    orderStatus: row.order_status,
    courier: row.courier,
    trackingId: row.tracking_id || "",
    adminNote: row.admin_note || ""
  };
}

function mapTrackRow(row) {
  return {
    id: row.id,
    createdAt: row.created_at,
    productName: row.product_name,
    qty: Number(row.qty),
    total: Number(row.total),
    advanceAmount: Number(row.advance_amount),
    dueOnDelivery: Number(row.due_on_delivery),
    paymentStatus: row.payment_status,
    orderStatus: row.order_status,
    courier: row.courier,
    trackingId: row.tracking_id || ""
  };
}

async function getExpectedPassHash(env) {
  if (env.DB) {
    const row = await env.DB.prepare("SELECT value FROM admin_meta WHERE key = 'pass_hash'").first();
    if (row && row.value) return String(row.value).trim().toLowerCase();
  }
  return String(env.ADMIN_PASS_HASH || "").trim().toLowerCase();
}

function isValidSheetUrl(url) {
  return typeof url === "string" && /^https:\/\/script\.google\.com\//i.test(url.trim());
}

async function forwardToSheet(sheetUrl, payload) {
  if (!isValidSheetUrl(sheetUrl)) return;
  try {
    await fetch(sheetUrl.trim(), {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
  } catch (err) {
    console.error(JSON.stringify({
      message: "sheet forward failed",
      action: payload?.action,
      error: err instanceof Error ? err.message : String(err)
    }));
  }
}

function buildAuthoritativeOrder(body, cfg, isManual) {
  const products = Array.isArray(cfg?.products) ? cfg.products : [];
  const zones = Array.isArray(cfg?.deliveryZones) ? cfg.deliveryZones : [];

  const prod = products.find((p) => p.id === body.productId);
  if (!prod) return { error: "Selected package was not found." };

  const zone = zones.find((z) => z.id === body.zoneId);
  if (!zone) return { error: "Selected delivery area was not found." };

  const qty = Math.floor(Number(body.qty));
  if (!Number.isFinite(qty) || qty < 1 || qty > 10) {
    return { error: "Quantity must be between 1 and 10." };
  }

  const courier = ALLOWED_COURIERS.has(body.courier) ? body.courier : "Steadfast";
  const paymentOption = ALLOWED_PAY_OPTIONS.has(body.paymentOption) ? body.paymentOption : "advance";
  const paymentMethod = ALLOWED_PAY_METHODS.has(body.paymentMethod) ? body.paymentMethod : "bkash";

  const customerName = String(body.customerName || "").trim().slice(0, 120);
  if (!customerName) return { error: "Please enter your full name." };

  const rawPhone = String(body.phone || "").trim();
  const normPhone = normalizePhone(rawPhone);
  const phone = normPhone || (isManual ? rawPhone.slice(0, 32) : "");
  if (!phone) return { error: "Enter a valid mobile number (01XXXXXXXXX)." };

  const district = String(body.district || zone.label || "").trim().slice(0, 80);
  if (!district) return { error: "Please select a district." };

  const address = String(body.address || "").trim().slice(0, 400);
  if (!address) return { error: "Please enter your full delivery address." };

  const senderNumber = String(body.senderNumber || (isManual ? "Manual" : "")).trim().slice(0, 60);
  const trxId = String(body.trxId || "").trim().toUpperCase().slice(0, 80);
  if (!isManual && (!senderNumber || !trxId)) {
    return { error: "Please enter your Sender Number and Transaction ID (TrxID)." };
  }

  const note = String(body.note || "").trim().slice(0, 300);

  // Compute all monetary amounts strictly on the server
  const unitPrice = Math.max(0, Math.round(Number(prod.price) || 0));
  const subtotal = unitPrice * qty;
  const deliveryFee = Math.max(0, Math.round(Number(zone.fee) || 0));
  const total = subtotal + deliveryFee;
  const advCfg = Math.max(0, Math.round(Number(cfg?.advancePayment) || 1000));
  const advanceAmount = paymentOption === "full" ? total : Math.min(advCfg, total);
  const dueOnDelivery = Math.max(0, total - advanceAmount);
  const reference = String(cfg?.payment?.reference || "Lumio_Desk").trim();

  const order = {
    id: generateOrderId(),
    createdAt: new Date().toISOString(),
    productId: prod.id,
    productName: prod.name,
    unitPrice,
    qty,
    subtotal,
    zoneId: zone.id,
    zoneLabel: zone.label,
    deliveryFee,
    total,
    advanceAmount,
    dueOnDelivery,
    paymentOption,
    customerName,
    phone,
    district,
    address,
    note,
    paymentMethod,
    senderNumber,
    trxId,
    reference,
    paymentStatus: "unverified",
    orderStatus: "pending",
    courier,
    trackingId: "",
    adminNote: ""
  };
  return { order };
}

async function insertOrderD1(db, order) {
  await db.prepare(
    `INSERT INTO orders (
      id, created_at, product_id, product_name, unit_price, qty, subtotal,
      zone_id, zone_label, delivery_fee, total, advance_amount, due_on_delivery,
      payment_option, customer_name, phone, district, address, note,
      payment_method, sender_number, trx_id, reference, payment_status,
      order_status, courier, tracking_id, admin_note
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    order.id,
    order.createdAt,
    order.productId,
    order.productName,
    order.unitPrice,
    order.qty,
    order.subtotal,
    order.zoneId,
    order.zoneLabel,
    order.deliveryFee,
    order.total,
    order.advanceAmount,
    order.dueOnDelivery,
    order.paymentOption,
    order.customerName,
    order.phone,
    order.district,
    order.address,
    order.note,
    order.paymentMethod,
    order.senderNumber,
    order.trxId,
    order.reference,
    order.paymentStatus,
    order.orderStatus,
    order.courier,
    order.trackingId,
    order.adminNote
  ).run();
}

function decodeBase64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

async function handleRequest(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();
  const isHttps = url.protocol === "https:";

  if (BLOCKED_PUBLIC_PATHS.has(path.toLowerCase())) {
    return new Response("Not Found", { status: 404, headers: SECURITY_HEADERS });
  }

  // Health check
  if (method === "GET" && path === "/api/health") {
    return jsonResponse({ ok: true, mode: "cloudflare-pages", db: Boolean(env.DB) });
  }

  // Public site config (strips internal ordersSheetUrl)
  if (method === "GET" && path === "/api/config") {
    const cfg = await loadSiteConfig(env, request);
    if (!cfg) return jsonResponse({ ok: false, error: "Config not found." }, 404);
    const pub = Object.assign({}, cfg, { ordersSheetUrl: "" });
    return jsonResponse(pub);
  }

  // Public order creation (authoritative server-side price calculation)
  if (method === "POST" && path === "/api/orders") {
    if (!env.DB) return jsonResponse({ ok: false, error: "Database unavailable." }, 503);
    const body = await readJsonBody(request);
    const cfg = await loadSiteConfig(env, request);
    if (!cfg) return jsonResponse({ ok: false, error: "Store config unavailable." }, 500);
    const built = buildAuthoritativeOrder(body, cfg, false);
    if (built.error) return jsonResponse({ ok: false, error: built.error }, 400);
    await insertOrderD1(env.DB, built.order);
    if (isValidSheetUrl(cfg.ordersSheetUrl)) {
      ctx.waitUntil(forwardToSheet(cfg.ordersSheetUrl, { action: "create", order: built.order }));
    }
    return jsonResponse({ ok: true, order: built.order }, 201);
  }

  // Public order tracking (non-PII fields only)
  if (method === "GET" && path === "/api/orders/track") {
    if (!env.DB) return jsonResponse({ ok: false, error: "Database unavailable." }, 503);
    const q = String(url.searchParams.get("q") || "").trim();
    if (!q) return jsonResponse({ ok: true, orders: [] });
    const qUp = q.toUpperCase();
    const qPhone = normalizePhone(q);
    let rows = [];
    if (qPhone) {
      const res = await env.DB.prepare(
        `SELECT id, created_at, product_name, qty, total, advance_amount, due_on_delivery,
                payment_status, order_status, courier, tracking_id
         FROM orders WHERE UPPER(id) = ? OR phone = ?
         ORDER BY created_at DESC LIMIT 10`
      ).bind(qUp, qPhone).all();
      rows = res.results || [];
    } else {
      const res = await env.DB.prepare(
        `SELECT id, created_at, product_name, qty, total, advance_amount, due_on_delivery,
                payment_status, order_status, courier, tracking_id
         FROM orders WHERE UPPER(id) = ?
         ORDER BY created_at DESC LIMIT 10`
      ).bind(qUp).all();
      rows = res.results || [];
    }
    return jsonResponse({ ok: true, orders: rows.map(mapTrackRow) });
  }

  // Admin auth: login
  if (method === "POST" && path === "/api/admin/login") {
    const body = await readJsonBody(request);
    const passcode = String(body.passcode || "");
    if (!passcode) return jsonResponse({ ok: false, error: "Passcode required." }, 400);
    const expectedHash = await getExpectedPassHash(env);
    if (!expectedHash) {
      return jsonResponse({ ok: false, error: "Admin auth not configured." }, 503);
    }
    const providedHash = await sha256Hex(PASS_SALT + passcode);
    const ok = await timingSafeEqualString(providedHash, expectedHash);
    if (!ok) return jsonResponse({ ok: false, error: "Incorrect passcode." }, 401);
    if (!env.SESSION_SECRET) {
      return jsonResponse({ ok: false, error: "Session secret not configured." }, 503);
    }
    const token = await createSessionToken(env.SESSION_SECRET);
    return jsonResponse(
      { ok: true },
      200,
      { "Set-Cookie": buildSessionCookie(token, isHttps, SESSION_MAX_AGE_S) }
    );
  }

  // Admin auth: logout
  if (method === "POST" && path === "/api/admin/logout") {
    return jsonResponse(
      { ok: true },
      200,
      { "Set-Cookie": buildSessionCookie("", isHttps, 0) }
    );
  }

  // Admin auth: session check
  if (method === "GET" && path === "/api/admin/me") {
    const authenticated = await verifySession(request, env);
    return jsonResponse({ ok: true, authenticated });
  }

  // All remaining /api/admin/* endpoints require a valid session cookie
  if (path.startsWith("/api/admin/")) {
    const authenticated = await verifySession(request, env);
    if (!authenticated) {
      return jsonResponse({ ok: false, error: "Unauthorized." }, 401);
    }
    if (!env.DB) return jsonResponse({ ok: false, error: "Database unavailable." }, 503);

    if (method === "GET" && path === "/api/admin/config") {
      const cfg = await loadSiteConfig(env, request);
      if (!cfg) return jsonResponse({ ok: false, error: "Config not found." }, 404);
      return jsonResponse({ ok: true, config: cfg });
    }

    if (method === "PUT" && path === "/api/admin/config") {
      const body = await readJsonBody(request, 256 * 1024);
      const nextCfg = body && body.config && typeof body.config === "object" ? body.config : body;
      if (!nextCfg || !Array.isArray(nextCfg.products) || !nextCfg.payment || typeof nextCfg.payment !== "object") {
        return jsonResponse({ ok: false, error: "Invalid config payload (requires products and payment)." }, 400);
      }
      const now = new Date().toISOString();
      await env.DB.prepare(
        `INSERT INTO site_config (id, config_json, updated_at) VALUES (1, ?, ?)
         ON CONFLICT(id) DO UPDATE SET config_json = excluded.config_json, updated_at = excluded.updated_at`
      ).bind(JSON.stringify(nextCfg), now).run();
      return jsonResponse({ ok: true, updatedAt: now });
    }

    if (method === "GET" && path === "/api/admin/orders") {
      const res = await env.DB.prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT 1000").all();
      return jsonResponse({ ok: true, orders: (res.results || []).map(mapOrderRow) });
    }

    if (method === "POST" && path === "/api/admin/orders") {
      const body = await readJsonBody(request);
      const cfg = await loadSiteConfig(env, request);
      if (!cfg) return jsonResponse({ ok: false, error: "Store config unavailable." }, 500);
      const built = buildAuthoritativeOrder(body, cfg, true);
      if (built.error) return jsonResponse({ ok: false, error: built.error }, 400);
      await insertOrderD1(env.DB, built.order);
      if (isValidSheetUrl(cfg.ordersSheetUrl)) {
        ctx.waitUntil(forwardToSheet(cfg.ordersSheetUrl, { action: "create", order: built.order }));
      }
      return jsonResponse({ ok: true, order: built.order }, 201);
    }

    const orderMatch = path.match(/^\/api\/admin\/orders\/([A-Za-z0-9-]+)$/);
    if (orderMatch) {
      const orderId = orderMatch[1];

      if (method === "PATCH") {
        const body = await readJsonBody(request);
        const sets = [];
        const params = [];
        const patch = {};

        if (body.paymentStatus !== undefined) {
          if (!ALLOWED_PAY_STATUSES.has(body.paymentStatus)) {
            return jsonResponse({ ok: false, error: "Invalid paymentStatus." }, 400);
          }
          sets.push("payment_status = ?");
          params.push(body.paymentStatus);
          patch.paymentStatus = body.paymentStatus;
        }
        if (body.orderStatus !== undefined) {
          if (!ALLOWED_ORDER_STATUSES.has(body.orderStatus)) {
            return jsonResponse({ ok: false, error: "Invalid orderStatus." }, 400);
          }
          sets.push("order_status = ?");
          params.push(body.orderStatus);
          patch.orderStatus = body.orderStatus;
        }
        if (body.courier !== undefined) {
          if (!ALLOWED_COURIERS.has(body.courier)) {
            return jsonResponse({ ok: false, error: "Invalid courier." }, 400);
          }
          sets.push("courier = ?");
          params.push(body.courier);
          patch.courier = body.courier;
        }
        if (body.trackingId !== undefined) {
          const t = String(body.trackingId).trim().slice(0, 120);
          sets.push("tracking_id = ?");
          params.push(t);
          patch.trackingId = t;
        }
        if (body.adminNote !== undefined) {
          const n = String(body.adminNote).trim().slice(0, 500);
          sets.push("admin_note = ?");
          params.push(n);
          patch.adminNote = n;
        }
        if (!sets.length) {
          return jsonResponse({ ok: false, error: "No valid fields to update." }, 400);
        }

        params.push(orderId);
        await env.DB.prepare(`UPDATE orders SET ${sets.join(", ")} WHERE id = ?`).bind(...params).run();
        const updated = await env.DB.prepare("SELECT * FROM orders WHERE id = ?").bind(orderId).first();
        if (!updated) return jsonResponse({ ok: false, error: "Order not found." }, 404);

        const cfg = await loadSiteConfig(env, request);
        if (cfg && isValidSheetUrl(cfg.ordersSheetUrl)) {
          const passHash = await getExpectedPassHash(env);
          ctx.waitUntil(forwardToSheet(cfg.ordersSheetUrl, { action: "update", passHash, id: orderId, patch }));
        }
        return jsonResponse({ ok: true, order: mapOrderRow(updated) });
      }

      if (method === "DELETE") {
        const existing = await env.DB.prepare("SELECT id FROM orders WHERE id = ?").bind(orderId).first();
        if (!existing) return jsonResponse({ ok: false, error: "Order not found." }, 404);
        await env.DB.prepare("DELETE FROM orders WHERE id = ?").bind(orderId).run();

        const cfg = await loadSiteConfig(env, request);
        if (cfg && isValidSheetUrl(cfg.ordersSheetUrl)) {
          const passHash = await getExpectedPassHash(env);
          ctx.waitUntil(forwardToSheet(cfg.ordersSheetUrl, { action: "delete", passHash, id: orderId }));
        }
        return jsonResponse({ ok: true, deleted: orderId });
      }
    }

    if (method === "POST" && path === "/api/admin/media") {
      const body = await readJsonBody(request, MAX_MEDIA_BASE64_CHARS + 16384);
      const cleanPath = String(body.path || "").trim().replace(/^\/+/, "");
      if (!cleanPath || cleanPath.length > 120 || cleanPath.includes("..") || !/^[a-zA-Z0-9._/-]+$/.test(cleanPath)) {
        return jsonResponse({ ok: false, error: "Invalid media path." }, 400);
      }
      const contentType = String(body.contentType || "").trim().toLowerCase();
      if (!ALLOWED_MEDIA_TYPES.has(contentType)) {
        return jsonResponse({ ok: false, error: "Unsupported image type (use PNG, JPEG, or WebP)." }, 400);
      }
      const dataBase64 = String(body.dataBase64 || "").trim();
      if (!dataBase64 || dataBase64.length > MAX_MEDIA_BASE64_CHARS) {
        return jsonResponse({ ok: false, error: "Image payload too large or empty." }, 400);
      }
      const now = new Date().toISOString();
      await env.DB.prepare(
        `INSERT INTO media_assets (path, content_type, data_base64, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(path) DO UPDATE SET content_type = excluded.content_type, data_base64 = excluded.data_base64, updated_at = excluded.updated_at`
      ).bind(cleanPath, contentType, dataBase64, now).run();
      return jsonResponse({ ok: true, url: `/media/${cleanPath}?v=${Date.now()}` });
    }

    if (method === "POST" && path === "/api/admin/passcode") {
      const body = await readJsonBody(request);
      const newPasscode = String(body.newPasscode || "");
      if (newPasscode.length < 6) {
        return jsonResponse({ ok: false, error: "Passcode must be at least 6 characters." }, 400);
      }
      const hash = await sha256Hex(PASS_SALT + newPasscode);
      const now = new Date().toISOString();
      await env.DB.prepare(
        `INSERT INTO admin_meta (key, value, updated_at) VALUES ('pass_hash', ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
      ).bind(hash, now).run();
      return jsonResponse({ ok: true, hash });
    }

    return jsonResponse({ ok: false, error: "Not found." }, 404);
  }

  // Public media served from D1
  if (method === "GET" && path.startsWith("/media/")) {
    if (!env.DB) return new Response("Not Found", { status: 404, headers: SECURITY_HEADERS });
    const mediaPath = path.slice("/media/".length);
    if (!mediaPath || mediaPath.includes("..") || !/^[a-zA-Z0-9._/-]+$/.test(mediaPath)) {
      return new Response("Not Found", { status: 404, headers: SECURITY_HEADERS });
    }
    const row = await env.DB.prepare(
      "SELECT content_type, data_base64 FROM media_assets WHERE path = ?"
    ).bind(mediaPath).first();
    if (!row) {
      return new Response("Not Found", { status: 404, headers: SECURITY_HEADERS });
    }
    const bytes = decodeBase64ToBytes(row.data_base64);
    return new Response(bytes, {
      status: 200,
      headers: {
        ...SECURITY_HEADERS,
        "Content-Type": row.content_type,
        "Cache-Control": "public, max-age=300"
      }
    });
  }

  // Unknown API route
  if (path.startsWith("/api/")) {
    return jsonResponse({ ok: false, error: "Not found." }, 404);
  }

  // Static asset fallback
  const assetResp = await env.ASSETS.fetch(request);
  return withSecurityHeaders(assetResp);
}

export default {
  async fetch(request, env, ctx) {
    try {
      return await handleRequest(request, env, ctx);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === "BODY_TOO_LARGE") {
        return jsonResponse({ ok: false, error: "Request body too large." }, 413);
      }
      if (err instanceof SyntaxError) {
        return jsonResponse({ ok: false, error: "Invalid JSON payload." }, 400);
      }
      console.error(JSON.stringify({
        message: "unhandled worker error",
        path: new URL(request.url).pathname,
        method: request.method,
        error: msg
      }));
      return jsonResponse({ ok: false, error: "Internal server error." }, 500);
    }
  }
};
