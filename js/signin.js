import { auth } from "./firebase.js";

import {
    signInWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
    sendPasswordResetEmail,
    setPersistence,
    browserLocalPersistence,
    browserSessionPersistence,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.1.0/firebase-auth.js";

import { ensureUserProfile } from "./user-profile.js";


// --------------------------------------------------
// ELEMENTS
// --------------------------------------------------

const signinForm = document.getElementById("signinForm");

const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

const rememberMe = document.getElementById("rememberMe");

const signinBtn = document.getElementById("signinBtn");
const googleBtn = document.getElementById("googleBtn");

const forgotPasswordBtn = document.getElementById("forgotPasswordBtn");

const message = document.getElementById("message");


// --------------------------------------------------
// WHERE TO GO AFTER SIGNING IN
// --------------------------------------------------
// Pages send visitors here with ?next=scheme-builder.html (and so on), so signing in
// brings them back to what they were doing. Only plain page names on this site are
// accepted, so a crafted link cannot send anyone to another website.
// With no valid ?next=, the visitor goes to their dashboard.

function nextPage() {

    const wanted = new URLSearchParams(location.search).get("next") || "";

    const ok =
        /^[a-z0-9-]+\.html([?#][\w=&%.-]*)?$/i.test(wanted) &&
        !/^(signin|signup)\.html/i.test(wanted);

    return ok ? wanted : "dashboard.html";

}

// Keep ?next= when the visitor switches to the sign-up page.
document.querySelectorAll('a[href="signup.html"]').forEach(link => {

    link.href = "signup.html" + location.search;

});


// --------------------------------------------------
// ALREADY SIGNED IN? SKIP THE FORM
// --------------------------------------------------

let working = false;
let firstCheck = true;

onAuthStateChanged(auth, (user) => {

    // Only the very first answer matters (the state when the page opened).
    if (!firstCheck) return;

    firstCheck = false;

    if (user && !working) {

        window.location.replace(nextPage());

    }

});


// --------------------------------------------------
// MESSAGE HANDLING
// --------------------------------------------------

function showMessage(text, type = "error") {

    message.textContent = text;

    message.className = `message ${type}`;

}


function setLoading(loading) {

    working = loading;

    signinBtn.disabled = loading;
    googleBtn.disabled = loading;

    signinBtn.innerHTML = loading
        ? "Signing in..."
        : 'Sign in to your account <span>→</span>';

}


// --------------------------------------------------
// AUTHENTICATION PERSISTENCE
// --------------------------------------------------

async function configurePersistence() {

    const persistence = rememberMe.checked
        ? browserLocalPersistence
        : browserSessionPersistence;

    await setPersistence(auth, persistence);

}


// --------------------------------------------------
// PASSWORD VISIBILITY
// --------------------------------------------------

document.querySelectorAll(".password-toggle").forEach(button => {

    button.addEventListener("click", () => {

        const target = document.getElementById(button.dataset.target);

        const visible = target.type === "text";

        target.type = visible ? "password" : "text";

        button.textContent = visible ? "Show" : "Hide";

    });

});


// --------------------------------------------------
// AUTHENTICATION ERROR HANDLING
// --------------------------------------------------

function getAuthError(error) {

    const errors = {

        "auth/invalid-email":
            "Please enter a valid email address.",

        "auth/invalid-credential":
            "Incorrect email or password. Please try again.",

        "auth/user-not-found":
            "No account was found with this email address.",

        "auth/wrong-password":
            "The password you entered is incorrect.",

        "auth/user-disabled":
            "This account has been disabled. Please contact support.",

        "auth/too-many-requests":
            "Too many unsuccessful attempts. Please try again later.",

        "auth/network-request-failed":
            "Network error. Please check your internet connection.",

        "auth/popup-closed-by-user":
            "Google sign-in was cancelled.",

        "auth/popup-blocked":
            "Your browser blocked the Google sign-in popup."

    };

    return errors[error.code] ||
        "Something went wrong. Please try again.";

}


// --------------------------------------------------
// AFTER A SUCCESSFUL SIGN IN
// --------------------------------------------------

async function completeSignIn(user) {

    // Make sure the Firestore account document exists.
    // Existing profiles are preserved by ensureUserProfile().

    await ensureUserProfile(user);

    showMessage("Welcome back! Redirecting...", "success");

    setTimeout(() => {

        window.location.href = nextPage();

    }, 800);

}


// --------------------------------------------------
// EMAIL/PASSWORD SIGN IN
// --------------------------------------------------

signinForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {

        showMessage("Please enter your email and password.");

        return;

    }

    setLoading(true);

    try {

        await configurePersistence();

        showMessage("Verifying your account...", "success");

        const credential = await signInWithEmailAndPassword(
            auth,
            email,
            password
        );

        await completeSignIn(credential.user);

    } catch (error) {

        console.error("Email sign-in error:", error);

        showMessage(getAuthError(error));

    } finally {

        setLoading(false);

    }

});


// --------------------------------------------------
// GOOGLE SIGN IN
// --------------------------------------------------

googleBtn.addEventListener("click", async () => {

    setLoading(true);

    try {

        await configurePersistence();

        showMessage("Connecting to Google...", "success");

        const provider = new GoogleAuthProvider();

        provider.setCustomParameters({
            prompt: "select_account"
        });

        const result = await signInWithPopup(auth, provider);

        await completeSignIn(result.user);

    } catch (error) {

        console.error("Google sign-in error:", error);

        showMessage(getAuthError(error));

    } finally {

        setLoading(false);

    }

});


// --------------------------------------------------
// FORGOT PASSWORD
// --------------------------------------------------

forgotPasswordBtn.addEventListener("click", async () => {

    const email = emailInput.value.trim();

    if (!email) {

        showMessage("Please enter your email address first.");

        emailInput.focus();

        return;

    }

    try {

        forgotPasswordBtn.disabled = true;

        showMessage("Sending password reset instructions...", "success");

        await sendPasswordResetEmail(auth, email);

        showMessage(
            "If an account exists for this email, password reset instructions have been sent. Check your inbox.",
            "success"
        );

    } catch (error) {

        console.error("Password reset error:", error);

        if (error.code === "auth/invalid-email") {

            showMessage("Please enter a valid email address.");

        } else if (error.code === "auth/too-many-requests") {

            showMessage("Too many requests. Please try again later.");

        } else {

            showMessage("We couldn't send the reset email. Please try again.");

        }

    } finally {

        forgotPasswordBtn.disabled = false;

    }

});