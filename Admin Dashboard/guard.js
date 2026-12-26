import { firebaseConfig } from './config/firebase_config.js';
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";

const app = (getApps().find(a => a.name === "admin-app") || initializeApp(firebaseConfig, "admin-app"));
const auth = getAuth(app);

onAuthStateChanged(auth, (user) => {
    if (user && user.email === "admin@ecomstore.com") {
        document.documentElement.style.visibility = "visible";
    } else {
        location.replace("login.html");
    }
});
