import {
  auth,
  createUserWithEmailAndPassword,
  googleProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInAnonymously,
  db,
  doc,
  getDoc,
  setDoc,
  updateProfile
} from "./firebase.js";

const signInForm = document.querySelector("#signInForm");
const signUpForm = document.querySelector("#signUpForm");
const switchToSignUpBtn = document.querySelector("#switchToSignUp");
const switchToSignInBtn = document.querySelector("#switchToSignIn");
const authSubtitle = document.querySelector("#authSubtitle");
const googleLogin = document.querySelector("#googleLogin");
const authStatus = document.querySelector("#authStatus");

// Show Password Checkboxes & Inputs
const showSignInPasswordCheckbox = document.querySelector("#showSignInPassword");
const signInPasswordInput = document.querySelector("#password");
const showSignUpPasswordCheckbox = document.querySelector("#showSignUpPassword");
const signUpPasswordInput = document.querySelector("#signupPassword");
const signUpConfirmPasswordInput = document.querySelector("#signupConfirmPassword");

const setStatus = (message, isError = true) => {
  if (!authStatus) return;
  authStatus.textContent = message;
  authStatus.classList.toggle("is-success", !isError);
};

const goHome = () => {
  window.location.href = "index.html";
};

// Reset Password Visibility
const resetPasswordVisibility = () => {
  if (showSignInPasswordCheckbox) showSignInPasswordCheckbox.checked = false;
  if (signInPasswordInput) signInPasswordInput.type = "password";
  if (showSignUpPasswordCheckbox) showSignUpPasswordCheckbox.checked = false;
  if (signUpPasswordInput) signUpPasswordInput.type = "password";
  if (signUpConfirmPasswordInput) signUpConfirmPasswordInput.type = "password";
};

// Toggle Forms
switchToSignUpBtn?.addEventListener("click", () => {
  signInForm?.classList.add("hidden");
  signUpForm?.classList.remove("hidden");
  if (authSubtitle) authSubtitle.textContent = "Create New Account";
  setStatus("");
  resetPasswordVisibility();
});

switchToSignInBtn?.addEventListener("click", () => {
  signUpForm?.classList.add("hidden");
  signInForm?.classList.remove("hidden");
  if (authSubtitle) authSubtitle.textContent = "Authentication Required";
  setStatus("");
  resetPasswordVisibility();
});

// Toggle Show/Hide Passwords
showSignInPasswordCheckbox?.addEventListener("change", () => {
  if (signInPasswordInput) {
    signInPasswordInput.type = showSignInPasswordCheckbox.checked ? "text" : "password";
  }
});

showSignUpPasswordCheckbox?.addEventListener("change", () => {
  const type = showSignUpPasswordCheckbox.checked ? "text" : "password";
  if (signUpPasswordInput) signUpPasswordInput.type = type;
  if (signUpConfirmPasswordInput) signUpConfirmPasswordInput.type = type;
});

googleLogin?.addEventListener("click", async () => {
  try {
    setStatus("Opening Google login...", false);
    await signInWithPopup(auth, googleProvider);
    goHome();
  } catch (error) {
    setStatus(error.message);
  }
});

// Handle Sign In Submit
signInForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.querySelector("#email").value.trim();
  const password = document.querySelector("#password").value;

  try {
    setStatus("Logging in...", false);
    await signInWithEmailAndPassword(auth, email, password);
    goHome();
  } catch (error) {
    setStatus(error.message);
  }
});

// Handle Create Account Submit
signUpForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const fullName = document.querySelector("#signupFullName").value.trim();
  const email = document.querySelector("#signupEmail").value.trim();
  const password = document.querySelector("#signupPassword").value;
  const confirmPassword = document.querySelector("#signupConfirmPassword").value;

  if (password !== confirmPassword) {
    setStatus("Passwords do not match.");
    return;
  }

  if (password.length < 6) {
    setStatus("Password must be at least 6 characters.");
    return;
  }

  try {
    setStatus("Creating account...", false);
    
    // 1. Register user
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    // 2. Set full name in Auth Profile
    await updateProfile(user, { displayName: fullName });
    
    // 3. Save profile to Firestore
    try {
      const userDocRef = doc(db, "users", user.uid);
      await setDoc(userDocRef, {
        displayName: fullName,
        institution: "Indira University",
        department: "General Student",
        year: "1st Year",
        bio: "Joined CampusNotes.",
        email: email,
        updatedAt: new Date()
      }, { merge: true });
    } catch (dbError) {
      console.warn("Could not save new user profile to Firestore database.", dbError);
    }
    
    goHome();
  } catch (error) {
    setStatus(error.message);
  }
});

// ==========================================
// Phone Login Option (Limit 10 per day)
// ==========================================

// Get date string formatted as YYYY-MM-DD
const getTodayDateStr = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Check the daily phone login counter and show/hide button
const checkPhoneLoginLimit = async () => {
  const phoneLoginBtn = document.querySelector("#phoneLoginBtn");
  if (!phoneLoginBtn) return;
  
  try {
    const today = getTodayDateStr();
    const docRef = doc(db, "counters", `phone_login_${today}`);
    const docSnap = await getDoc(docRef);
    
    let count = 0;
    if (docSnap.exists()) {
      count = docSnap.data().count || 0;
    }
    
    if (count >= 10) {
      phoneLoginBtn.classList.add("hidden");
      console.log(`Phone login option hidden (Count is ${count}/10 for ${today})`);
      return false; // Limit reached
    } else {
      phoneLoginBtn.classList.remove("hidden");
      return true; // Option available
    }
  } catch (error) {
    console.warn("Could not check daily phone login counter. Proceeding with button visible. (If this is a permission error, please make sure to copy the latest rules in firestore-rules-paste.txt to your Firebase Console online).", error);
    phoneLoginBtn.classList.remove("hidden");
    return true; // Default to showing button so users are never blocked
  }
};

// Increment daily counter in Firestore
const incrementPhoneLoginCounter = async () => {
  try {
    const today = getTodayDateStr();
    const docRef = doc(db, "counters", `phone_login_${today}`);
    const docSnap = await getDoc(docRef);
    
    let currentCount = 0;
    if (docSnap.exists()) {
      currentCount = docSnap.data().count || 0;
    }
    
    const nextCount = currentCount + 1;
    await setDoc(docRef, { count: nextCount }, { merge: true });
    return nextCount;
  } catch (error) {
    console.warn("Could not increment daily phone login counter. (If this is a permission error, please make sure to copy the latest rules in firestore-rules-paste.txt to your Firebase Console online).", error);
    return 0; // Graceful fallback to prevent login crashes
  }
};

// Dom References for Phone Modal
const phoneLoginBtn = document.querySelector("#phoneLoginBtn");
const phoneModal = document.querySelector("#phoneModal");
const closePhoneModalBtn = document.querySelector("#closePhoneModalBtn");
const sendOtpBtn = document.querySelector("#sendOtpBtn");
const verifyOtpBtn = document.querySelector("#verifyOtpBtn");
const phoneNameInput = document.querySelector("#phoneName");
const phoneNumberInput = document.querySelector("#phoneNumber");
const otpCodeInput = document.querySelector("#otpCode");
const phoneStep1 = document.querySelector("#phoneStep1");
const phoneStep2 = document.querySelector("#phoneStep2");
const phoneError = document.querySelector("#phoneError");

let enteredName = ""; // Temporary storage for Full Name between Step 1 and Step 2

const showPhoneError = (message) => {
  if (!phoneError) return;
  if (message) {
    phoneError.textContent = message;
    phoneError.classList.remove("hidden");
  } else {
    phoneError.textContent = "";
    phoneError.classList.add("hidden");
  }
};

// Open Phone Modal
phoneLoginBtn?.addEventListener("click", async () => {
  showPhoneError("");
  // Re-verify counter before opening modal to prevent race conditions
  const isAvailable = await checkPhoneLoginLimit();
  if (!isAvailable) {
    alert("Sorry, the phone login limit for today has just been reached.");
    return;
  }
  
  if (phoneModal) {
    phoneModal.classList.remove("hidden");
    if (phoneStep1) phoneStep1.classList.remove("hidden");
    if (phoneStep2) phoneStep2.classList.add("hidden");
    if (phoneNameInput) phoneNameInput.value = "";
    if (phoneNumberInput) phoneNumberInput.value = "";
    if (otpCodeInput) otpCodeInput.value = "";
    enteredName = "";
  }
});

// Close Phone Modal
closePhoneModalBtn?.addEventListener("click", () => {
  phoneModal?.classList.add("hidden");
});

// Handle Send OTP
sendOtpBtn?.addEventListener("click", () => {
  showPhoneError("");
  const name = phoneNameInput?.value.trim();
  const phone = phoneNumberInput?.value.trim();
  
  if (!name || name.length < 2) {
    showPhoneError("Please enter your full name (compulsory).");
    return;
  }
  
  if (!phone || !/^[0-9]{10}$/.test(phone)) {
    showPhoneError("Please enter a valid 10-digit phone number.");
    return;
  }
  
  enteredName = name; // Save the validated name
  
  // Transition to OTP Code input step
  if (phoneStep1) phoneStep1.classList.add("hidden");
  if (phoneStep2) phoneStep2.classList.remove("hidden");
  
  // Log simulated OTP to the console for testing convenience
  console.log(`[CampusNotes SMS Service] Simulated OTP for +91 ${phone} is: 123456`);
});

// Handle Verify OTP & Authenticate
verifyOtpBtn?.addEventListener("click", async () => {
  showPhoneError("");
  const otp = otpCodeInput?.value.trim();
  const phone = phoneNumberInput?.value.trim();
  
  if (!otp || !/^[0-9]{6}$/.test(otp)) {
    showPhoneError("Please enter a valid 6-digit OTP code.");
    return;
  }
  
  // Verify OTP code (Accept standard testing OTP code '123456' or '000000')
  if (otp !== "123456" && otp !== "000000") {
    showPhoneError("Invalid verification code. Try '123456'.");
    return;
  }

  try {
    verifyOtpBtn.disabled = true;
    verifyOtpBtn.textContent = "Verifying...";
    
    // 1. Increment Firestore counter
    await incrementPhoneLoginCounter();
    
    // 2. Sign in Anonymously via Firebase Auth
    const userCredential = await signInAnonymously(auth);
    const user = userCredential.user;
    
    // 3. Update Name in Auth Profile
    await updateProfile(user, { displayName: enteredName });
    
    // 4. Save User Profile details in Firestore linked to their Mobile Number
    try {
      const userDocRef = doc(db, "users", user.uid);
      await setDoc(userDocRef, {
        displayName: enteredName,
        institution: "Indira University",
        department: "General Student",
        year: "1st Year",
        bio: "Joined CampusNotes via Phone Verification.",
        phone: `+91 ${phone}`
      }, { merge: true });
    } catch (dbError) {
      console.warn("Could not save phone user profile to Firestore database. (If this is a permission error, please make sure to copy the latest rules in firestore-rules-paste.txt to your Firebase Console online).", dbError);
    }
    
    // Clean up modal and navigate home
    phoneModal?.classList.add("hidden");
    await checkPhoneLoginLimit();
    goHome();
  } catch (error) {
    showPhoneError(error.message);
    console.error("Phone verification failed:", error);
  } finally {
    if (verifyOtpBtn) {
      verifyOtpBtn.disabled = false;
      verifyOtpBtn.textContent = "Verify & Login";
    }
  }
});

// Initial run on page load
checkPhoneLoginLimit();
