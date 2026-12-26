import { firebaseConfig } from './config/firebase_config.js';
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import { getAuth, signOut } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";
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
    if (!color || !/^#[0-9A-Fa-f]{6}$/.test(color)) color = '#1769e0';
    // Keep saved theme colours within the ECOM blue/navy identity.
    const hex = color.slice(1);
    const r = parseInt(hex.slice(0, 2), 16) / 255;
    const g = parseInt(hex.slice(2, 4), 16) / 255;
    const b = parseInt(hex.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
    let hue = 0;
    if (delta) {
        if (max === r) hue = 60 * (((g - b) / delta) % 6);
        else if (max === g) hue = 60 * ((b - r) / delta + 2);
        else hue = 60 * ((r - g) / delta + 4);
    }
    if (hue < 0) hue += 360;
    if (hue >= 245 && hue <= 350) color = '#1769e0';
    document.documentElement.style.setProperty('--primary', color);
    document.documentElement.style.setProperty('--primary-hover', darkenColor(color, 0.85));

    if (color.toLowerCase() === '#2c3e5c' || color.toLowerCase() === '#0284c7' || color.toLowerCase() === '#1769e0') {
        document.documentElement.style.setProperty('--header-bg', '#2c3e5c');
        document.documentElement.style.setProperty('--sidebar-bg', '#33495c');
        document.documentElement.style.setProperty('--sidebar-hover', '#2c3e50');
    } else {
        document.documentElement.style.setProperty('--header-bg', darkenColor(color, 0.30));
        document.documentElement.style.setProperty('--sidebar-bg', darkenColor(color, 0.22));
        document.documentElement.style.setProperty('--sidebar-hover', darkenColor(color, 0.34));
    }
    return color;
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

async function adminLogout() {
    try {
        const app = (getApps().find(a => a.name === "admin-app") || initializeApp(firebaseConfig, "admin-app"));
        await signOut(getAuth(app));
    } catch (e) {
        console.warn("Admin sign-out warning:", e);
    }
    window.location.replace("login.html");
}
window.adminLogout = adminLogout;

async function toggleThemeMode() {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    localStorage.setItem('adminThemeMode', next);
    applyThemeMode(next);
    showPopup(`Switched to ${next} mode`, "info");

    try {
        const app = (getApps().find(a => a.name === "admin-app") || initializeApp(firebaseConfig, "admin-app"));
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

        const positionDropdown = () => {
            if (!dropdown.classList.contains('show')) return;
            const rect = img.getBoundingClientRect();
            const width = dropdown.offsetWidth || 232;
            const height = dropdown.offsetHeight || 150;
            const left = Math.max(12, Math.min(window.innerWidth - width - 12, rect.right - width));
            let top = rect.bottom + 10;
            if (top + height > window.innerHeight - 12) top = Math.max(12, rect.top - height - 10);
            dropdown.style.position = 'fixed';
            dropdown.style.left = left + 'px';
            dropdown.style.right = 'auto';
            dropdown.style.top = top + 'px';
        };
        img.addEventListener('click', (e) => {
            e.stopPropagation();
            dropdown.classList.toggle('show');
            requestAnimationFrame(positionDropdown);
        });
        window.addEventListener('resize', positionDropdown);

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

const cachedColor = localStorage.getItem('adminThemeColor') || '#1769e0';
const cachedMode = localStorage.getItem('adminThemeMode') || 'light';
applyThemeColor(cachedColor);
applyThemeMode(cachedMode);

document.addEventListener('DOMContentLoaded', () => {
    initHeaderDropdown();
});

async function syncThemeFromFirebase() {
    try {
        const app = (getApps().find(a => a.name === "admin-app") || initializeApp(firebaseConfig, "admin-app"));
        const db = getFirestore(app);
        const snap = await getDoc(doc(db, "Settings", "general"));
        if (snap.exists()) {
            const d = snap.data();
            if (d.websiteColor) {
                const safeColor = applyThemeColor(d.websiteColor) || '#1769e0';
                localStorage.setItem('adminThemeColor', safeColor);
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


function getFriendlyError(error, fallback = "Something went wrong. Please try again.") {
    const code = error && typeof error === "object" ? (error.code || "") : "";
    const msg = typeof error === "string" ? error : (error && error.message ? String(error.message) : "");
    const map = {
        "auth/invalid-credential": "Invalid admin email or password.",
        "auth/wrong-password": "Incorrect password. Please try again.",
        "auth/user-not-found": "No admin account found with this email.",
        "auth/invalid-email": "Please enter a valid email address.",
        "auth/missing-password": "Please enter your password.",
        "auth/missing-email": "Please enter your email address.",
        "auth/too-many-requests": "Too many failed attempts. Please wait a few minutes and try again.",
        "auth/network-request-failed": "Network error. Please check your internet connection and try again.",
        "auth/user-disabled": "This account has been disabled.",
        "permission-denied": "You do not have permission to perform this action.",
        "unavailable": "Service is temporarily unavailable. Please try again shortly.",
        "not-found": "The requested record could not be found.",
        "deadline-exceeded": "Request timed out. Please try again."
    };
    if (code && map[code]) return map[code];
    for (const key in map) {
        if (msg.includes(key)) return map[key];
    }
    if (msg && !/firebase|auth\/|firestore|error \(/i.test(msg)) {
        return msg;
    }
    return fallback;
}
window.getFriendlyError = getFriendlyError;

export { applyThemeColor, applyThemeMode, showPopup, getFriendlyError };

export function showConfirmPopup(message, title = "Confirm Delete") {
    return new Promise((resolve) => {
        const existing = document.getElementById("ecomConfirmOverlay");
        if (existing) existing.remove();

        const overlay = document.createElement("div");
        overlay.id = "ecomConfirmOverlay";
        overlay.className = "ecom-confirm-overlay";
        overlay.innerHTML = `
            <div class="ecom-confirm-box" role="alertdialog" aria-modal="true" aria-labelledby="ecomConfirmTitle">
                <div class="ecom-confirm-icon" aria-hidden="true">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                </div>
                <h3 id="ecomConfirmTitle" class="ecom-confirm-title">${title}</h3>
                <p class="ecom-confirm-msg">${message}</p>
                <div class="ecom-confirm-actions">
                    <button type="button" class="ecom-confirm-btn ecom-confirm-cancel" data-action="cancel">Cancel</button>
                    <button type="button" class="ecom-confirm-btn ecom-confirm-ok" data-action="ok">Delete</button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);
        requestAnimationFrame(() => overlay.classList.add("is-open"));

        const close = (result) => {
            overlay.classList.remove("is-open");
            document.removeEventListener("keydown", onKey);
            setTimeout(() => overlay.remove(), 180);
            resolve(result);
        };
        const onKey = (e) => {
            if (e.key === "Escape") close(false);
        };
        document.addEventListener("keydown", onKey);
        overlay.addEventListener("click", (e) => {
            if (e.target === overlay || e.target.closest("[data-action='cancel']")) close(false);
            else if (e.target.closest("[data-action='ok']")) close(true);
        });
    });
}
window.showConfirmPopup = showConfirmPopup;
