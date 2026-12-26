import { showPopup, getFriendlyError } from "./toast.js";
import { firebaseConfig } from './firebase_config.js';
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import {
    getAuth,
    sendPasswordResetEmail
}
    from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";

const app = (getApps().find(a => a.name === "user-app") || initializeApp(firebaseConfig, "user-app"))
const auth = getAuth(app)

const link = document.getElementById("link")
const email = document.getElementById("email")

link.addEventListener("click", async () => {
    const val = (email.value || "").trim();
    if (!val) {
        showPopup("Please enter your email address.", "error");
        return;
    }
    try {
        await sendPasswordResetEmail(auth, val);
        showPopup("Password reset link sent if an account exists with this email.", "success");
    } catch (e) {
        console.log(e);
        showPopup(getFriendlyError(e, "Could not send reset link. Please try again."), "error");
    }
});
