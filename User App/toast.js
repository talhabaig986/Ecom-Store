export function getFriendlyError(error, fallback = "Something went wrong. Please try again.") {
    const code = error && typeof error === "object" ? (error.code || "") : "";
    const msg = typeof error === "string" ? error : (error && error.message ? String(error.message) : "");

    const map = {
        "auth/invalid-credential": "Invalid email or password. Please check and try again.",
        "auth/wrong-password": "Incorrect password. Please try again.",
        "auth/user-not-found": "No account found with this email address.",
        "auth/invalid-email": "Please enter a valid email address.",
        "auth/missing-password": "Please enter your password.",
        "auth/missing-email": "Please enter your email address.",
        "auth/email-already-in-use": "An account with this email already exists. Please sign in instead.",
        "auth/weak-password": "Password is too weak. Please use at least 6 characters.",
        "auth/too-many-requests": "Too many failed attempts. Please wait a few minutes and try again.",
        "auth/network-request-failed": "Network error. Please check your internet connection and try again.",
        "auth/user-disabled": "Your account has been disabled by Admin.",
        "auth/popup-closed-by-user": "Sign-in window was closed before completing login.",
        "auth/cancelled-popup-request": "Sign-in was cancelled. Please try again.",
        "auth/popup-blocked": "Sign-in popup was blocked by your browser. Please allow popups and try again.",
        "auth/account-exists-with-different-credential": "This email is already linked with another sign-in method.",
        "auth/operation-not-allowed": "This sign-in method is currently unavailable.",
        "auth/requires-recent-login": "Please sign in again to continue.",
        "auth/expired-action-code": "This link has expired. Please request a new one.",
        "auth/invalid-action-code": "This link is invalid or has already been used.",
        "permission-denied": "You do not have permission to perform this action.",
        "unavailable": "Service is temporarily unavailable. Please try again shortly.",
        "not-found": "The requested item could not be found.",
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

export function showPopup(message, type = "info") {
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
    }, 2800);
}
window.showPopup = showPopup;

function ensureAuthModalStyles() {
    if (document.getElementById("ecom-auth-modal-styles")) return;
    const style = document.createElement("style");
    style.id = "ecom-auth-modal-styles";
    style.textContent = `
        .ecom-auth-backdrop {
            position: fixed;
            inset: 0;
            z-index: 99999;
            background: rgba(16, 36, 58, 0.56);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 16px;
            opacity: 0;
            transition: opacity 0.2s ease;
        }
        .ecom-auth-backdrop.open { opacity: 1; }
        .ecom-auth-dialog {
            width: min(420px, 100%);
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 18px;
            padding: 28px 24px 24px;
            box-shadow: 0 24px 60px rgba(16, 36, 58, 0.24);
            text-align: center;
            position: relative;
            font-family: 'DM Sans', 'Inter', system-ui, -apple-system, sans-serif;
            transform: translate3d(0, 14px, 0) scale(0.96);
            transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .ecom-auth-backdrop.open .ecom-auth-dialog {
            transform: translate3d(0, 0, 0) scale(1);
        }
        .ecom-auth-close {
            position: absolute;
            top: 12px;
            right: 12px;
            width: 32px;
            height: 32px;
            border: none;
            border-radius: 8px;
            background: #f1f5f9;
            color: #475569;
            font-size: 18px;
            line-height: 1;
            cursor: pointer;
            transition: background 0.15s ease, color 0.15s ease;
        }
        .ecom-auth-close:hover { background: #e2e8f0; color: #0f172a; }
        .ecom-auth-icon {
            width: 54px;
            height: 54px;
            margin: 0 auto 14px;
            border-radius: 16px;
            background: linear-gradient(145deg, #1769e0, #0ea5e9);
            color: #ffffff;
            display: grid;
            place-items: center;
            box-shadow: 0 12px 24px rgba(23, 105, 224, 0.28);
        }
        .ecom-auth-title {
            margin: 0 0 8px;
            font-family: 'Manrope', 'DM Sans', system-ui, sans-serif;
            font-size: 21px;
            font-weight: 800;
            color: #10243a;
            letter-spacing: -0.4px;
        }
        .ecom-auth-text {
            margin: 0 0 22px;
            font-size: 14px;
            line-height: 1.55;
            color: #64748b;
        }
        .ecom-auth-actions {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 10px;
            margin-bottom: 12px;
        }
        .ecom-auth-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            height: 44px;
            border-radius: 10px;
            font-size: 14px;
            font-weight: 700;
            text-decoration: none;
            cursor: pointer;
            border: 1px solid transparent;
            transition: transform 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
        }
        .ecom-auth-btn:hover { transform: translateY(-1px); }
        .ecom-auth-btn-primary {
            background: #1769e0;
            color: #ffffff !important;
            box-shadow: 0 8px 18px rgba(23, 105, 224, 0.25);
        }
        .ecom-auth-btn-primary:hover { background: #1459be; }
        .ecom-auth-btn-secondary {
            background: #f1f5f9;
            color: #10243a !important;
            border-color: #cbd5e1;
        }
        .ecom-auth-btn-secondary:hover { background: #e2e8f0; }
        .ecom-auth-guest {
            background: none;
            border: none;
            color: #64748b;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            padding: 6px 10px;
        }
        .ecom-auth-guest:hover { color: #10243a; text-decoration: underline; }
        @media (max-width: 420px) {
            .ecom-auth-actions { grid-template-columns: 1fr; }
        }
    `;
    document.head.appendChild(style);
}

export function showAuthPromptModal({
    title = "Sign in to continue",
    message = "Create an account or sign in to add items to your cart and place orders."
} = {}) {
    ensureAuthModalStyles();
    const existing = document.getElementById("ecom-auth-prompt-backdrop");
    if (existing) existing.remove();

    const backdrop = document.createElement("div");
    backdrop.id = "ecom-auth-prompt-backdrop";
    backdrop.className = "ecom-auth-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.innerHTML = `
        <div class="ecom-auth-dialog">
            <button type="button" class="ecom-auth-close" aria-label="Close">&times;</button>
            <div class="ecom-auth-icon" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="9" cy="21" r="1"/><circle cx="19" cy="21" r="1"/>
                    <path d="M1 2h3l2.7 13.2a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L22 7H5"/>
                </svg>
            </div>
            <h3 class="ecom-auth-title">${title}</h3>
            <p class="ecom-auth-text">${message}</p>
            <div class="ecom-auth-actions">
                <a href="./login.html" class="ecom-auth-btn ecom-auth-btn-primary">Sign In</a>
                <a href="./index.html" class="ecom-auth-btn ecom-auth-btn-secondary">Register</a>
            </div>
            <button type="button" class="ecom-auth-guest">Continue browsing</button>
        </div>
    `;

    const closeModal = () => {
        backdrop.classList.remove("open");
        document.removeEventListener("keydown", onEsc);
        setTimeout(() => backdrop.remove(), 200);
    };
    const onEsc = (e) => {
        if (e.key === "Escape") closeModal();
    };

    backdrop.querySelector(".ecom-auth-close").addEventListener("click", closeModal);
    backdrop.querySelector(".ecom-auth-guest").addEventListener("click", closeModal);
    backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeModal();
    });
    document.addEventListener("keydown", onEsc);

    document.body.appendChild(backdrop);
    requestAnimationFrame(() => backdrop.classList.add("open"));
}
window.showAuthPromptModal = showAuthPromptModal;
