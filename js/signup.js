import { auth } from "./firebase.js";

import {
    createUserWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
    updateProfile,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.1.0/firebase-auth.js";

import { ensureUserProfile } from "./user-profile.js";


// --------------------------------------------------
// ELEMENTS
// --------------------------------------------------

const signupForm = document.getElementById("signupForm");

const fullNameInput = document.getElementById("fullName");
const emailInput = document.getElementById("email");

const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirmPassword");

const termsCheckbox = document.getElementById("terms");

const signupBtn = document.getElementById("signupBtn");
const googleBtn = document.getElementById("googleBtn");

const message = document.getElementById("message");


// --------------------------------------------------
// WHERE TO GO AFTER SIGNING UP
// --------------------------------------------------
// Pages send visitors here with ?next=scheme-builder.html (and so on), so creating an
// account brings them back to what they were doing. Only plain page names on this site
// are accepted, so a crafted link cannot send anyone to another website.
// With no valid ?next=, the new account goes to its dashboard.

function nextPage() {

    const wanted = new URLSearchParams(location.search).get("next") || "";

    const ok =
        /^[a-z0-9-]+\.html([?#][\w=&%.-]*)?$/i.test(wanted) &&
        !/^(signin|signup)\.html/i.test(wanted);

    return ok ? wanted : "dashboard.html";

}

// Keep ?next= when the visitor switches to the sign-in page.
document.querySelectorAll('a[href="signin.html"]').forEach(link => {

    link.href = "signin.html" + location.search;

});


// --------------------------------------------------
// ALREADY SIGNED IN? SKIP THE FORM
// --------------------------------------------------
// Only the very first answer matters (the state when the page opened). Later changes,
// such as the account being created below, must not cut the sign-up steps short.

let working = false;
let firstCheck = true;

onAuthStateChanged(auth, (user) => {

    if (!firstCheck) return;

    firstCheck = false;

    if (user && !working) {

        window.location.replace(nextPage());

    }

});


// --------------------------------------------------
// MESSAGES
// --------------------------------------------------

function showMessage(text, type = "error") {

    message.textContent = text;

    message.className = `message ${type}`;

}

function setLoading(loading) {

    working = loading;

    signupBtn.disabled = loading;
    googleBtn.disabled = loading;

    signupBtn.innerHTML = loading
        ? "Creating your account..."
        : 'Create my account <span>→</span>';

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
// EMAIL/PASSWORD SIGN UP
// --------------------------------------------------

signupForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const fullName = fullNameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    if (!fullName || !email || !password || !confirmPassword) {

        showMessage("Please complete all required fields.");
        return;

    }

    if (fullName.length < 2) {

        showMessage("Please enter your full name.");
        return;

    }

    if (password.length < 8) {

        showMessage("Your password must contain at least 8 characters.");
        return;

    }

    if (password !== confirmPassword) {

        showMessage("Your passwords do not match.");
        return;

    }

    if (!termsCheckbox.checked) {

        showMessage("Please accept the terms and conditions.");
        return;

    }

    setLoading(true);
    showMessage("Creating your account...", "success");

    try {

        // CREATE FIREBASE ACCOUNT

        const credential = await createUserWithEmailAndPassword(
            auth,
            email,
            password
        );

        const user = credential.user;


        // SAVE USER'S DISPLAY NAME

        await updateProfile(user, {
            displayName: fullName
        });


        // CREATE FIRESTORE APPLICATION PROFILE

        await ensureUserProfile(user);


        showMessage(
            "Your account has been created successfully! Redirecting...",
            "success"
        );


        setTimeout(() => {

            window.location.href = nextPage();

        }, 1000);


    } catch (error) {

        console.error("Registration error:", error);

        const errors = {

            "auth/email-already-in-use":
                "An account with this email already exists. Please sign in.",

            "auth/invalid-email":
                "Please enter a valid email address.",

            "auth/weak-password":
                "Your password is too weak. Please choose a stronger password.",

            "auth/network-request-failed":
                "Network error. Please check your internet connection.",

            "auth/too-many-requests":
                "Too many attempts. Please try again later."

        };

        showMessage(
            errors[error.code] ||
            "We couldn't create your account. Please try again."
        );

    } finally {

        setLoading(false);

    }

});


// --------------------------------------------------
// GOOGLE SIGN UP
// --------------------------------------------------

googleBtn.addEventListener("click", async () => {

    if (!termsCheckbox.checked) {

        showMessage("Please accept the terms and privacy policy.");
        return;

    }

    setLoading(true);

    showMessage("Connecting to Google...", "success");

    try {

        const provider = new GoogleAuthProvider();

        provider.setCustomParameters({
            prompt: "select_account"
        });

        const result = await signInWithPopup(auth, provider);

        const user = result.user;


        // CREATE OR VERIFY FIRESTORE PROFILE

        await ensureUserProfile(user);


        showMessage(
            "Google authentication successful! Redirecting...",
            "success"
        );


        setTimeout(() => {

            window.location.href = nextPage();

        }, 1000);


    } catch (error) {

        console.error("Google registration error:", error);

        const errors = {

            "auth/popup-closed-by-user":
                "Google sign-in was cancelled.",

            "auth/popup-blocked":
                "Your browser blocked the Google sign-in popup.",

            "auth/account-exists-with-different-credential":
                "An account with this email already exists. Try signing in using your original method.",

            "auth/network-request-failed":
                "Network error. Please check your internet connection."

        };

        showMessage(
            errors[error.code] ||
            "Google authentication failed. Please try again."
        );

    } finally {

        setLoading(false);

    }

});