import {
  addDoc,
  auth,
  collection,
  db,
  getDocs,
  onAuthStateChanged,
  query,
  serverTimestamp,
  signOut
} from "./firebase.js";
import { uploadNoteFile } from "./supabase.js";

const uploadForm = document.querySelector("#uploadForm");
const progress = document.querySelector("#uploadProgress");
const statusMessage = document.querySelector("#uploadStatus");
const noteFileInput = document.querySelector("#noteFile");
const fileDropText = document.querySelector("#fileDropText");
const progressBarFileName = document.querySelector("#progressBarFileName");

// Dynamic semester selection buttons
const semesterBtns = document.querySelectorAll(".semester-btn");
const semesterInput = document.querySelector("#semester");

let currentUser = null;

const setStatus = (message, isError = true) => {
  if (!statusMessage) return;
  statusMessage.textContent = message;
  statusMessage.classList.toggle("is-success", !isError);
};

// Handle semester button selections
semesterBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    semesterBtns.forEach(b => {
      b.classList.remove("bg-secondary-container", "text-on-secondary-container", "border-on-surface");
      b.classList.add("bg-surface-container", "text-on-surface-variant", "border-outline", "hover:bg-surface-container-high");
    });
    btn.classList.remove("bg-surface-container", "text-on-surface-variant", "border-outline", "hover:bg-surface-container-high");
    btn.classList.add("bg-secondary-container", "text-on-secondary-container", "border-on-surface");
    if (semesterInput) {
      semesterInput.value = btn.getAttribute("data-value");
    }
  });
});

const subjectSelect = document.querySelector("#subject");
const customSubjectContainer = document.querySelector("#customSubjectContainer");
const customSubjectInput = document.querySelector("#customSubject");

// Toggle custom subject text input field visibility
subjectSelect?.addEventListener("change", () => {
  if (subjectSelect.value === "custom") {
    customSubjectContainer?.classList.remove("hidden");
    if (customSubjectInput) customSubjectInput.required = true;
  } else {
    customSubjectContainer?.classList.add("hidden");
    if (customSubjectInput) {
      customSubjectInput.required = false;
      customSubjectInput.value = "";
    }
  }
});

const dropZone = document.querySelector("#dropZone");

if (dropZone && noteFileInput) {
  // Prevent default drag behaviors
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
    }, false);
    document.body.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
    }, false);
  });

  // Highlight drop zone when item is dragged over it
  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => {
      const box = dropZone.querySelector(".border-4");
      if (box) {
        box.classList.remove("border-outline-variant");
        box.classList.add("border-primary", "bg-primary-container/10");
      }
    }, false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => {
      const box = dropZone.querySelector(".border-4");
      if (box) {
        box.classList.add("border-outline-variant");
        box.classList.remove("border-primary", "bg-primary-container/10");
      }
    }, false);
  });

  // Handle dropped files
  dropZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;

    if (files.length) {
      noteFileInput.files = files;
      noteFileInput.dispatchEvent(new Event('change'));
    }
  }, false);
}

noteFileInput?.addEventListener("change", () => {
  const file = noteFileInput.files[0];
  if (fileDropText) {
    fileDropText.textContent = file ? `Selected: ${file.name}` : "Click or choose a file";
  }
  if (progressBarFileName) {
    progressBarFileName.textContent = file ? file.name : "Note Document File";
  }
});

const updateAuthNav = (user) => {
  document.querySelectorAll("[data-login-link]").forEach((link) => link.classList.toggle("hidden", Boolean(user)));
  document.querySelectorAll("[data-auth-link]").forEach((link) => link.classList.toggle("hidden", !user));
  document.querySelectorAll("[data-logout-button]").forEach((button) => button.classList.toggle("hidden", !user));

  if (user) {
    const avatarTxt = (user.displayName || user.email || "CN").slice(0, 2).toUpperCase();
    const navAvatar = document.querySelector("#navbarAvatar");
    if (navAvatar) {
        navAvatar.textContent = avatarTxt;
    }
  }
};

const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#039;"
}[char]));

const populateSubjects = async () => {
  const subjectSelect = document.querySelector("#subject");
  if (!subjectSelect) return;

  const defaultSubjects = ["Computer Science", "Mathematics", "Economics", "Biology", "History"];

  try {
    const notesQuery = query(collection(db, "notes"));
    const snapshot = await getDocs(notesQuery);
    
    const dbSubjects = snapshot.docs.map(doc => doc.data().subject?.trim()).filter(Boolean);
    
    // Case-insensitive deduplication
    const uniqueMap = new Map();
    [...defaultSubjects, ...dbSubjects].forEach(subj => {
      const lower = subj.toLowerCase();
      if (!uniqueMap.has(lower)) {
        uniqueMap.set(lower, subj);
      }
    });
    
    const allUniqueSubjects = Array.from(uniqueMap.values());
    allUniqueSubjects.sort((a, b) => a.localeCompare(b));

    let optionsHtml = `<option disabled selected value="">Select a subject</option>`;
    allUniqueSubjects.forEach(subj => {
      optionsHtml += `<option value="${escapeHtml(subj)}">${escapeHtml(subj)}</option>`;
    });
    optionsHtml += `<option value="custom">Other (Add Custom Subject)</option>`;
    
    subjectSelect.innerHTML = optionsHtml;
  } catch (error) {
    console.error("Error populating dynamic subjects dropdown:", error);
  }
};

onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  updateAuthNav(user);

  if (user) {
    await populateSubjects();
  }
});

document.querySelectorAll("[data-logout-button]").forEach((button) => {
  button.addEventListener("click", async (e) => {
    e.preventDefault();
    await signOut(auth);
    window.location.href = "index.html";
  });
});

uploadForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentUser) {
    window.location.href = "login.html";
    return;
  }

  const title = document.querySelector("#noteTitle").value.trim();
  let subject = document.querySelector("#subject").value.trim();
  if (subject === "custom" && customSubjectInput) {
    subject = customSubjectInput.value.trim();
  }
  const semester = semesterInput ? semesterInput.value : "SEM 1";
  const file = noteFileInput.files[0];

  if (!title || !subject || !semester || !file) {
    setStatus("Please fill every field and choose a file.");
    return;
  }

  progress?.classList.remove("hidden");
  setStatus("Uploading file to Supabase...", false);

  try {
    const uploaded = await uploadNoteFile(currentUser.uid, file);
    setStatus("Saving note details to Firestore...", false);

    await addDoc(collection(db, "notes"), {
      title,
      subject,
      subjectLower: subject.toLowerCase(),
      semester,
      price: "free",
      fileName: uploaded.fileName,
      fileType: uploaded.fileType,
      fileUrl: uploaded.fileUrl,
      storagePath: uploaded.storagePath,
      storageProvider: "supabase",
      userId: currentUser.uid,
      userName: currentUser.displayName || currentUser.email.split("@")[0] || "Student",
      userEmail: currentUser.email,
      createdAt: serverTimestamp()
    });

    uploadForm.reset();
    await populateSubjects();
    customSubjectContainer?.classList.add("hidden");
    if (customSubjectInput) customSubjectInput.required = false;
    if (fileDropText) fileDropText.textContent = "or click to browse your device";
    // Reset semester buttons to SEM 1
    semesterBtns.forEach((b, idx) => {
      const isSem1 = idx === 0;
      b.classList.toggle("bg-secondary-container", isSem1);
      b.classList.toggle("text-on-secondary-container", isSem1);
      b.classList.toggle("border-on-surface", isSem1);
      b.classList.toggle("bg-surface-container", !isSem1);
      b.classList.toggle("text-on-surface-variant", !isSem1);
      b.classList.toggle("border-outline", !isSem1);
      b.classList.toggle("hover:bg-surface-container-high", !isSem1);
    });
    if (semesterInput) semesterInput.value = "SEM 1";

    progress?.classList.add("hidden");
    setStatus("Upload complete. Your note is now in the library.", false);
  } catch (error) {
    progress?.classList.add("hidden");
    setStatus(error.message || "Upload failed. Check your connection.");
  }
});
