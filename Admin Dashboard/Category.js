import { showPopup, showConfirmPopup } from "./theme.js";
import { firebaseConfig } from './config/firebase_config.js'
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import { getFirestore, collection, where, getDocs, query, doc, setDoc, serverTimestamp, deleteDoc, updateDoc } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js";

const app = (getApps().find(a => a.name === "admin-app") || initializeApp(firebaseConfig, "admin-app"))
const db = getFirestore(app)

const catName = document.getElementById("catName")
const catBtn = document.getElementById("catBtn")
const uptBtn = document.getElementById("uptBtn")
let cat = document.getElementById("cat")
let catTotal = document.getElementById("catTotal")

catBtn.addEventListener("click", addNewCategory)
uptBtn.addEventListener("click", updateCategory)

let selectedItem = null;

async function addNewCategory() {
    const trimmedName = catName.value.trim();
    if (!trimmedName) {
        showPopup("Please enter a category name", "error");
        return;
    }

    const CategoryRef = doc(collection(db, "Category"));
    await setDoc(CategoryRef, {
        categoryName: trimmedName,
        categoryKey: CategoryRef.id,
        createdAt: serverTimestamp()
    })

    catName.value = "";
    showPopup("Category added successfully", "success");
    getAllCategory()
}

async function getAllCategory() {
    const CategoryRef = collection(db, "Category");
    const data = await getDocs(CategoryRef)
    catTotal.innerText = data.docs.length
    cat.innerHTML = `
     <tr>
        <th>S.no</th>
        <th>Category Name</th>
        <th>Action</th>
    </tr>
    `
    if (data.docs.length === 0) {
        cat.innerHTML += `<tr><td colspan="3" style="text-align:center;">No data found</td></tr>`;
        return;
    }
    var index = 1;
    for (var value of data.docs) {
        cat.innerHTML += `
         <tr>
            <th>${index}</th>
            <th class='text'>${value.data()["categoryName"]}</th>
            <th>
                <div class="action-group"><button id=${value.data()["categoryKey"]} class="icon-btn icon-btn-edit" title="Edit Category" aria-label="Edit Category" onclick="editCategory(this)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
                <button id=${value.data()["categoryKey"]} class="icon-btn icon-btn-delete" title="Delete Category" aria-label="Delete Category" onclick="DeleteDoc(this)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg></button></div>
            </th>
        </tr>
        `
        index += 1;
    }
}

function editCategory(e) {
    catBtn.classList.add("d-none")
    uptBtn.classList.remove("d-none")
    selectedItem = e
    const row = e.closest("tr")
    const categoryName = row ? row.children[1].innerText : ""
    catName.value = categoryName
    catName.focus()
}

async function updateCategory() {
    if (!selectedItem) return;
    const categoryRef = doc(db, "Category", selectedItem.id);
    await updateDoc(categoryRef, {
        categoryName: catName.value.trim()
    })
    .then(() => {
        showPopup("Category updated successfully", "success");
        getAllCategory()
        catBtn.classList.remove("d-none")
        uptBtn.classList.add("d-none")
        catName.value = ""
        selectedItem = null
    })
}

async function DeleteDoc(e) {
    const row = e.closest("tr")
    const catLabel = row && row.children[1] ? row.children[1].innerText.trim() : "this category"
    const ok = await showConfirmPopup(`Are you sure you want to delete "${catLabel}"?`, "Delete Category");
    if (!ok) return;
    const categoryReg = doc(db, "Category", e.id)
    await deleteDoc(categoryReg)
    .then(() => {
        showPopup("Category deleted successfully", "success");
        if (row) row.remove()
        getAllCategory()
    })
    .catch((err) => {
        console.log(err)
    })
}

window.DeleteDoc = DeleteDoc
window.editCategory = editCategory

getAllCategory()
