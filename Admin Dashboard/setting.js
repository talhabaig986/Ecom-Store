import { firebaseConfig } from './config/firebase_config.js';
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js";
import { applyThemeColor, applyThemeMode, showPopup } from './theme.js';

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const db = getFirestore(app);

const adminName = document.getElementById("adminName");
const adminEmail = document.getElementById("adminEmail");
const adminPhone = document.getElementById("adminPhone");
const adminLocation = document.getElementById("adminLocation");
const websiteColor = document.getElementById("websiteColor");
const themeMode = document.getElementById("themeMode");
const websiteUrl = document.getElementById("websiteUrl");
const websiteDesc = document.getElementById("websiteDesc");
const websiteOwner = document.getElementById("websiteOwner");
const notifEmail = document.getElementById("notifEmail");
const notifSms = document.getElementById("notifSms");
const notifSystem = document.getElementById("notifSystem");
const privacyPolicy = document.getElementById("privacyPolicy");
const termsConditions = document.getElementById("termsConditions");
const saveSettingsBtn = document.getElementById("saveSettingsBtn");

// Live preview when picking color or mode
websiteColor.addEventListener("input", (e) => {
    applyThemeColor(e.target.value);
});

themeMode.addEventListener("change", (e) => {
    applyThemeMode(e.target.value);
});

async function loadSettings() {
    try {
        const snap = await getDoc(doc(db, "Settings", "general"));
        if (snap.exists()) {
            const d = snap.data();
            adminName.value = d.adminName || "";
            adminEmail.value = d.adminEmail || "";
            adminPhone.value = d.adminPhone || "";
            adminLocation.value = d.adminLocation || "";
            if (d.websiteColor) {
                websiteColor.value = d.websiteColor;
                applyThemeColor(d.websiteColor);
            }
            if (d.themeMode) {
                themeMode.value = d.themeMode;
                applyThemeMode(d.themeMode);
            }
            websiteUrl.value = d.websiteUrl || "";
            websiteDesc.value = d.websiteDesc || "";
            websiteOwner.value = d.websiteOwner || "";
            notifEmail.checked = Boolean(d.notifEmail);
            notifSms.checked = Boolean(d.notifSms);
            notifSystem.checked = Boolean(d.notifSystem);
            privacyPolicy.value = d.privacyPolicy || "";
            termsConditions.value = d.termsConditions || "";
        }
    } catch (error) {
        console.error("Error loading settings:", error);
    }
}

async function saveSettings() {
    const originalText = saveSettingsBtn.innerText;
    saveSettingsBtn.disabled = true;
    saveSettingsBtn.innerText = "Saving...";

    try {
        const payload = {
            adminName: adminName.value.trim(),
            adminEmail: adminEmail.value.trim(),
            adminPhone: adminPhone.value.trim(),
            adminLocation: adminLocation.value.trim(),
            websiteColor: websiteColor.value,
            themeMode: themeMode.value,
            websiteUrl: websiteUrl.value.trim(),
            websiteDesc: websiteDesc.value.trim(),
            websiteOwner: websiteOwner.value.trim(),
            notifEmail: notifEmail.checked,
            notifSms: notifSms.checked,
            notifSystem: notifSystem.checked,
            privacyPolicy: privacyPolicy.value.trim(),
            termsConditions: termsConditions.value.trim(),
            updatedAt: serverTimestamp()
        };

        await setDoc(doc(db, "Settings", "general"), payload, { merge: true });
        localStorage.setItem("adminThemeColor", payload.websiteColor);
        localStorage.setItem("adminThemeMode", payload.themeMode);
        applyThemeColor(payload.websiteColor);
        applyThemeMode(payload.themeMode);
        showPopup("Settings saved successfully", "success");
    } catch (error) {
        console.error("Error saving settings:", error);
        showPopup("Failed to save settings", "error");
    } finally {
        saveSettingsBtn.disabled = false;
        saveSettingsBtn.innerText = originalText;
    }
}

window.saveSettings = saveSettings;
loadSettings();
