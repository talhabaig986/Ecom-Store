import { showPopup, showAuthPromptModal } from "./toast.js";
import { firebaseConfig } from './firebase_config.js'
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import { getFirestore, doc, getDoc, getDocs, collection, query, where, orderBy } from 'https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js';

const app = (getApps().find(a => a.name === "user-app") || initializeApp(firebaseConfig, "user-app"))
const auth = getAuth(app)
const db = getFirestore(app)

const url = new URLSearchParams(location.search)
let cName = url.get("categoryName")
let cKey = url.get("categoryKey")
let productId = document.getElementById("products")
let cartCountEl = document.getElementById("cartCount")

var categoryName = document.getElementById("categoryName")
categoryName.innerText = cName ? cName : "Products"

function updateCartBadge() {
    if (!cartCountEl) return;
    const cart = JSON.parse(localStorage.getItem("products")) || [];
    cartCountEl.innerText = cart.length;
}
updateCartBadge();

const productsRef = collection(db, "Products")

async function getAllProducts() {
    const q = query(
        productsRef,
        where("productCategoryKey", "==", cKey),
    );

    const data = await getDocs(q)
    let products = []

    const seen = new Set();
    data.forEach((doc) => {
        const d = doc.data();
        const key = (d.productName || doc.id).trim().toLowerCase();
        if (!seen.has(key)) {
            seen.add(key);
            products.push({ id: doc.id, ...d });
        }
    });

    productId.innerHTML = ""
    if (products.length == 0) {
        productId.innerHTML = "<p style='grid-column:1/-1; text-align:center; color:#64748b; padding:24px;'>No data found</p>"
    }

    for (var value of products) {
        productId.innerHTML += `
        <div class="product-card">
            <img src="${value["productImageUrl"]}" alt="${value["productName"]}">
            <div class="product-card-body">
                <h5 class="product-card-title">${value["productName"]}</h5>
                <p class="product-card-desc">${value["productDescription"]}</p>
                <div class="product-card-footer">
                    <span class="product-price">Rs ${String(value["productPrice"] ?? 0).replace(/^(\$|Rs\s*)/i, "")}</span>
                    <button class="btn-add-cart" onclick="AddToCard('${value.id}')">Add to Cart</button>
                </div>
            </div>
        </div>
        `
    }
}

getAllProducts()

async function AddToCard(id) {
    if (!auth.currentUser || auth.currentUser.email === "admin@ecomstore.com") {
        showAuthPromptModal({
            title: "Sign in to buy",
            message: "Please sign in or create an account to add products to your cart and place orders."
        });
        return;
    }
    var previousData = JSON.parse(localStorage.getItem("products")) || []
    const productRef = doc(db, "Products", id);
    const productSnap = await getDoc(productRef);

    let check = previousData.some((data) => data.id == id);
    if (check == true) {
        showPopup("Item already in cart. Please increase quantity.", "info")
        return
    }
    let data = {
        ...productSnap.data(),
        quantity: 1,
        id
    }

    previousData.push(data)
    localStorage.setItem("products", JSON.stringify(previousData))
    updateCartBadge();
    showPopup("Item added to cart successfully", "success")
}

window.AddToCard = AddToCard

// Strict Guest Mode: Guests can only view products & prices.
// Block Cart, My Orders, and any protected link until signed in / registered.
document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href*="AddToCard.html"], a[href*="myOrders.html"]');
    if (!link) return;
    if (!auth.currentUser || auth.currentUser.email === "admin@ecomstore.com") {
        e.preventDefault();
        showAuthPromptModal({
            title: "Account required",
            message: "Please sign in or register to view your cart and orders."
        });
    }
});
