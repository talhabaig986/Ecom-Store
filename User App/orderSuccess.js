import { showPopup, getFriendlyError } from "./toast.js";
import { firebaseConfig } from './firebase_config.js';
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";
import { getFirestore, setDoc, doc, getDoc, getDocs, collection, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js';
import emailjs from "https://cdn.jsdelivr.net/npm/@emailjs/browser@4/+esm";

const app = (getApps().find(a => a.name === "user-app") || initializeApp(firebaseConfig, "user-app"));
const auth = getAuth(app);
const db = getFirestore(app);
emailjs.init({ publicKey: "OljGg1PDvDB3wUMIk" });

function formatOrderNumber(num) {
    return String(num).padStart(4, "0");
}

function getStatusEmailColors(statusText) {
    const s = String(statusText || "").toLowerCase();
    if (s.includes("cancel") || s.includes("reject")) {
        return { status_bg: "#fee2e2", status_color: "#dc2626", status_border: "#fca5a5" };
    }
    if (s.includes("complete") || s.includes("deliver") || s.includes("accept")) {
        return { status_bg: "#dcfce7", status_color: "#15803d", status_border: "#86efac" };
    }
    if (s.includes("continue") || s.includes("process") || s.includes("ship")) {
        return { status_bg: "#eaf3ff", status_color: "#1769e0", status_border: "#bfdbfe" };
    }
    return { status_bg: "#fef3c7", status_color: "#b45309", status_border: "#fcd34d" };
}

function hideOrderLoader(titleText = "Order Done", iconText = "✓") {
    const loader = document.getElementById("orderLoader");
    const result = document.getElementById("orderResult");
    const titleEl = document.getElementById("orderResultTitle");
    const iconEl = document.getElementById("orderResultIcon");
    if (loader) loader.style.display = "none";
    if (titleEl) titleEl.innerText = titleText;
    if (iconEl) iconEl.innerText = iconText;
    if (result) result.style.display = "block";
}

function showOrderSummary(orderNo, totalBill, status) {
    const detailsEl = document.getElementById("orderDetails");
    const msgEl = document.getElementById("statusMsg");
    const idEl = document.getElementById("orderIdText");
    const totalEl = document.getElementById("orderTotalText");
    const statusEl = document.getElementById("orderStatusText");
    hideOrderLoader();
    if (msgEl) msgEl.innerText = "Thank you for your purchase! Your order has been placed successfully.";
    if (idEl) idEl.innerText = `#${orderNo}`;
    if (totalEl) totalEl.innerText = String(totalBill ?? 0).replace(/^(\$|Rs\s*)/i, "");
    if (statusEl) statusEl.innerText = status || "pending";
    if (detailsEl) detailsEl.style.display = "block";
}

async function sendOrderEmail(orderNo, totalBill, customerEmail, statusText, itemsList = "") {
    if (!customerEmail) return;
    try {
        const statusColors = getStatusEmailColors(statusText);
        await emailjs.send("service_o1r7rdo", "template_hc4c4wl", {
            name: "E-Commerce Store",
            order_id: orderNo,
            order_items: itemsList,
            order_total: String(totalBill ?? 0).replace(/^(\$|Rs\s*)/i, ""),
            email: customerEmail,
            order_status: statusText,
            ...statusColors
        });
    } catch (e) {
        console.warn("Order confirmation email error:", e);
    }
}

function getResolvedUser() {
    return new Promise((resolve) => {
        if (auth.currentUser) {
            resolve(auth.currentUser);
            return;
        }
        const timeout = setTimeout(() => resolve(auth.currentUser || null), 1500);
        const unsub = onAuthStateChanged(auth, (user) => {
            clearTimeout(timeout);
            unsub();
            resolve(user || null);
        });
    });
}

const placeOrder = async () => {
    try {
        let data = JSON.parse(localStorage.getItem("products")) || [];

        if (data.length === 0) {
            const msgEl = document.getElementById("statusMsg");
            hideOrderLoader("No Pending Items", "ℹ");
            if (msgEl) msgEl.innerText = "No pending cart items found. Check My Orders to view your past orders.";
            return;
        }

        let totalBill = Number(localStorage.getItem("TotalPrice")) || 0;
        if (!totalBill) {
            totalBill = data.reduce((sum, item) => {
                const p = Number(String(item.productPrice || 0).replace(/[^0-9.-]/g, "")) || 0;
                return sum + p * (Number(item.quantity) || 1);
            }, 0);
        }

        const authUser = await getResolvedUser();
        if (!authUser || authUser.email === "admin@ecomstore.com") {
            const msgEl = document.getElementById("statusMsg");
            hideOrderLoader("Sign In Required", "ℹ");
            if (msgEl) msgEl.innerText = "Please sign in to complete and save your order.";
            return;
        }
        let userId = authUser.uid;
        let customerName = authUser.displayName || localStorage.getItem("customerName") || "";
        let customerEmail = authUser.email || localStorage.getItem("customerEmail") || "";

        if (userId && userId !== "guest") {
            try {
                const userSnap = await getDoc(doc(db, "users", userId));
                if (userSnap.exists()) {
                    const u = userSnap.data();
                    customerName = u.name || customerName;
                    customerEmail = u.email || customerEmail;
                }
            } catch (err) {
                console.warn("User lookup warning:", err);
            }
        }

        // Calculate next sequential order number (#0001, #0002, ...)
        const existingOrders = await getDocs(collection(db, "Orders"));
        const orderNo = formatOrderNumber(existingOrders.docs.length + 1);

        const OrderRef = doc(collection(db, "Orders"));
        await setDoc(OrderRef, {
            products: [...data],
            userId,
            customerName: customerName || (userId === "guest" ? "Guest" : "Customer"),
            customerEmail,
            totalPrice: totalBill,
            orderStatus: "pending",
            orderId: OrderRef.id,
            orderNumber: orderNo,
            createdAt: serverTimestamp()
        });

        showOrderSummary(orderNo, totalBill, "pending");
        const formattedItems = data.map(p => {
            const unitPrice = Number(String(p.productPrice ?? 0).replace(/[^0-9.-]/g, "")) || 0;
            const q = Number(p.quantity) || 1;
            return `${p.productName || "Item"} (x${q}) - Rs ${unitPrice * q}`;
        }).join("\n");
        await sendOrderEmail(orderNo, totalBill, customerEmail, "Order Placed (pending)", formattedItems);
        showPopup("Order placed successfully!", "success");

        localStorage.removeItem("products");
        localStorage.removeItem("TotalPrice");
    } catch (error) {
        console.error("Order confirmation error:", error);
        hideOrderLoader();
        showPopup(getFriendlyError(error, "Could not save your order. Please try again."), "error");
    }
};

placeOrder();
