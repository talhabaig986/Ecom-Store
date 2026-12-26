import { firebaseConfig } from './config/firebase_config.js';
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";
import { getFriendlyError } from "./theme.js";
const auth = getAuth((getApps().find(a => a.name === "admin-app") || initializeApp(firebaseConfig, "admin-app")));
const $ = (id) => document.getElementById(id);
$("form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("email").value.trim(), pass = $("password").value;
    $("btn").disabled = true; $("msg").textContent = "";
    try {
        try { await signInWithEmailAndPassword(auth, email, pass); }
        catch (err) {
            const canBootstrap = err.code === "auth/user-not-found" || err.code === "auth/invalid-credential";
            if (!canBootstrap || email !== "admin@ecomstore.com" || pass !== "Admin@12345") throw err;
            await createUserWithEmailAndPassword(auth, email, pass);
        }
        if (auth.currentUser.email !== "admin@ecomstore.com") throw new Error("Access denied. Please use an authorized admin account.");
        location.replace("index.html");
    } catch (err) {
        $("msg").textContent = getFriendlyError(err, "Invalid email or password. Please try again.");
        $("btn").disabled = false;
    }
});
