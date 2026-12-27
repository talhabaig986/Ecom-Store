import { showPopup, getFriendlyError } from "./toast.js";
import { firebaseConfig } from './firebase_config.js';
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, sendEmailVerification, onAuthStateChanged, updateProfile, signOut } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";
import { getFirestore, doc, setDoc } from 'https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js';

const app = (getApps().find(a => a.name === "user-app") || initializeApp(firebaseConfig, "user-app"));
const auth = getAuth(app);
const db = getFirestore(app);

const signup = document.getElementById("signup");
const email = document.getElementById("email");
const password = document.getElementById("password");
const name = document.getElementById("name");
const contactNo = document.getElementById("contactNo");

const imageUploadVIEW = document.getElementById("imageUpload");
const imageView = document.getElementById("imageView");

let image = null;
let isSigningUp = false;

const cloudName = "g38t8vue";
const bucket = "StorageBucket";

imageUploadVIEW.addEventListener("change", function (e) {
    const file = e.target.files[0];
    if (!file) {
        image = null;
        return;
    }
    image = file;
    const objectUrl = URL.createObjectURL(image);
    imageView.src = objectUrl;
    imageView.style.borderRadius = "50%";
    imageView.style.width = "100px";
    imageView.style.height = "100px";
});

async function imageUpload() {
    const formData = new FormData();
    formData.append("file", image);
    formData.append("upload_preset", bucket);

    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: "POST",
        body: formData
    });
    const data = await response.json();
    if (!response.ok || !data.secure_url) {
        throw new Error(data.error?.message || "Profile picture upload failed. Please try again.");
    }
    return data.secure_url;
}

signup.addEventListener("click", async function (e) {
    e.preventDefault();

    const fullName = (name.value || "").trim();
    const userEmail = (email.value || "").trim();
    const userPass = password.value || "";
    const phone = (contactNo.value || "").trim();

    if (!fullName) {
        showPopup("Please enter your full name.", "error");
        return;
    }
    if (!userEmail) {
        showPopup("Please enter your email address.", "error");
        return;
    }
    if (!phone) {
        showPopup("Please enter your contact number.", "error");
        return;
    }
    if (!userPass) {
        showPopup("Please enter your password.", "error");
        return;
    }
    if (userPass.length < 6) {
        showPopup("Password must be at least 6 characters.", "error");
        return;
    }
    if (!image) {
        showPopup("Please select a profile picture.", "error");
        return;
    }

    isSigningUp = true;
    const oldText = signup.textContent;
    signup.disabled = true;
    signup.textContent = "Creating account...";

    try {
        const imgUp = await imageUpload();
        const userget = await createUserWithEmailAndPassword(auth, userEmail, userPass);

        await updateProfile(userget.user, {
            displayName: fullName,
            photoURL: imgUp
        });

        await setDoc(doc(db, "users", userget.user.uid), {
            email: userEmail,
            name: fullName,
            contactNo: phone,
            imageUrl: imgUp
        });

        await sendEmailVerification(userget.user);
        await signOut(auth);

        showPopup("Account created! Verification email sent.", "success");
        setTimeout(() => { window.location.href = "./login.html"; }, 1200);
    } catch (err) {
        console.log(err);
        showPopup(getFriendlyError(err, "Could not create your account. Please check your details and try again."), "error");
        signup.disabled = false;
        signup.textContent = oldText;
        isSigningUp = false;
    }
});

function checkLoginStatus() {
    onAuthStateChanged(auth, (user) => {
        if (isSigningUp) return;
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
