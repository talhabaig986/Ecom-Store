import { firebaseConfig } from './firebase_config.js';
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";
import { getFirestore, collection, getDocs } from 'https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js';

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const tbody = document.getElementById("myOrdersBody");

function getOrderTimeMs(ts) {
    if (!ts) return 0;
    if (typeof ts.toMillis === "function") return ts.toMillis();
    if (ts.seconds !== undefined) return ts.seconds * 1000;
    return 0;
}

function formatOrderNumber(index) {
    return String(index + 1).padStart(4, "0");
}

async function loadMyOrders(uid) {
    if (!uid) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:24px;">Please login first to view your orders.</td></tr>';
        return;
    }

    const snap = await getDocs(collection(db, "Orders"));
    const sortedAll = [...snap.docs].sort((a, b) => getOrderTimeMs(a.data().createdAt) - getOrderTimeMs(b.data().createdAt));

    // Assign sequential #0001, #0002 matching Admin Dashboard, then filter to this user only
    const myOrders = sortedAll
        .map((d, idx) => ({
            id: d.id,
            displayNo: d.data().orderNumber || formatOrderNumber(idx),
            data: d.data()
        }))
        .filter((item) => item.data.userId === uid)
        .reverse();

    if (myOrders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:24px;">No orders found yet.</td></tr>';
        return;
    }

    tbody.innerHTML = "";

    for (const item of myOrders) {
        const order = item.data;
        const itemsText = Array.isArray(order.products) && order.products.length > 0
            ? order.products.map(p => {
                const q = Number(p.quantity) || 1;
                const badgeCls = q > 1 ? "qty-badge qty-multi" : "qty-badge";
                return `<div class="item-line"><span>${p.productName || "Item"}</span><span class="${badgeCls}">x${q}</span></div>`;
            }).join("")
            : "—";
        const st = (order.orderStatus || "pending").toLowerCase();
        const total = String(order.totalPrice ?? 0).replace(/^(\$|Rs\s*)/i, "");
        tbody.innerHTML += `
            <tr>
                <td style="font-weight:600;">#${item.displayNo}</td>
                <td class="items-col">${itemsText}</td>
                <td style="font-weight:600;">Rs ${total}</td>
                <td><span class="status-pill status-${st}">${order.orderStatus || "pending"}</span></td>
            </tr>
        `;
    }
}

onAuthStateChanged(auth, (user) => {
    const uid = user?.uid || localStorage.getItem("userId");
    loadMyOrders(uid);
});
