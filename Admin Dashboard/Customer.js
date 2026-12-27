import { showPopup } from "./theme.js";
import { firebaseConfig } from './config/firebase_config.js'
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import { getFirestore, collection, getDocs, doc, updateDoc } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js";

const app = (getApps().find(a => a.name === "admin-app") || initializeApp(firebaseConfig, "admin-app"))
const db = getFirestore(app)

let userTable = document.getElementById("userTable")
let loading = document.getElementById("loading")

async function toggleUserStatus(userDocId, currentDisabled) {
    try {
        await updateDoc(doc(db, "users", userDocId), {
            disabled: !currentDisabled
        });
        showPopup(currentDisabled ? "User enabled successfully" : "User disabled successfully", "success");
        getAllCustomer();
    } catch (error) {
        console.error("Error updating user status:", error);
        showPopup("Failed to update user status", "error");
    }
}
window.toggleUserStatus = toggleUserStatus;

async function getAllCustomer() {
    userTable.innerHTML = `
        <tr>
            <th>S.No</th>
            <th>Customer Pic</th>
            <th>Customer Email</th>
            <th>Customer Name</th>
            <th>Customer Contact</th>
            <th>Status</th>
            <th>Action</th>
        </tr>
        <tr id="loading">
            <td colspan="7" style="text-align: center;">
                <div class="ecom-skel-table"><div class="ecom-skel ecom-skel-row"></div><div class="ecom-skel ecom-skel-row w-75"></div><div class="ecom-skel ecom-skel-row"></div><div class="ecom-skel ecom-skel-row w-55"></div></div>
            </td>
        </tr>
    `;

    const userRef = collection(db, "users")
    const data = await getDocs(userRef)
    const loadingRow = document.getElementById("loading");
    if (loadingRow) loadingRow.remove();
    if (loading) loading.style.display = "none"

    if (data.docs.length === 0) {
        userTable.innerHTML += `<tr><td colspan="7" style="text-align:center;">No data found</td></tr>`;
        return;
    }
    data.docs.forEach((userDoc, index) => {
        const user = userDoc.data()
        const isDisabled = Boolean(user.disabled)
        const statusBadge = isDisabled
            ? `<span class="status-badge status-disabled">Disabled</span>`
            : `<span class="status-badge status-active">Active</span>`
        const actionBtn = isDisabled
            ? `<button class="icon-btn icon-btn-enable" title="Enable User" aria-label="Enable User" onclick="toggleUserStatus('${userDoc.id}', true)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg></button>`
            : `<button class="icon-btn icon-btn-disable" title="Disable User" aria-label="Disable User" onclick="toggleUserStatus('${userDoc.id}', false)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg></button>`

        const picCell = !user.imageUrl
            ? `No Photo`
            : `<img src="${user.imageUrl}" class="profile" alt="${user.name || 'Customer'}"/>`

        const contactText = (user.contactNo && String(user.contactNo).trim())
            ? user.contactNo
            : `<span style="color:#64748b;font-style:italic;">No Contact</span>`

        userTable.innerHTML += `
            <tr>
                <th>${index + 1}</th>
                <th>${picCell}</th>
                <th>${user.email || ""}</th>
                <th>${user.name || ""}</th>
                <th>${contactText}</th>
                <th>${statusBadge}</th>
                <th>${actionBtn}</th>
            </tr>
        `
    })
}
getAllCustomer()
