import { firebaseConfig } from './firebase_config.js'
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import { getFirestore, doc, getDoc, getDocs, collection } from 'https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js';
import { showPopup, showAuthPromptModal } from './toast.js';

const app = (getApps().find(a => a.name === "user-app") || initializeApp(firebaseConfig, "user-app"))
const auth = getAuth(app)
const db = getFirestore(app)

let name = document.getElementById("name")
let image = document.getElementById("image")
let category = document.getElementById("category")
let productsEl = document.getElementById("products")
let selectedCategoryTitle = document.getElementById("selectedCategoryTitle")
let cartCountEl = document.getElementById("cartCount")

let allProducts = [];
let activeCategoryKey = "ALL";

function updateCartBadge() {
    if (!cartCountEl) return;
    const u = auth.currentUser;
    if (!u || u.email === "admin@ecomstore.com") {
        cartCountEl.innerText = 0;
        return;
    }
    const cart = JSON.parse(localStorage.getItem("products")) || [];
    cartCountEl.innerText = cart.length;
}
updateCartBadge();

function getCurrentUser() {
    onAuthStateChanged(auth, async function (user) {
        const authItem = document.getElementById("authMenuItem");
        if (!user || user.email === "admin@ecomstore.com") {
            localStorage.removeItem("userLogin");
            localStorage.removeItem("userId");
            localStorage.removeItem("customerName");
            localStorage.removeItem("customerEmail");
            name.innerText = "Welcome to Store";
            if (image) image.src = "./assets/guest-avatar.png";
            updateCartBadge();
            if (authItem) {
                authItem.innerHTML = '<a class="dropdown-item" href="./login.html"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>Sign In / Register</a>';
            }
            return;
        }
        if (authItem) {
            authItem.innerHTML = '<a class="dropdown-item text-danger" href="#" onclick="event.preventDefault(); logOut(); return false;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>Logout</a>';
        }
        localStorage.setItem("userLogin", "true");
        localStorage.setItem("userId", user.uid);
        updateCartBadge();
        try {
            const userRef = doc(db, "users", user.uid);
            const data = await getDoc(userRef);
            if (data.exists()) {
                const userData = data.data();
                if (userData["disabled"] === true) {
                    showPopup("Your account has been disabled by Admin", "error");
                    setTimeout(() => logOut(), 1200);
                    return;
                }
                name.innerText = `Welcome, ${userData["name"] || user.displayName || user.email || "User"}`;
                if (userData["imageUrl"]) {
                    image.src = userData["imageUrl"];
                } else if (user.photoURL) {
                    image.src = user.photoURL;
                }
            } else {
                name.innerText = `Welcome, ${user.displayName || user.email || "User"}`;
                if (user.photoURL) {
                    image.src = user.photoURL;
                }
            }
        } catch (error) {
            console.error("Failed to fetch user profile:", error);
            name.innerText = `Welcome, ${user.displayName || user.email || "User"}`;
        }
    });
}

async function logOut() {
    try {
        await signOut(auth);
    } catch (e) {
        console.warn("User sign-out warning:", e);
    }
    ["userLogin", "userId", "customerName", "customerEmail", "products", "selectedProduct"].forEach((k) => {
        localStorage.removeItem(k);
    });
    location.replace("login.html");
}
window.logOut = logOut

async function getAlLCategory() {
    const CategoryRef = collection(db, "Category");
    const data = await getDocs(CategoryRef)

    category.innerHTML = "";

    const allBtn = document.createElement("button");
    allBtn.className = `cat-btn ${activeCategoryKey === "ALL" ? "active" : ""}`;
    allBtn.innerText = "All Products";
    allBtn.addEventListener("click", () => selectCategory("ALL", "All Products", allBtn));
    category.appendChild(allBtn);

    for (var i = 0; i < data.docs.length; i++) {
        let cName = data.docs[i].data()["categoryName"] || "";
        let ckey = data.docs[i].data()["categoryKey"] || data.docs[i].id;
        const btn = document.createElement("button");
        btn.className = `cat-btn ${activeCategoryKey === ckey ? "active" : ""}`;
        btn.innerText = cName;
        btn.addEventListener("click", () => selectCategory(ckey, cName, btn));
        category.appendChild(btn);
    }
}

async function loadAllProducts() {
    if (productsEl) {
        productsEl.innerHTML = Array.from({ length: 4 }, () =>
            '<div class="ecom-skel-card"><div class="ecom-skel-block" style="height:160px;margin-bottom:10px;"></div><div class="ecom-skel-block" style="height:14px;width:72%;margin-bottom:8px;"></div><div class="ecom-skel-block" style="height:11px;width:90%;margin-bottom:14px;"></div><div class="ecom-skel-block" style="height:30px;width:100%;"></div></div>'
        ).join("");
    }
    const prodSnap = await getDocs(collection(db, "Products"));
    const seen = new Set();
    allProducts = [];
    for (const d of prodSnap.docs) {
        const data = d.data();
        const key = (data.productName || d.id).trim().toLowerCase();
        if (!seen.has(key)) {
            seen.add(key);
            allProducts.push({ id: d.id, ...data });
        }
    }
    renderProducts(activeCategoryKey, "All Products");
}

function formatDollar(price) {
    const raw = String(price ?? 0).replace(/^(\$|Rs\s*)/i, "").trim();
    return `Rs ${raw}`;
}

function renderProducts(catKey, catName) {
    if (selectedCategoryTitle) {
        selectedCategoryTitle.innerText = catName || "All Products";
    }

    const filtered = catKey === "ALL"
        ? allProducts
        : allProducts.filter((p) => p.productCategoryKey === catKey);

    productsEl.innerHTML = "";
    if (filtered.length === 0) {
        productsEl.innerHTML = "<p style='grid-column:1/-1; text-align:center; color:#64748b; padding:24px;'>No data found</p>";
        return;
    }

    for (const value of filtered) {
        const fallbackImg = "https://via.placeholder.com/400x300?text=Product";
        productsEl.innerHTML += `
        <div class="product-card">
            <img src="${value.productImageUrl || fallbackImg}" onerror="this.src='${fallbackImg}'" alt="${value.productName || "Product"}">
            <div class="product-card-body">
                <h5 class="product-card-title">${value.productName || ""}</h5>
                <p class="product-card-desc">${value.productDescription || ""}</p>
                <div class="product-card-footer">
                    <span class="product-price">${formatDollar(value.productPrice)}</span>
                    <button class="btn-add-cart" onclick="AddToCard('${value.id}')">Add to Cart</button>
                </div>
            </div>
        </div>
        `;
    }
}

function selectCategory(catKey, catName, btnEl) {
    activeCategoryKey = catKey;
    document.querySelectorAll("#category .cat-btn").forEach((el) => el.classList.remove("active"));
    if (btnEl) btnEl.classList.add("active");
    renderProducts(catKey, catName);
}
window.selectCategory = selectCategory;

async function AddToCard(id) {
    if (!auth.currentUser || auth.currentUser.email === "admin@ecomstore.com") {
        showAuthPromptModal({
            title: "Sign in to buy",
            message: "Please sign in or create an account to add products to your cart and place orders."
        });
        return;
    }
    var previousData = JSON.parse(localStorage.getItem("products")) || []
    let check = previousData.some((data) => data.id == id);
    if (check == true) {
        showPopup("Item already in cart. Please increase quantity in Cart.", "info");
        return;
    }

    const productRef = doc(db, "Products", id);
    const productSnap = await getDoc(productRef);
    let data = {
        ...productSnap.data(),
        quantity: 1,
        id
    }

    previousData.push(data)
    localStorage.setItem("products", JSON.stringify(previousData))
    updateCartBadge();
    if (typeof window.ecomBounceCart === "function") window.ecomBounceCart();
    showPopup("Item added to cart successfully", "success");
}
window.AddToCard = AddToCard;

getCurrentUser()
getAlLCategory()
loadAllProducts()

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
