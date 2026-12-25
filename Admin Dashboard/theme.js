import { firebaseConfig } from './config/firebase_config.js';
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import { getFirestore, doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js";

function showPopup(message, type = "info") {
    let container = document.querySelector(".popup-toast-container");
    if (!container) {
        container = document.createElement("div");
        container.className = "popup-toast-container";
        document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    toast.className = `popup-toast ${type}`;
    const icon = type === "success" ? "✓" : type === "error" ? "✕" : "ℹ";
    toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transition = "opacity 0.25s ease";
        setTimeout(() => toast.remove(), 260);
    }, 3000);
}
window.showPopup = showPopup;

function darkenColor(hex, factor) {
    const clean = hex.replace('#', '');
    const r = Math.max(0, Math.min(255, Math.floor(parseInt(clean.substring(0, 2), 16) * factor)));
    const g = Math.max(0, Math.min(255, Math.floor(parseInt(clean.substring(2, 4), 16) * factor)));
    const b = Math.max(0, Math.min(255, Math.floor(parseInt(clean.substring(4, 6), 16) * factor)));
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function applyThemeColor(color) {
    if (!color || !/^#[0-9A-Fa-f]{6}$/.test(color)) return;
    document.documentElement.style.setProperty('--primary', color);
    document.documentElement.style.setProperty('--primary-hover', darkenColor(color, 0.85));

    if (color.toLowerCase() === '#2c3e5c' || color.toLowerCase() === '#0284c7') {
        document.documentElement.style.setProperty('--header-bg', '#2c3e5c');
        document.documentElement.style.setProperty('--sidebar-bg', '#33495c');
        document.documentElement.style.setProperty('--sidebar-hover', '#2c3e50');
    } else {
        document.documentElement.style.setProperty('--header-bg', darkenColor(color, 0.30));
        document.documentElement.style.setProperty('--sidebar-bg', darkenColor(color, 0.22));
        document.documentElement.style.setProperty('--sidebar-hover', darkenColor(color, 0.34));
    }
}

function applyThemeMode(mode) {
    const validMode = mode === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', validMode);
    const toggleBtn = document.getElementById('avatarThemeToggle');
    if (toggleBtn) {
        toggleBtn.innerText = validMode === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode';
    }
    const modeSelect = document.getElementById('themeMode');
    if (modeSelect) {
        modeSelect.value = validMode;
    }
}

function adminLogout() {
    localStorage.removeItem("adminLogin");
    showPopup("Logged out successfully", "info");
    setTimeout(() => {
        window.location.href = "../index.html";
    }, 600);
}
window.adminLogout = adminLogout;

async function toggleThemeMode() {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    localStorage.setItem('adminThemeMode', next);
    applyThemeMode(next);
    showPopup(`Switched to ${next} mode`, "info");

    try {
        const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
        const db = getFirestore(app);
        await setDoc(doc(db, "Settings", "general"), { themeMode: next }, { merge: true });
    } catch (e) {
        console.warn("Theme mode sync skipped:", e);
    }
}
window.toggleThemeMode = toggleThemeMode;

function initHeaderDropdown(adminNameText = "Admin", adminEmailText = "admin@store.com") {
    const avatarBox = document.querySelector('.header .avatar');
    if (!avatarBox) return;

    const img = avatarBox.querySelector('img');
    if (!img) return;

    let dropdown = avatarBox.querySelector('.avatar-dropdown');
    if (!dropdown) {
        dropdown = document.createElement('div');
        dropdown.className = 'avatar-dropdown';
        const currentMode = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        dropdown.innerHTML = `
            <div class="avatar-dropdown-header">
                <strong id="dropdownAdminName">${adminNameText}</strong>
                <span id="dropdownAdminEmail">${adminEmailText}</span>
            </div>
            <a href="./setting.html" class="avatar-dropdown-item">⚙️ Settings</a>
            <button type="button" id="avatarThemeToggle" class="avatar-dropdown-item" onclick="toggleThemeMode()">
                ${currentMode === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode'}
            </button>
            <button type="button" class="avatar-dropdown-item logout-item" onclick="adminLogout()">🚪 Logout</button>
        `;
        avatarBox.appendChild(dropdown);

        img.addEventListener('click', (e) => {
            e.stopPropagation();
            dropdown.classList.toggle('show');
        });

        document.addEventListener('click', (e) => {
            if (!avatarBox.contains(e.target)) {
                dropdown.classList.remove('show');
            }
        });
    } else {
        const nEl = document.getElementById('dropdownAdminName');
        const eEl = document.getElementById('dropdownAdminEmail');
        if (nEl) nEl.innerText = adminNameText;
        if (eEl) eEl.innerText = adminEmailText;
    }

    const sidebarLinks = document.querySelectorAll('.sidebar a');
    sidebarLinks.forEach((a) => {
        if (a.textContent.toLowerCase().includes('logout')) {
            a.addEventListener('click', (e) => {
                e.preventDefault();
                adminLogout();
            });
        }
    });
}

const cachedColor = localStorage.getItem('adminThemeColor') || '#2c3e5c';
const cachedMode = localStorage.getItem('adminThemeMode') || 'light';
applyThemeColor(cachedColor);
applyThemeMode(cachedMode);

document.addEventListener('DOMContentLoaded', () => {
    initHeaderDropdown();
});

async function syncThemeFromFirebase() {
    try {
        const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
        const db = getFirestore(app);
        const snap = await getDoc(doc(db, "Settings", "general"));
        if (snap.exists()) {
            const d = snap.data();
            if (d.websiteColor) {
                localStorage.setItem('adminThemeColor', d.websiteColor);
                applyThemeColor(d.websiteColor);
            }
            if (d.themeMode) {
                localStorage.setItem('adminThemeMode', d.themeMode);
                applyThemeMode(d.themeMode);
            }
            initHeaderDropdown(d.adminName || "Admin", d.adminEmail || "admin@store.com");
        }
    } catch (e) {
        console.warn("Theme sync skipped:", e);
    }
}

syncThemeFromFirebase();

export { applyThemeColor, applyThemeMode, showPopup };
