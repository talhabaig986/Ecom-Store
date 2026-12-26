import { showPopup, showConfirmPopup, getFriendlyError } from "./theme.js";
import { firebaseConfig } from './config/firebase_config.js'
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import { getFirestore, serverTimestamp, collection, orderBy, where, getDocs, query, doc, setDoc, updateDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js";

const app = (getApps().find(a => a.name === "admin-app") || initializeApp(firebaseConfig, "admin-app"))
const db = getFirestore(app)
let category = document.getElementById("category")

let pname = document.getElementById("pname")
let pprice = document.getElementById("pprice")
let pdescription = document.getElementById("pdescription")
let ppicture = document.getElementById("ppicture")

//product List table
let productsList = document.getElementById("products")

const cloudName = "g38t8vue"
const bucket = "StorageBucket"

let editingProductId = null;
let editingProductImageUrl = "";
let productItems = [];


function openAddProductModal() {
    editingProductId = null;
    editingProductImageUrl = "";
    const titleEl = document.getElementById("exampleModalLabel");
    if (titleEl) titleEl.innerText = "Add New Product";
    category.selectedIndex = 0;
    pname.value = "";
    pprice.value = "";
    pdescription.value = "";
    ppicture.value = "";
}
window.openAddProductModal = openAddProductModal;

function editProduct(index) {
    const item = productItems[index];
    if (!item) return;

    editingProductId = item.id;
    editingProductImageUrl = item.productImageUrl || "";

    const titleEl = document.getElementById("exampleModalLabel");
    if (titleEl) titleEl.innerText = "Edit Product";

    category.value = item.productCategoryKey || "";
    pname.value = item.productName || "";
    pprice.value = item.productPrice || "";
    pdescription.value = item.productDescription || "";
    ppicture.value = "";

    const modalElement = document.getElementById("productModal");
    const modal = (typeof bootstrap.Modal.getOrCreateInstance === 'function') ? bootstrap.Modal.getOrCreateInstance(modalElement) : (bootstrap.Modal.getInstance(modalElement) || new bootstrap.Modal(modalElement));
    modal.show();
}
window.editProduct = editProduct;

async function deleteProduct(productId) {
    const ok = await showConfirmPopup("Are you sure you want to delete this product? This action cannot be undone.", "Delete Product");
    if (!ok) return;
    try {
        await deleteDoc(doc(db, "Products", productId));
        showPopup("Product deleted successfully", "success");
        getAllProduct();
    } catch (error) {
        console.error("Delete product error:", error);
        showPopup("Failed to delete product", "error");
    }
}
window.deleteProduct = deleteProduct;

async function addNewProduct() {
    let CatValue = category.options[category.selectedIndex].innerText
    let CatKey = category.value

    if (CatValue == "Open this select Category") {
        showPopup("Please select category")
    }
    else if (pname.value == "") {
        showPopup("Enter Product name")
    }
    else if (pprice.value == "") {
        showPopup("Enter Product price")
    }
    else if (pdescription.value == "") {
        showPopup("Enter Product description")
    }
    else if (!editingProductId && ppicture.files.length == 0) {
        showPopup("Please select product picture")
    }
    else {
        let pimageurl = editingProductImageUrl;
        if (ppicture.files.length > 0) {
            pimageurl = await imageUpload(ppicture.files[0]);
            if (!pimageurl && !editingProductId) return;
        }

        if (editingProductId) {
            await updateDoc(doc(db, "Products", editingProductId), {
                productName: pname.value,
                productPrice: pprice.value,
                productDescription: pdescription.value,
                productCategory: CatValue,
                productCategoryKey: CatKey,
                productImageUrl: pimageurl
            });
            showPopup("Product updated successfully", "success");
        } else {
            let pobject = {
                productName: pname.value,
                productPrice: pprice.value,
                productDescription: pdescription.value,
                productCategory: CatValue,
                productCategoryKey: CatKey,
                productImageUrl: pimageurl,
                createdAt: serverTimestamp()
            }
            var productRef = doc(collection(db, "Products"))
            await setDoc(productRef, pobject)
            showPopup("Product added successfully", "success");
        }

        editingProductId = null;
        editingProductImageUrl = "";
        category.selectedIndex = 0;
        pname.value = "";
        pprice.value = "";
        pdescription.value = "";
        ppicture.value = "";

        let modalElement = document.getElementById("productModal")
        if (document.activeElement) document.activeElement.blur();
        let modal = (typeof bootstrap.Modal.getOrCreateInstance === 'function' ? bootstrap.Modal.getOrCreateInstance(modalElement) : (bootstrap.Modal.getInstance(modalElement) || new bootstrap.Modal(modalElement)));
        modal.hide()

        getAllProduct()
    }
}

window.addNewProduct = addNewProduct

async function getAllProduct() {
    const q = query(
        collection(db, "Products"),
        orderBy("createdAt", "asc")
    );

    const data = await getDocs(q);
    productItems = [];
    productsList.innerHTML = `
     <tr>
                    <th>S.No</th>
                    <th>Product Name</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Image</th>
                    <th>Action</th>
                </tr>
    `
    if (data.docs.length === 0) {
        productsList.innerHTML += `<tr><td colspan="6" style="text-align:center;">No data found</td></tr>`;
        return;
    }
    let i = 0;
    for (var value of data.docs) {
        const d = value.data();
        productItems.push({ id: value.id, ...d });
        productsList.innerHTML += `
          <tr>
                    <th>${i + 1}</th>
                    <th>${d["productName"]}</th>
                    <th>${d["productCategory"]}</th>
                    <th>Rs ${String(d["productPrice"] ?? 0).replace(/^(\$|Rs\s*)/i, "")}</th>
                    <th>
                    <img class='profile' src=${d["productImageUrl"]} />
                   </th>
                    <th>
                        <div class="action-group"><button class="icon-btn icon-btn-edit" title="Edit Product" aria-label="Edit Product" onclick="editProduct(${i})"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
                        <button class="icon-btn icon-btn-delete" title="Delete Product" aria-label="Delete Product" onclick="deleteProduct('${value.id}')"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg></button></div>
                    </th>
                </tr>
        `
        i += 1;
    }
}

getAllProduct()

async function imageUpload(image) {
    try {
        const formData = new FormData()
        formData.append("file", image)
        formData.append("upload_preset", bucket)

        const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
            method: "POST",
            body: formData
        })
        const data = await response.json()
        if (!data.secure_url) throw new Error(data.error?.message || "Image upload failed");
        return data.secure_url
    }
    catch (e) {
        console.error("Image upload error:", e);
        showPopup(getFriendlyError(e, "Image upload failed. Please try again."), "error");
        return "";
    }
}

async function getAllcategory() {
    let catRef = collection(db, "Category")
    let data = await getDocs(catRef)
    for (var i = 0; i < data.docs.length; i++) {
        category.innerHTML += `
        <option value=${data.docs[i].data()["categoryKey"]}>${data.docs[i].data()["categoryName"]}</option>
        `
    }
}

getAllcategory()
