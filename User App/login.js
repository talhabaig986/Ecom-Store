import { showPopup } from "./toast.js";
import { firebaseConfig } from './firebase_config.js';
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import {
    getAuth,
    signInWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
    sendEmailVerification,
    signOut
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";
import { getFirestore, collection, query, where, getDocs, doc, getDoc, setDoc }
    from "https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const dbRef = collection(db, "users");

const signin = document.getElementById("signin");
const email = document.getElementById("email");
const password = document.getElementById("password");
const google = document.getElementById("google");

google.addEventListener("click", async function () {
    const provider = new GoogleAuthProvider();
    try {
        const result = await signInWithPopup(auth, provider);
        const user = result.user;
        const userDocRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userDocRef);

        if (userSnap.exists() && userSnap.data().disabled === true) {
            await signOut(auth);
            showPopup("Your account has been disabled by Admin", "error");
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

        localStorage.setItem("userLogin", true);
        localStorage.setItem("userId", user.uid);
        localStorage.setItem("customerEmail", user.email || "");
        location.replace("home.html");
    } catch (e) {
        console.log(e);
        showPopup(e.message || "Google sign-in failed", "error");
    }
});

signin.addEventListener("click", async function () {
    await signInWithEmailAndPassword(auth, email.value, password.value)
        .then(async (user) => {
            if (user.user.emailVerified == false) {
                showPopup("Please verify your email first", "info");
                await sendEmailVerification(user.user);
            } else {
                const q = query(dbRef, where("email", "==", email.value));
                const querySnapshot = await getDocs(q);
                if (!querySnapshot.empty && querySnapshot.docs[0].data().disabled === true) {
                    await signOut(auth);
                    showPopup("Your account has been disabled by Admin", "error");
                    return;
                }
                localStorage.setItem("userLogin", true);
                localStorage.setItem("userId", user.user.uid);
                localStorage.setItem("customerEmail", email.value || "");
                location.replace("home.html");
            }
        })
        .catch((e) => {
            console.log(e);
            showPopup(e.message || "Login failed", "error");
        });
});

function checkLoginStatus() {
    var userLoginStatus = localStorage.getItem("userLogin");
    if (userLoginStatus == "true") {
        window.location.replace("home.html");
    }
}
checkLoginStatus();
