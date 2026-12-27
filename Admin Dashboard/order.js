import { firebaseConfig } from './config/firebase_config.js'
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import { getFirestore, collection, getDocs, getDoc, doc, updateDoc } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js";
import emailjs from "https://cdn.jsdelivr.net/npm/@emailjs/browser@4/+esm";
import { showPopup } from "./theme.js";

const app = (getApps().find(a => a.name === "admin-app") || initializeApp(firebaseConfig, "admin-app"))
const db = getFirestore(app)
let orderdata = document.getElementById("orderdata")
let body = document.getElementById("body")
let orderCurrentStatus = ""
let orderCurrentId = ""

let orderList = []

function getOrderTimeMs(ts) {
    if (!ts) return 0;
    if (typeof ts.toMillis === "function") return ts.toMillis();
    if (ts.seconds !== undefined) return ts.seconds * 1000;
    return 0;
}

function getStatusEmailColors(statusText) {
    const s = String(statusText || "").toLowerCase();
    if (s.includes("cancel") || s.includes("reject")) {
        return { status_bg: "#fee2e2", status_color: "#dc2626", status_border: "#fca5a5" };
    }
    if (s.includes("complete") || s.includes("deliver")) {
        return { status_bg: "#dcfce7", status_color: "#15803d", status_border: "#86efac" };
    }
    if (s.includes("accept") || s.includes("continue") || s.includes("process") || s.includes("ship")) {
        return { status_bg: "#eaf3ff", status_color: "#1769e0", status_border: "#bfdbfe" };
    }
    return { status_bg: "#fef3c7", status_color: "#b45309", status_border: "#fcd34d" };
}

function getOrderStatusClass(statusText) {
    const s = String(statusText || "pending").toLowerCase();
    if (s.includes("cancel") || s.includes("reject")) return "cancel";
    if (s.includes("complete") || s.includes("deliver")) return "complete";
    if (s.includes("accept") || s.includes("continue") || s.includes("process") || s.includes("ship")) return "accept";
    return "pending";
}

const getAllOrder = async () => {
    orderList = []

    const [data, usersSnap] = await Promise.all([
        getDocs(collection(db, "Orders")),
        getDocs(collection(db, "users"))
    ]);

    orderdata.innerHTML = `
     <tr>
        <th>Order Id</th>
        <th>Customer</th>
        <th>Items</th>
        <th>Amount</th>
        <th>Status</th>
        <th>View</th>
    </tr>
    `

    const userMap = {};
    usersSnap.docs.forEach((uDoc) => {
        const ud = uDoc.data();
        userMap[uDoc.id] = ud;
        if (ud.uid) userMap[ud.uid] = ud;
        if (ud.userId) userMap[ud.userId] = ud;
        if (ud.email) userMap[ud.email.toLowerCase()] = ud;
    });

    const sortedDocs = [...data.docs].sort(
        (a, b) => getOrderTimeMs(a.data().createdAt) - getOrderTimeMs(b.data().createdAt)
    );

    if (sortedDocs.length === 0) {
        orderdata.innerHTML += `<tr><td colspan="6" style="text-align:center;">No data found</td></tr>`;
        return;
    }
    var i = 0;
    for (var value of sortedDocs) {
        const d = value.data();
        let customerName = d["customerName"] || "";
        let userData = {};
        const matchedUser = userMap[d["userId"]] || (d["customerEmail"] ? userMap[d["customerEmail"].toLowerCase()] : null);
        if (matchedUser) {
            userData = matchedUser;
            customerName = matchedUser["name"] || customerName || matchedUser["email"] || "Customer";
        }
        if (!customerName) {
            customerName = d["userId"] === "guest" ? "Guest" : (d["customerEmail"] || "Unknown");
        }

        const itemsSummary = Array.isArray(d["products"]) && d["products"].length > 0
            ? d["products"].map(p => {
                const q = Number(p.quantity) || 1;
                const badgeCls = q > 1 ? "qty-badge qty-multi" : "qty-badge";
                return `<div class="item-line"><span>${p.productName || "Item"}</span><span class="${badgeCls}">x${q}</span></div>`;
            }).join("")
            : "—";

        const displayOrderNo = d["orderNumber"] || String(i + 1).padStart(4, "0");
        const realOrderId = d["orderId"] || value.id;
        const statusClass = getOrderStatusClass(d["orderStatus"]);
        const wrapStyle = statusClass === "accept"
            ? ' style="background:#eaf3ff;color:#1769e0;"'
            : "";

        orderList.push({
            ...d,
            ...userData
        })

        orderdata.innerHTML += `
        <tr>
            <th>#${displayOrderNo}</th>
            <th>${customerName}</th>
            <th class="items-col">${itemsSummary}</th>
            <th>Rs ${String(d["totalPrice"] ?? 0).replace(/^(\$|Rs\s*)/i, "")}</th>
            <th class="${statusClass}">
                <div class="status-cell-wrap"${wrapStyle}>
                    <span style="display:inline-block;">${d["orderStatus"]}</span>
                    <button class="icon-btn icon-btn-update" title="Update Order" aria-label="Update Order" onclick="ViewOrderStatus('${realOrderId}', '${d["orderStatus"]}')"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg></button>
                </div>
            </th>
            <th>
                <button class="icon-btn icon-btn-view" title="View Items" aria-label="View Items" onclick="viewItem(${i})"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
            </th>
        </tr>
        `
        i++;
    }
}

function viewItem(index) {
    const modalElement = document.getElementById('viewDetails');
    const myModal = (typeof bootstrap.Modal.getOrCreateInstance === 'function' ? bootstrap.Modal.getOrCreateInstance(modalElement) : (bootstrap.Modal.getInstance(modalElement) || new bootstrap.Modal(modalElement)));
    myModal.show();

    const products = Array.isArray(orderList[index]?.products) ? orderList[index].products : [];
    const fallbackImg = "https://via.placeholder.com/48?text=Item";

    let rowsHtml = "";
    for (const value of products) {
        const imgUrl = value["productImageUrl"] || fallbackImg;
        const cat = value["productCategory"] || value["productCategoryKey"] || "—";
        const price = `Rs ${String(value["productPrice"] ?? 0).replace(/^(\$|Rs\s*)/i, "")}`;

        rowsHtml += `
            <tr>
                <td>
                    <img src="${imgUrl}" onerror="this.src='${fallbackImg}'" alt="${value["productName"] || "Product"}"
                         style="width:48px; height:48px; object-fit:cover; border-radius:8px; border:1px solid #e2e8f0;">
                </td>
                <td style="font-weight:600;">${value["productName"] || "—"}</td>
                <td>${cat}</td>
                <td>${value["quantity"] || 1}</td>
                <td style="font-weight:600;">${price}</td>
            </tr>
        `;
    }

    body.innerHTML = `
        <div class="table-responsive">
            <table class="table table-bordered align-middle mb-0">
                <thead class="table-light">
                    <tr>
                        <th>Image</th>
                        <th>Product</th>
                        <th>Category</th>
                        <th>Qty</th>
                        <th>Price</th>
                    </tr>
                </thead>
                <tbody>
                    ${rowsHtml || '<tr><td colspan="5" class="text-center">No items found</td></tr>'}
                </tbody>
            </table>
        </div>
    `;
}

function ViewOrderStatus(orderId, status) {
    const modalElement = document.getElementById('upateOrder');
    const myModal = (typeof bootstrap.Modal.getOrCreateInstance === 'function' ? bootstrap.Modal.getOrCreateInstance(modalElement) : (bootstrap.Modal.getInstance(modalElement) || new bootstrap.Modal(modalElement)));
    myModal.show();
    let orderStatus = document.getElementById("orderStatus")
    orderStatus.value = status
    orderCurrentStatus = status
    orderCurrentId = orderId
}

emailjs.init({
    publicKey: "OljGg1PDvDB3wUMIk",
});

async function updateOrder() {
    const docRef = doc(db, "Orders", orderCurrentId);
    let orderStatus = document.getElementById("orderStatus");
    const snap = await getDoc(docRef);
    const orderData = snap.exists() ? snap.data() : {};

    let customerEmail = orderData.customerEmail || "";
    if (!customerEmail && orderData.userId && orderData.userId !== "guest") {
        const userSnap = await getDoc(doc(db, "users", orderData.userId));
        if (userSnap.exists()) {
            customerEmail = userSnap.data().email || "";
        }
    }

    await updateDoc(docRef, {
        orderStatus: orderStatus.value
    });

    if (customerEmail) {
        try {
            const formattedItems = Array.isArray(orderData.products)
                ? orderData.products.map(p => {
                    const unitPrice = Number(String(p.productPrice ?? 0).replace(/[^0-9.-]/g, "")) || 0;
                    const q = Number(p.quantity) || 1;
                    return `${p.productName || "Item"} (x${q}) - Rs ${unitPrice * q}`;
                }).join("\n")
                : "";
            const statusColors = getStatusEmailColors(orderStatus.value);
            await emailjs.send("service_o1r7rdo", "template_hc4c4wl", {
                name: "E-Commerce Store",
                order_id: orderData.orderNumber || orderData.orderId || orderCurrentId,
                order_items: formattedItems,
                order_total: String(orderData.totalPrice ?? 0).replace(/^(\$|Rs\s*)/i, ""),
                email: customerEmail,
                order_status: orderStatus.value,
                ...statusColors
            });
            showPopup("Order updated & email sent", "success");
        } catch (e) {
            console.error("EmailJS error:", e);
            showPopup("Order updated (email failed)", "info");
        }
    } else {
        showPopup("Order status updated", "success");
    }

    getAllOrder();
    const modalElement = document.getElementById('upateOrder');
    const myModal = (typeof bootstrap.Modal.getOrCreateInstance === 'function' ? bootstrap.Modal.getOrCreateInstance(modalElement) : (bootstrap.Modal.getInstance(modalElement) || new bootstrap.Modal(modalElement)));
    myModal.hide();
}

window.ViewOrderStatus = ViewOrderStatus
window.viewItem = viewItem
window.updateOrder = updateOrder

getAllOrder()
