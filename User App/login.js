import { showPopup, getFriendlyError } from "./toast.js";
import { firebaseConfig } from './firebase_config.js';
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import {
    getAuth,
    signInWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
    sendEmailVerification,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";
import { getFirestore, collection, query, where, getDocs, doc, getDoc, setDoc }
    from "https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js";

const app = (getApps().find(a => a.name === "user-app") || initializeApp(firebaseConfig, "user-app"));
const auth = getAuth(app);
const db = getFirestore(app);
const dbRef = collection(db, "users");

const signin = document.getElementById("signin");
const email = document.getElementById("email");
const password = document.getElementById("password");
const google = document.getElementById("google");

let isLoggingIn = false;

google.addEventListener("click", async function () {
    const provider = new GoogleAuthProvider();
    isLoggingIn = true;
    try {
        const result = await signInWithPopup(auth, provider);
        const user = result.user;
        const userDocRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userDocRef);

        if (userSnap.exists() && userSnap.data().disabled === true) {
            await signOut(auth);
            showPopup("Your account has been disabled by Admin", "error");
            isLoggingIn = false;
            return;
        }

        if (!userSnap.exists()) {
            await setDoc(userDocRef, {
                name: user.displayName || "User",
                email: user.email || "",
                imageUrl: user.photoURL || "",
                contactNo: ""
            }, { merge: true });
        }

        localStorage.setItem("userLogin", "true");
        localStorage.setItem("userId", user.uid);
        localStorage.setItem("customerEmail", user.email || "");
        location.replace("home.html");
    } catch (e) {
        console.log(e);
        isLoggingIn = false;
        showPopup(getFriendlyError(e, "Google sign-in failed. Please try again."), "error");
    }
});

signin.addEventListener("click", async function () {
    const userEmail = (email.value || "").trim();
    const userPass = password.value || "";
    if (!userEmail) {
        showPopup("Please enter your email address.", "error");
        return;
    }
    if (!userPass) {
        showPopup("Please enter your password.", "error");
        return;
    }

    isLoggingIn = true;
    try {
        const user = await signInWithEmailAndPassword(auth, userEmail, userPass);
        if (user.user.emailVerified == false) {
            showPopup("Please verify your email first.", "info");
            await sendEmailVerification(user.user);
            await signOut(auth);
            isLoggingIn = false;
            return;
        }

        const q = query(dbRef, where("email", "==", userEmail));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty && querySnapshot.docs[0].data().disabled === true) {
            await signOut(auth);
            showPopup("Your account has been disabled by Admin", "error");
            isLoggingIn = false;
            return;
        }

        localStorage.setItem("userLogin", "true");
        localStorage.setItem("userId", user.user.uid);
        localStorage.setItem("customerEmail", userEmail);
        location.replace("home.html");
    } catch (e) {
        console.log(e);
        isLoggingIn = false;
        showPopup(getFriendlyError(e, "Invalid email or password. Please try again."), "error");
    }
});

function checkLoginStatus() {
    onAuthStateChanged(auth, (user) => {
        if (isLoggingIn) return;
        if (user && user.email !== "admin@ecomstore.com") {
            localStorage.setItem("userLogin", "true");
            localStorage.setItem("userId", user.uid);
            window.location.replace("home.html");
        } else {
            localStorage.removeItem("userLogin");
            localStorage.removeItem("userId");
            localStorage.removeItem("customerName");
            localStorage.removeItem("customerEmail");
        }
    });
}
checkLoginStatus();
