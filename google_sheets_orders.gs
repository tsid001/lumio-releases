/**
 * Lumio Orders & Deliveries — Google Sheets Apps Script Web App
 *
 * Setup (60 seconds):
 * 1. Create a new Google Sheet -> Extensions -> Apps Script.
 * 2. Paste this entire file into Code.gs and Save.
 * 3. Optional (recommended): Project Settings -> Script Properties -> add key:
 *      ADMIN_PASS_HASH = <your 64-char hex salted SHA-256 hash from Admin Portal>
 * 4. Click Deploy -> New deployment -> Web app:
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 5. Copy the Web App URL (https://script.google.com/macros/s/.../exec)
 *    and paste it into Lumio Admin Portal -> Google Sheets & Publish.
 */

const SHEET_NAME = "Orders";
const HEADERS = [
  "OrderID", "CreatedAt", "Product", "Qty", "UnitPrice", "Subtotal",
  "DeliveryZone", "DeliveryFee", "Total", "AdvanceAmount", "DueOnDelivery",
  "PaymentOption", "CustomerName", "Phone", "District", "Address", "Note",
  "PaymentMethod", "SenderNumber", "TrxID", "Reference",
  "PaymentStatus", "OrderStatus", "Courier", "TrackingID", "AdminNote"
];

function getOrdersSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
  }
  return sh;
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function normalizePhone(p) {
  const d = String(p || "").replace(/[^\d+]/g, "");
  if (/^\+8801[3-9]\d{8}$/.test(d)) return d;
  if (/^8801[3-9]\d{8}$/.test(d)) return "+" + d;
  if (/^01[3-9]\d{8}$/.test(d)) return "+88" + d;
  return d;
}

function isAdminAuthorized(passHash) {
  const expected = PropertiesService.getScriptProperties().getProperty("ADMIN_PASS_HASH") || "";
  if (!expected) return true; // Set ADMIN_PASS_HASH in Script Properties to lock admin endpoints
  return String(passHash || "").trim().toLowerCase() === expected.trim().toLowerCase();
}

function rowToOrder(row) {
  const obj = {};
  HEADERS.forEach((h, i) => { obj[h] = row[i]; });
  return {
    id: String(obj.OrderID || ""),
    createdAt: String(obj.CreatedAt || ""),
    productName: String(obj.Product || ""),
    qty: Number(obj.Qty) || 1,
    unitPrice: Number(obj.UnitPrice) || 0,
    subtotal: Number(obj.Subtotal) || 0,
    zoneLabel: String(obj.DeliveryZone || ""),
    deliveryFee: Number(obj.DeliveryFee) || 0,
    total: Number(obj.Total) || 0,
    advanceAmount: Number(obj.AdvanceAmount) || 0,
    dueOnDelivery: Number(obj.DueOnDelivery) || 0,
    paymentOption: String(obj.PaymentOption || "advance"),
    customerName: String(obj.CustomerName || ""),
    phone: String(obj.Phone || ""),
    district: String(obj.District || ""),
    address: String(obj.Address || ""),
    note: String(obj.Note || ""),
    paymentMethod: String(obj.PaymentMethod || "bkash"),
    senderNumber: String(obj.SenderNumber || ""),
    trxId: String(obj.TrxID || ""),
    reference: String(obj.Reference || "Lumio_Desk"),
    paymentStatus: String(obj.PaymentStatus || "unverified"),
    orderStatus: String(obj.OrderStatus || "pending"),
    courier: String(obj.Courier || "Steadfast"),
    trackingId: String(obj.TrackingID || ""),
    adminNote: String(obj.AdminNote || "")
  };
}

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || "ping";
  if (action === "ping") {
    return jsonOut({ ok: true, sheet: SHEET_NAME });
  }
  if (action === "track") {
    const q = String((e.parameter && e.parameter.q) || "").trim();
    if (!q) return jsonOut({ ok: true, orders: [] });
    const qUp = q.toUpperCase();
    const qPhone = normalizePhone(q);
    const sh = getOrdersSheet();
    const vals = sh.getDataRange().getValues();
    const matches = [];
    for (let i = 1; i < vals.length; i++) {
      const o = rowToOrder(vals[i]);
      if (o.id.toUpperCase() === qUp || (qPhone && normalizePhone(o.phone) === qPhone)) {
        // Public endpoint returns non-PII delivery status only
        matches.push({
          id: o.id,
          createdAt: o.createdAt,
          productName: o.productName,
          qty: o.qty,
          total: o.total,
          advanceAmount: o.advanceAmount,
          dueOnDelivery: o.dueOnDelivery,
          orderStatus: o.orderStatus,
          paymentStatus: o.paymentStatus,
          courier: o.courier,
          trackingId: o.trackingId
        });
      }
    }
    return jsonOut({ ok: true, orders: matches.reverse() });
  }
  return jsonOut({ ok: false, error: "Unknown action" });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const action = payload.action || "create";
    const sh = getOrdersSheet();

    if (action === "create") {
      const o = payload.order || payload;
      const row = [
        o.id || "", o.createdAt || new Date().toISOString(),
        o.productName || "", o.qty || 1, o.unitPrice || 0, o.subtotal || 0,
        o.zoneLabel || "", o.deliveryFee || 0, o.total || 0,
        o.advanceAmount || 0, o.dueOnDelivery || 0, o.paymentOption || "advance",
        o.customerName || "", o.phone || "", o.district || "", o.address || "", o.note || "",
        o.paymentMethod || "bkash", o.senderNumber || "", o.trxId || "", o.reference || "Lumio_Desk",
        o.paymentStatus || "unverified", o.orderStatus || "pending",
        o.courier || "Steadfast", o.trackingId || "", o.adminNote || ""
      ];
      sh.appendRow(row);
      return jsonOut({ ok: true, id: o.id });
    }

    if (!isAdminAuthorized(payload.passHash)) {
      return jsonOut({ ok: false, error: "Unauthorized" });
    }

    if (action === "list") {
      const vals = sh.getDataRange().getValues();
      const orders = [];
      for (let i = 1; i < vals.length; i++) orders.push(rowToOrder(vals[i]));
      return jsonOut({ ok: true, orders: orders.reverse() });
    }

    if (action === "update") {
      const id = String(payload.id || "");
      const patch = payload.patch || {};
      const vals = sh.getDataRange().getValues();
      for (let i = 1; i < vals.length; i++) {
        if (String(vals[i][0]) === id) {
          const map = {
            paymentStatus: 21, orderStatus: 22,
            courier: 23, trackingId: 24, adminNote: 25
          };
          Object.keys(map).forEach(k => {
            if (patch[k] !== undefined) sh.getRange(i + 1, map[k] + 1).setValue(patch[k]);
          });
          return jsonOut({ ok: true, id: id });
        }
      }
      return jsonOut({ ok: false, error: "Order not found" });
    }

    if (action === "delete") {
      const id = String(payload.id || "");
      const vals = sh.getDataRange().getValues();
      for (let i = 1; i < vals.length; i++) {
        if (String(vals[i][0]) === id) {
          sh.deleteRow(i + 1);
          return jsonOut({ ok: true, deleted: id });
        }
      }
      return jsonOut({ ok: false, error: "Order not found" });
    }

    return jsonOut({ ok: false, error: "Unknown action" });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
