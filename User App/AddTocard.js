import { showPopup, getFriendlyError } from './toast.js';
import { firebaseConfig } from './firebase_config.js';
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";
import { getFirestore, doc, getDoc, getDocs, setDoc, collection, query, where, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js";

const app = (getApps().find(a => a.name === "user-app") || initializeApp(firebaseConfig, "user-app"));
const auth = getAuth(app);
const db = getFirestore(app);

let data = JSON.parse(localStorage.getItem("products")) || [];
let addToCard = document.getElementById("addToCard");
let totalPrice = 0;
let pay = document.getElementById("pay");

function resolveAuthUser() {
    return new Promise((resolve) => {
        if (auth.currentUser) {
            resolve(auth.currentUser);
            return;
        }
        const timer = setTimeout(() => resolve(auth.currentUser || null), 1500);
        const unsub = onAuthStateChanged(auth, (u) => {
            clearTimeout(timer);
            unsub();
            resolve(u || null);
        });
    });
}

async function getUserDetails() {
    const authUser = await resolveAuthUser();
    if (!authUser || authUser.email === "admin@ecomstore.com") {
        localStorage.removeItem("userLogin");
        localStorage.removeItem("userId");
        localStorage.removeItem("customerName");
        localStorage.removeItem("customerEmail");
        return null;
    }
    let uid = authUser.uid;
    let name = authUser.displayName || localStorage.getItem("customerName") || "";
    let email = authUser.email || localStorage.getItem("customerEmail") || "";

    if (uid && uid !== "guest") {
        try {
            const snap = await getDoc(doc(db, "users", uid));
            if (snap.exists()) {
                const u = snap.data();
                name = u.name || name;
                email = u.email || email;
            } else if (email) {
                const q = query(collection(db, "users"), where("email", "==", email));
                const qSnap = await getDocs(q);
                if (!qSnap.empty) {
                    const u = qSnap.docs[0].data();
                    name = u.name || name;
                    email = u.email || email;
                }
            }
        } catch (err) {
            console.warn("User profile lookup warning:", err);
        }
    }

    if (uid && uid !== "guest") localStorage.setItem("userId", uid);
    if (name) localStorage.setItem("customerName", name);
    if (email) localStorage.setItem("customerEmail", email);

    return {
        uid,
        name: name || (uid === "guest" ? "Guest" : email || "Customer"),
        email
    };
}

function showAllItem() {
    addToCard.innerHTML = "";
    if (data.length == 0) {
        if (pay) pay.style.display = "none";
        addToCard.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center; padding:28px; font-weight:600;">Your cart is empty</td>
            </tr>
        `;
        return;
    }

    if (pay) pay.style.display = "inline-block";

    addToCard.innerHTML += `
     <tr>
            <td>S.No</td>
            <td>Image</td>
            <td>Name</td>
            <td>Category</td>
            <td>Price</td>
            <td>Quantity</td>
            <td>Action</td>
        </tr>
    `;
    totalPrice = 0;

    for (var i in data) {
        let price = Number(String(data[i]["productPrice"]).replace(/[^0-9.-]/g, "")) || 0;
        data[i]["productPrice"] = "Rs " + price;
        totalPrice += price * (Number(data[i]["quantity"]) || 1);

        addToCard.innerHTML += `
        <tr>
            <td>${Number(i) + 1}</td>
            <td><img src='${data[i]["productImageUrl"]}'/></td>
            <td>${data[i]["productName"]}</td>
            <td>${data[i]["productCategory"] || data[i]["productCategoryKey"] || ""}</td>
            <td>${data[i]["productPrice"]}</td>
            <td>
                <button class="icon-btn icon-btn-qty" title="Increase Quantity" aria-label="Increase Quantity" onclick="updateQuantity(${i})"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></button>
                <span style="margin:0 6px; font-weight:600;">${data[i]["quantity"]}</span>
                <button class="icon-btn icon-btn-qty" title="Decrease Quantity" aria-label="Decrease Quantity" onclick="decQuantity(${i})"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg></button>
            </td>
            <td>
                <button class="icon-btn icon-btn-delete" title="Remove Item" aria-label="Remove Item" onclick="removeItem(${i})"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg></button>
            </td>
        </tr>
        `;
    }

    addToCard.innerHTML += `
    <tr>
        <td colspan="4" style="font-weight:700;">Total</td>
        <td colspan="3" style="font-weight:700;">Rs ${totalPrice}</td>
    </tr>
    `;
}

function removeItem(index) {
    data.splice(index, 1);
    localStorage.setItem("products", JSON.stringify(data));
    showAllItem();
    showPopup("Item removed from cart", "info");
}
window.removeItem = removeItem;

async function payAmount() {
    if (!data || data.length === 0) {
        showPopup("Your cart is empty", "info");
        return;
    }

    if (pay) {
        pay.disabled = true;
        pay.innerText = "Redirecting to Stripe...";
    }

    try {
        const userInfo = await getUserDetails();
        if (!userInfo) {
            showPopup("Please sign in to place your order", "info");
            setTimeout(() => { window.location.href = "./login.html"; }, 650);
            if (pay) {
                pay.disabled = false;
                pay.innerText = "Pay Now";
            }
            return;
        }

        // Keep cart in localStorage until Stripe redirects back to order.html
        localStorage.setItem("TotalPrice", totalPrice);
        localStorage.setItem("userId", userInfo.uid);
        localStorage.setItem("customerName", userInfo.name);
        localStorage.setItem("customerEmail", userInfo.email);

        const stripeLink = "https://buy.stripe.com/test_14A3cugZR0SA43edHz0sU01";
        const cents = Math.round(totalPrice * 100);
        const emailParam = userInfo.email
            ? `&prefilled_email=${encodeURIComponent(userInfo.email)}`
            : "";
        window.location.href = `${stripeLink}?prefilled_amount=${cents}${emailParam}`;
    } catch (error) {
        console.error("Error placing order before Stripe:", error);
        showPopup(getFriendlyError(error, "Could not start payment. Please try again."), "error");
        if (pay) {
            pay.disabled = false;
            pay.innerText = "Pay Now";
        }
    }
}

const updateQuantity = (index) => {
    data[index]["quantity"] += 1;
    localStorage.setItem("products", JSON.stringify(data));
    showAllItem();
};

const decQuantity = (index) => {
    if (data[index]["quantity"] > 1) {
        data[index]["quantity"] -= 1;
        localStorage.setItem("products", JSON.stringify(data));
        showAllItem();
    }
};

window.updateQuantity = updateQuantity;
window.decQuantity = decQuantity;
window.payAmount = payAmount;
showAllItem();

// Require login even if AddToCard.html is opened directly
resolveAuthUser().then((u) => {
    if (!u) {
        localStorage.removeItem("userLogin");
        localStorage.removeItem("userId");
        localStorage.removeItem("customerName");
        localStorage.removeItem("customerEmail");
        showPopup("Please sign in or register first to access your cart", "info");
        setTimeout(() => { window.location.replace("./login.html"); }, 700);
    }
});
