import { firebaseConfig } from './firebase_config.js'
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import { getFirestore, doc, getDoc, getDocs, collection } from 'https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js';
import { showPopup } from './toast.js';

const app = initializeApp(firebaseConfig)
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
    const cart = JSON.parse(localStorage.getItem("products")) || [];
    cartCountEl.innerText = cart.length;
}
updateCartBadge();

function getCurrentUser() {
    onAuthStateChanged(auth, async function (user) {
        if (!user) {
            name.innerText = "Welcome to Store";
            return;
        }
        localStorage.setItem("userId", user.uid);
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

function logOut() {
    signOut(auth)
    localStorage.clear()
    location.replace("login.html")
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
    showPopup("Item added to cart successfully", "success");
}
window.AddToCard = AddToCard;

getCurrentUser()
getAlLCategory()
loadAllProducts()
