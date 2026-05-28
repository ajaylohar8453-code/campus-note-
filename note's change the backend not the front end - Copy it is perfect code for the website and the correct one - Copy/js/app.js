import {
  auth,
  collection,
  db,
  doc,
  getDoc,
  getDocs,
  limit,
  onAuthStateChanged,
  orderBy,
  query,
  setDoc,
  signOut,
  updateProfile,
  where
} from "./firebase.js";

const semesterGrid = document.querySelector("#semesterGrid");
const notesList = document.querySelector("#notesList");
const subjectNotes = document.querySelector("#subjectNotes");
const profileNotes = document.querySelector("#profileNotes");
const searchInput = document.querySelector("#searchInput");

// Subject browse search and sidebar filters
const subjectSearch = document.querySelector("#subjectSearch");
const semesterRadios = document.querySelectorAll('input[name="semester"]');
const fileTypeCheckboxes = document.querySelectorAll('input[name="fileType"]');

let allNotes = [];
let currentUser = null;
let userBookmarks = [];
let userUploadedNotes = [];

const semesters = ["SEM 1", "SEM 2", "SEM 3", "SEM 4", "SEM 5", "SEM 6"];

const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#039;"
}[char]));

const formatDate = (timestamp) => {
  if (!timestamp?.toDate) return "Recently";
  return timestamp.toDate().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
};

const noteCard = (note) => {
  const ext = (note.fileName || "").split(".").pop()?.toLowerCase();
  let fileIcon = "description";
  let badgeLabel = "FILE";
  let badgeClass = "bg-surface-container text-on-surface";
  
  if (ext === "pdf") {
    fileIcon = "picture_as_pdf";
    badgeLabel = "PDF";
    badgeClass = "bg-error-container text-on-error-container";
  } else if (["ppt", "pptx"].includes(ext)) {
    fileIcon = "present_to_all";
    badgeLabel = "PPT";
    badgeClass = "bg-secondary-container text-on-secondary-container";
  } else if (["doc", "docx"].includes(ext)) {
    fileIcon = "description";
    badgeLabel = "DOCX";
    badgeClass = "bg-primary-container text-on-primary-container";
  } else if (["png", "jpg", "jpeg", "webp"].includes(ext)) {
    fileIcon = "image";
    badgeLabel = "IMG";
    badgeClass = "bg-surface-tint text-on-primary";
  }

  const name = note.userName || note.userEmail || "Student";
  const initials = name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase() || "ST";
  const dateStr = formatDate(note.createdAt);
  const isBookmarked = userBookmarks.includes(note.id);

  return `
  <div onclick="window.previewDocument(event, '${escapeHtml(note.fileUrl)}', '${escapeHtml(ext)}', '${escapeHtml(note.title)}')" class="bg-surface-container-lowest border-2 border-outline-variant rounded-lg overflow-hidden flex flex-col group hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all cursor-pointer relative">
      <div class="h-32 bg-surface-container-low border-b-2 border-outline-variant flex items-center justify-center relative">
          <span class="material-symbols-outlined text-4xl text-outline-variant">${fileIcon}</span>
          <div class="absolute bottom-2 left-2 ${badgeClass} font-label-sm text-[10px] px-2 py-0.5 border border-outline rounded shadow-sm flex items-center gap-1">
              <span class="material-symbols-outlined text-[12px]">${fileIcon}</span> ${badgeLabel}
          </div>
          <button onclick="window.toggleBookmark(event, '${note.id}')" class="absolute top-2 right-2 w-8 h-8 rounded-full border-2 border-outline bg-surface-container-lowest flex items-center justify-center text-primary hover:bg-secondary-container hover:text-on-secondary-container active:scale-95 shadow-sm transition-all z-10">
              <span class="material-symbols-outlined text-[18px]" style="${isBookmarked ? "font-variation-settings: 'FILL' 1;" : ""}">bookmark</span>
          </button>
      </div>
      <div class="p-3 flex flex-col flex-grow">
          <h3 class="font-title-md text-title-md text-on-surface leading-tight mb-1 line-clamp-2">${escapeHtml(note.title)}</h3>
          <p class="text-[11px] text-on-surface-variant mb-3">${escapeHtml(note.subject)} • ${escapeHtml(note.semester)} • ${escapeHtml(dateStr)}</p>
          
          <div class="flex items-center gap-2 text-on-surface-variant mt-auto pt-2 border-t border-outline-variant/30">
              <div class="w-6 h-6 rounded-full bg-primary-container flex items-center justify-center text-on-primary-container font-label-sm text-[10px] border border-outline">${escapeHtml(initials)}</div>
              <span class="font-label-sm text-label-sm truncate max-w-[100px]">${escapeHtml(name)}</span>
              
              <button onclick="window.previewDocument(event, '${escapeHtml(note.fileUrl)}', '${escapeHtml(ext)}', '${escapeHtml(note.title)}'); event.stopPropagation();" class="ml-auto bg-secondary-container text-on-secondary-container hover:bg-secondary-fixed hover:text-on-secondary-fixed-variant px-3 py-1.5 rounded border border-outline font-label-sm text-[10px] shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-none transition-all flex items-center gap-1 mr-1">
                  VIEW <span class="material-symbols-outlined text-[10px]">visibility</span>
              </button>
              <a href="${escapeHtml(note.fileUrl)}" target="_blank" rel="noopener" onclick="event.stopPropagation();" class="bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container px-3 py-1.5 rounded border border-outline font-label-sm text-[10px] shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-none transition-all flex items-center gap-1">
                  GET <span class="material-symbols-outlined text-[10px]">download</span>
              </a>
          </div>
      </div>
  </div>
  `;
};

const renderNotes = (target, notes, emptyMessage) => {
  if (!target) return;
  target.innerHTML = notes.length
    ? notes.map(noteCard).join("")
    : `<p class="empty-state">${emptyMessage}</p>`;
};

const renderSkeletons = (target, count = 4) => {
  if (!target) return;
  const skeletonsHtml = Array(count).fill(`
  <div class="bg-surface-container-lowest border-2 border-outline-variant rounded-lg overflow-hidden flex flex-col group animate-pulse">
      <div class="h-32 bg-surface-container-low border-b-2 border-outline-variant flex items-center justify-center relative">
          <div class="w-12 h-12 rounded-lg bg-surface-variant"></div>
          <div class="absolute bottom-2 left-2 w-12 h-5 bg-surface-variant rounded border border-outline-variant"></div>
      </div>
      <div class="p-3 flex flex-col flex-grow gap-2">
          <div class="h-4 bg-surface-variant rounded w-3/4"></div>
          <div class="h-4 bg-surface-variant rounded w-1/2 mb-1"></div>
          <div class="h-3 bg-surface-variant/70 rounded w-2/3 mb-3"></div>
          <div class="flex items-center gap-2 pt-2 border-t border-outline-variant/30 mt-auto">
              <div class="w-6 h-6 rounded-full bg-surface-variant shrink-0"></div>
              <div class="h-3 bg-surface-variant rounded w-16"></div>
              <div class="ml-auto w-10 h-6 bg-surface-variant rounded shrink-0"></div>
              <div class="w-10 h-6 bg-surface-variant rounded shrink-0"></div>
          </div>
      </div>
  </div>
  `).join("");
  target.innerHTML = skeletonsHtml;
};

const readNotes = async () => {
  const notesQuery = query(collection(db, "notes"), orderBy("createdAt", "desc"), limit(60));
  const snapshot = await getDocs(notesQuery);
  allNotes = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

const semesterIcons = {
  "SEM 1": "school",
  "SEM 2": "science",
  "SEM 3": "calculate",
  "SEM 4": "menu_book",
  "SEM 5": "code",
  "SEM 6": "architecture"
};

const renderSemesters = () => {
  if (!semesterGrid) return;

  semesterGrid.innerHTML = semesters.map((semester, index) => {
    const icon = semesterIcons[semester] || "school";
    const isActive = index === 0; // SEM 1 is highlighted by default to match screenshot
    const cardClass = isActive 
      ? "flex flex-col items-center justify-center bg-secondary-container text-on-secondary-container rounded-xl p-3 border-2 border-outline hard-shadow active:translate-y-1 active:shadow-none transition-all gap-2"
      : "flex flex-col items-center justify-center bg-surface-container text-on-surface rounded-xl p-3 border-2 border-outline hover:bg-primary-container hover:text-on-primary-container hard-shadow-sm active:translate-y-1 active:shadow-none transition-all gap-2";
    const iconStyle = isActive ? "font-variation-settings: 'FILL' 1;" : "";

    return `
      <a class="${cardClass}" href="subject.html?semester=${encodeURIComponent(semester)}">
        <span class="material-symbols-outlined text-[28px]" style="${iconStyle}">${icon}</span>
        <span class="font-label-sm text-label-sm">${escapeHtml(semester)}</span>
      </a>
    `;
  }).join("");
};

const applyFilters = () => {
  const search = searchInput?.value.trim().toLowerCase() || "";
  const filtered = allNotes.filter((note) => {
    const haystack = `${note.title} ${note.subject} ${note.semester} ${note.fileName}`.toLowerCase();
    return (!search || haystack.includes(search));
  });

  renderNotes(notesList, filtered, "No notes match your filters yet.");
};

const setupHome = async () => {
  if (!notesList && !semesterGrid) return;

  try {
    renderSkeletons(notesList, 4);
    await readNotes();
    renderSemesters();
    applyFilters();
  } catch (error) {
    renderNotes(notesList, [], "Add your Firebase config and Firestore rules to load notes.");
    console.error(error);
  }
};

const applySubjectFilters = () => {
  const searchVal = subjectSearch?.value.trim().toLowerCase() || "";
  
  // Find which semester radio is checked
  let activeSemester = "";
  semesterRadios.forEach(radio => {
    if (radio.checked) activeSemester = radio.value;
  });

  // Find which subject select is chosen
  const subjectFilterSelect = document.querySelector("#subjectFilterSelect");
  const activeSubject = subjectFilterSelect ? subjectFilterSelect.value : "";

  // Update browser URL and page title elements dynamically
  const titleEl = document.querySelector("#subjectTitle");
  const metaEl = document.querySelector("#subjectMeta");
  
  if (titleEl) {
    titleEl.textContent = activeSubject || activeSemester || "All Notes";
  }
  
  if (metaEl) {
    metaEl.textContent = activeSubject && activeSemester
      ? `${activeSemester} subject library`
      : activeSemester
        ? `${activeSemester} subject library`
        : "Subject library";
  }

  // Update browser tab/document title
  const titleSuffix = activeSubject || activeSemester || "All Notes";
  document.title = `${titleSuffix} - CampusNotes`;

  // Update URL parameters without reloading
  try {
    const params = new URLSearchParams(window.location.search);
    if (activeSemester) {
      params.set("semester", activeSemester);
    } else {
      params.delete("semester");
    }
    if (activeSubject) {
      params.set("subject", activeSubject);
    } else {
      params.delete("subject");
    }
    const newUrl = window.location.pathname + (params.toString() ? "?" + params.toString() : "");
    window.history.replaceState(null, "", newUrl);
  } catch (e) {
    console.error("Failed to update URL history:", e);
  }

  // Find which file type checkboxes are checked
  const activeFileTypes = Array.from(fileTypeCheckboxes)
    .filter(cb => cb.checked)
    .map(cb => cb.value.toLowerCase());

  const filtered = allNotes.filter((note) => {
    const fileExt = (note.fileName || "").split(".").pop()?.toLowerCase();
    
    const matchesSubject = !activeSubject || note.subject.toLowerCase() === activeSubject.toLowerCase();
    const matchesSemester = !activeSemester || note.semester.toLowerCase() === activeSemester.toLowerCase();
    
    // Match file type (pdf, docx, pptx, or images)
    let matchesFileType = true;
    if (activeFileTypes.length > 0) {
      matchesFileType = activeFileTypes.some(type => {
        if (type === "image") {
          return ["png", "jpg", "jpeg", "webp"].includes(fileExt);
        }
        if (type === "docx") {
          return ["doc", "docx"].includes(fileExt);
        }
        if (type === "pptx") {
          return ["ppt", "pptx"].includes(fileExt);
        }
        return fileExt === type;
      });
    }

    const haystack = `${note.title} ${note.subject} ${note.fileName}`.toLowerCase();
    const matchesSearch = !searchVal || haystack.includes(searchVal);

    return matchesSubject && matchesSemester && matchesFileType && matchesSearch;
  });

  renderNotes(subjectNotes, filtered, "No notes match your filters.");
};

const populateSubjectDropdown = (selectedSubject) => {
  const subjectFilterSelect = document.querySelector("#subjectFilterSelect");
  if (!subjectFilterSelect) return;

  // Get unique subjects from allNotes with case-insensitive deduplication
  const uniqueMap = new Map();
  allNotes.forEach(note => {
    const subj = note.subject?.trim();
    if (subj) {
      const lower = subj.toLowerCase();
      if (!uniqueMap.has(lower)) {
        uniqueMap.set(lower, subj);
      }
    }
  });
  
  const uniqueSubjects = Array.from(uniqueMap.values());
  
  // Sort alphabetically
  uniqueSubjects.sort((a, b) => a.localeCompare(b));

  // Build options html
  let optionsHtml = `<option value="">All Subjects</option>`;
  
  // If selectedSubject is not in uniqueSubjects, add it as selected
  if (selectedSubject && !uniqueSubjects.some(s => s.toLowerCase() === selectedSubject.toLowerCase())) {
    optionsHtml += `<option value="${escapeHtml(selectedSubject)}" selected>${escapeHtml(selectedSubject)}</option>`;
  }

  uniqueSubjects.forEach(subject => {
    const isSelected = selectedSubject && subject.toLowerCase() === selectedSubject.toLowerCase() ? "selected" : "";
    optionsHtml += `<option value="${escapeHtml(subject)}" ${isSelected}>${escapeHtml(subject)}</option>`;
  });

  subjectFilterSelect.innerHTML = optionsHtml;
};

let subjectPageSetupDone = false;
const setupSubjectPage = async () => {
  if (!subjectNotes) return;

  const params = new URLSearchParams(window.location.search);
  const selectedSubject = params.get("subject");
  const selectedSemester = params.get("semester");
  const urlSearchQuery = params.get("q");

  if (urlSearchQuery && subjectSearch) {
    subjectSearch.value = urlSearchQuery;
  }

  // Pre-check the radio button for the selected semester in the sidebar
  if (selectedSemester) {
    semesterRadios.forEach(radio => {
      radio.checked = (radio.value.toLowerCase() === selectedSemester.toLowerCase());
    });
  }

  if (subjectPageSetupDone) {
    try {
      renderSkeletons(subjectNotes, 6);
      await readNotes();
      populateSubjectDropdown(selectedSubject);
      applySubjectFilters();
    } catch (e) {
      console.error(e);
    }
    return;
  }

  subjectPageSetupDone = true;

  try {
    renderSkeletons(subjectNotes, 6);
    await readNotes();
    
    // Populate dynamic subject filter dropdown
    populateSubjectDropdown(selectedSubject);

    // Initial filter run
    applySubjectFilters();

    // Bind event listeners for live filtering
    subjectSearch?.addEventListener("input", applySubjectFilters);
    
    semesterRadios.forEach(radio => {
      radio.addEventListener("change", applySubjectFilters);
    });
    
    fileTypeCheckboxes.forEach(cb => {
      cb.addEventListener("change", applySubjectFilters);
    });

    const subjectFilterSelect = document.querySelector("#subjectFilterSelect");
    subjectFilterSelect?.addEventListener("change", applySubjectFilters);

  } catch (error) {
    renderNotes(subjectNotes, [], "Could not load subject notes. Check Firebase setup.");
    console.error(error);
  }
};

const showToast = (message, isSuccess = true) => {
  let toast = document.querySelector("#profileToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "profileToast";
    document.body.appendChild(toast);
  }
  
  if (isSuccess) {
    toast.className = "fixed bottom-8 right-8 z-[200] px-6 py-4 rounded-xl border-2 border-outline font-title-md text-title-md shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all duration-300 transform translate-y-0 opacity-100 bg-secondary-container text-on-secondary-container flex items-center gap-2";
    toast.innerHTML = `<span class="material-symbols-outlined text-[20px]">check_circle</span> ${message}`;
  } else {
    toast.className = "fixed bottom-8 right-8 z-[200] px-6 py-4 rounded-xl border-2 border-outline font-title-md text-title-md shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all duration-300 transform translate-y-0 opacity-100 bg-error-container text-on-error-container flex items-center gap-2";
    toast.innerHTML = `<span class="material-symbols-outlined text-[20px]">error</span> ${message}`;
  }

  setTimeout(() => {
    toast.className = "fixed bottom-8 right-8 z-[200] px-6 py-4 rounded-xl border-2 border-outline font-title-md text-title-md shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all duration-300 transform translate-y-12 opacity-0 flex items-center gap-2 pointer-events-none";
  }, 3000);
};

let profilePageSetupDone = false;

window.renderUserUploads = () => {
  renderNotes(profileNotes, userUploadedNotes, "You have not uploaded any notes yet.");
};

window.renderSavedNotes = () => {
  const saved = allNotes.filter(note => userBookmarks.includes(note.id));
  renderNotes(profileNotes, saved, "You have no saved notes yet.");
};

const setupProfilePage = () => {
  if (!profileNotes) return;

  onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    updateAuthNav(user);

    if (!user) {
      window.location.href = "login.html";
      return;
    }

    document.querySelector("#profileName").textContent = user.displayName || user.email.split("@")[0] || "Student User";
    document.querySelector("#profileEmail").textContent = user.email || "";
    
    const avatarTxt = (user.displayName || user.email || "US").slice(0, 2).toUpperCase();
    const profileAvatar = document.querySelector("#profileAvatar");
    if (profileAvatar) profileAvatar.textContent = avatarTxt;

    // Tab switching event listeners setup
    const tabMyUploads = document.querySelector("#tabMyUploads");
    const tabSavedNotes = document.querySelector("#tabSavedNotes");

    if (tabMyUploads && tabSavedNotes) {
      const clonedMyUploads = tabMyUploads.cloneNode(true);
      const clonedSavedNotes = tabSavedNotes.cloneNode(true);

      tabMyUploads.replaceWith(clonedMyUploads);
      tabSavedNotes.replaceWith(clonedSavedNotes);

      const handleMyUploadsClick = () => {
        clonedSavedNotes.className = "bg-surface-container text-on-surface-variant hover:bg-surface-container-high font-title-md text-title-md px-6 py-2 rounded-t-lg border-2 border-b-0 border-outline shadow-[2px_0px_0px_0px_rgba(0,0,0,1)] shrink-0 transition-all";
        clonedMyUploads.className = "bg-primary text-on-primary font-title-md text-title-md px-6 py-2 rounded-t-lg border-2 border-b-0 border-outline shadow-[2px_0px_0px_0px_rgba(0,0,0,1)] shrink-0 transition-all";
        window.renderUserUploads();
      };

      const handleSavedNotesClick = () => {
        clonedMyUploads.className = "bg-surface-container text-on-surface-variant hover:bg-surface-container-high font-title-md text-title-md px-6 py-2 rounded-t-lg border-2 border-b-0 border-outline shadow-[2px_0px_0px_0px_rgba(0,0,0,1)] shrink-0 transition-all";
        clonedSavedNotes.className = "bg-primary text-on-primary font-title-md text-title-md px-6 py-2 rounded-t-lg border-2 border-b-0 border-outline shadow-[2px_0px_0px_0px_rgba(0,0,0,1)] shrink-0 transition-all";
        window.renderSavedNotes();
      };

      clonedMyUploads.addEventListener("click", handleMyUploadsClick);
      clonedSavedNotes.addEventListener("click", handleSavedNotesClick);
    }

    try {
      renderSkeletons(profileNotes, 3);
      const profileQuery = query(collection(db, "notes"), where("userId", "==", user.uid));
      const snapshot = await getDocs(profileQuery);
      userUploadedNotes = snapshot.docs
        .map((doc) => ({ id: doc.id, ...doc.data() }))
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      
      const isSavedActive = document.querySelector("#tabSavedNotes")?.classList.contains("bg-primary");
      if (isSavedActive) {
        window.renderSavedNotes();
      } else {
        window.renderUserUploads();
      }

      // Dynamically display total uploads stats
      const uploadsCountEl = document.querySelector("#statsUploadsCount");
      if (uploadsCountEl) {
        uploadsCountEl.textContent = userUploadedNotes.length;
      }

      // Award and display custom contribution badge
      const badgeEl = document.querySelector("#profileBadge");
      if (badgeEl) {
        const count = userUploadedNotes.length;
        badgeEl.classList.remove("hidden");
        if (count === 0) {
          badgeEl.innerHTML = "Novice Scholar";
          badgeEl.className = "font-label-sm text-[10px] bg-surface-container text-on-surface-variant px-2 py-0.5 border border-outline rounded shadow-sm";
        } else if (count < 5) {
          badgeEl.innerHTML = "Academic Shareholder 🎓";
          badgeEl.className = "font-label-sm text-[10px] bg-primary-container text-on-primary-container px-2 py-0.5 border border-outline rounded shadow-sm";
        } else {
          badgeEl.innerHTML = "Knowledge Champion 🏆";
          badgeEl.className = "font-label-sm text-[10px] bg-secondary-container text-on-secondary-container px-2 py-0.5 border border-outline rounded shadow-sm";
        }
      }
    } catch (error) {
      renderNotes(profileNotes, [], "Could not load your uploads. Check Firebase indexes/rules.");
      console.error(error);
    }

    // Fetch and bind custom profile fields from Firestore document users/{uid}
    try {
      const userDocRef = doc(db, "users", user.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (userDocSnap.exists()) {
        const userData = userDocSnap.data();
        if (userData.institution) {
          const instEl = document.querySelector("#profileInstitution");
          if (instEl) instEl.textContent = userData.institution;
        }
        if (userData.department) {
          const deptEl = document.querySelector("#profileDepartment");
          if (deptEl) deptEl.textContent = userData.department;
        }
        const yearEl = document.querySelector("#profileYear");
        const yearWrapper = document.querySelector("#profileYearWrapper");
        if (userData.year) {
          if (yearEl) yearEl.textContent = userData.year;
          if (yearWrapper) yearWrapper.classList.remove("hidden");
        } else {
          if (yearWrapper) yearWrapper.classList.add("hidden");
        }
        if (userData.bio) {
          const bioEl = document.querySelector("#profileBio");
          if (bioEl) bioEl.textContent = `"${userData.bio}"`;
        }
        if (userData.displayName) {
          document.querySelector("#profileName").textContent = userData.displayName;
          const initials = userData.displayName.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
          if (profileAvatar) profileAvatar.textContent = initials;
          const navAvatar = document.querySelector("#navbarAvatar");
          if (navAvatar) navAvatar.textContent = initials;
        }
      }
    } catch (err) {
      console.error("Error loading user profile details:", err);
    }

    if (profilePageSetupDone) return;
    profilePageSetupDone = true;

    // Modal controls
    const editModal = document.querySelector("#editProfileModal");
    const editBtn = document.querySelector("#editProfileBtn");
    const editForm = document.querySelector("#editProfileForm");

    window.closeEditProfileModal = () => {
      if (editModal) {
        editModal.classList.add("hidden");
        editModal.classList.remove("flex");
      }
    };

    if (editBtn && editModal) {
      editBtn.addEventListener("click", () => {
        const nameVal = document.querySelector("#profileName").textContent.trim();
        const instVal = document.querySelector("#profileInstitution").textContent.trim();
        const deptVal = document.querySelector("#profileDepartment").textContent.trim();
        const yearEl = document.querySelector("#profileYear");
        const yearVal = yearEl ? yearEl.textContent.trim() : "";
        const bioVal = document.querySelector("#profileBio").textContent.trim().replace(/^"|"$/g, "");

        const nameInput = document.querySelector("#editFullName");
        const instInput = document.querySelector("#editInstitution");
        const deptInput = document.querySelector("#editDepartment");
        const yearInput = document.querySelector("#editYear");
        const bioInput = document.querySelector("#editBio");

        if (nameInput) nameInput.value = nameVal !== "Student User" ? nameVal : "";
        if (instInput) instInput.value = instVal !== "College / University" ? instVal : "";
        if (deptInput) deptInput.value = deptVal !== "Branch / Major" ? deptVal : "";
        if (yearInput) yearInput.value = yearVal;
        if (bioInput) bioInput.value = bioVal !== "Bio details not updated." ? bioVal : "";

        editModal.classList.remove("hidden");
        editModal.classList.add("flex");
      });
    }

    if (editForm) {
      editForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        
        const nameVal = document.querySelector("#editFullName").value.trim();
        const instVal = document.querySelector("#editInstitution").value.trim();
        const deptVal = document.querySelector("#editDepartment").value.trim();
        const yearVal = document.querySelector("#editYear").value.trim();
        const bioVal = document.querySelector("#editBio").value.trim();

        try {
          await updateProfile(auth.currentUser, { displayName: nameVal });

          const userDocRef = doc(db, "users", user.uid);
          await setDoc(userDocRef, {
            displayName: nameVal,
            institution: instVal,
            department: deptVal,
            year: yearVal,
            bio: bioVal,
            email: user.email || "",
            updatedAt: new Date()
          }, { merge: true });

          document.querySelector("#profileName").textContent = nameVal;
          document.querySelector("#profileInstitution").textContent = instVal || "College / University";
          document.querySelector("#profileDepartment").textContent = deptVal || "Branch / Major";
          
          const yearEl = document.querySelector("#profileYear");
          const yearWrapper = document.querySelector("#profileYearWrapper");
          if (yearEl) yearEl.textContent = yearVal;
          if (yearWrapper) {
            if (yearVal) {
              yearWrapper.classList.remove("hidden");
            } else {
              yearWrapper.classList.add("hidden");
            }
          }

          document.querySelector("#profileBio").textContent = bioVal ? `"${bioVal}"` : "Bio details not updated.";
          
          const initials = nameVal.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
          if (profileAvatar) profileAvatar.textContent = initials;
          const navAvatar = document.querySelector("#navbarAvatar");
          if (navAvatar) navAvatar.textContent = initials;

          window.closeEditProfileModal();
          showToast("Profile details updated successfully", true);
        } catch (err) {
          console.error("Error saving profile changes:", err);
          showToast("Failed to update profile: " + err.message, false);
        }
      });
    }

    editModal?.addEventListener("click", (e) => {
      if (e.target === e.currentTarget) {
        window.closeEditProfileModal();
      }
    });

    const shareBtn = document.querySelector("#shareProfileBtn");
    if (shareBtn) {
      shareBtn.addEventListener("click", async () => {
        const shareData = {
          title: "CampusNotes Profile",
          text: `Check out ${document.querySelector("#profileName").textContent}'s academic library profile on CampusNotes!`,
          url: window.location.href
        };

        try {
          if (navigator.share) {
            await navigator.share(shareData);
          } else {
            await navigator.clipboard.writeText(window.location.href);
            showToast("Profile link copied to clipboard", true);
          }
        } catch (err) {
          if (err.name !== "AbortError") {
            console.error("Error sharing profile:", err);
            try {
              await navigator.clipboard.writeText(window.location.href);
              showToast("Profile link copied to clipboard", true);
            } catch (clipboardErr) {
              showToast("Failed to share profile link", false);
            }
          }
        }
      });
    }
  });
};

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

onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  userBookmarks = [];
  
  if (user) {
    try {
      const userDocRef = doc(db, "users", user.uid);
      const userDocSnap = await getDoc(userDocRef);
      if (userDocSnap.exists()) {
        userBookmarks = userDocSnap.data().bookmarks || [];
      }
    } catch (err) {
      console.warn("Could not load user bookmarks on auth change:", err);
    }
  }

  updateAuthNav(user);
  handleRouting();
});

document.querySelectorAll("[data-logout-button]").forEach((button) => {
  button.addEventListener("click", async (e) => {
    e.preventDefault();
    await signOut(auth);
    window.location.href = "index.html";
  });
});

searchInput?.addEventListener("input", applyFilters);
document.querySelector(".search-panel")?.addEventListener("submit", (event) => {
  event.preventDefault();
  applyFilters();
});

window.previewDocument = (event, fileUrl, fileExt, title) => {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  const modal = document.querySelector("#previewModal");
  const modalTitle = document.querySelector("#previewModalTitle");
  const modalDownload = document.querySelector("#previewModalDownload");
  const modalContent = document.querySelector("#previewModalContent");
  const modalLoader = document.querySelector("#previewModalLoader");

  if (!modal || !modalTitle || !modalDownload || !modalContent) return;

  // Set Title and Download Link
  modalTitle.textContent = title;
  modalDownload.href = fileUrl;

  // Reset loader display
  if (modalLoader) modalLoader.classList.remove("hidden");
  modalContent.innerHTML = "";

  // Show Modal
  modal.classList.remove("hidden");
  modal.classList.add("flex");

  // Format url for Office/Google view if needed
  const ext = (fileExt || "").toLowerCase();

  if (["png", "jpg", "jpeg", "webp"].includes(ext)) {
    modalContent.innerHTML = `<img src="${fileUrl}" class="max-w-full max-h-full object-contain mx-auto shadow-sm" onload="document.querySelector('#previewModalLoader')?.classList.add('hidden')"/>`;
  } else if (ext === "pdf") {
    // PDF can be rendered directly using standard HTML iframe
    modalContent.innerHTML = `<iframe src="${fileUrl}" class="w-full h-full border-0 rounded-b-lg" onload="document.querySelector('#previewModalLoader')?.classList.add('hidden')"></iframe>`;
  } else if (["doc", "docx", "ppt", "pptx"].includes(ext)) {
    // Office formats embedded via Microsoft Office View service iframe
    const viewerUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(fileUrl)}`;
    modalContent.innerHTML = `<iframe src="${viewerUrl}" class="w-full h-full border-0 rounded-b-lg" onload="document.querySelector('#previewModalLoader')?.classList.add('hidden')"></iframe>`;
  } else {
    // Fallback if preview format not supported
    modalContent.innerHTML = `
      <div class="flex flex-col items-center justify-center h-full text-center p-6 gap-4">
        <span class="material-symbols-outlined text-6xl text-outline-variant">draft</span>
        <h4 class="font-title-md text-title-md text-on-surface">No Live Preview Available</h4>
        <p class="font-body-md text-body-md text-on-surface-variant max-w-sm">This file format (.${ext}) cannot be previewed live inside the web browser.</p>
        <a href="${fileUrl}" target="_blank" rel="noopener" class="bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container px-6 py-3 rounded-lg border border-outline font-label-sm text-label-sm shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] flex items-center gap-2">
            Download to View <span class="material-symbols-outlined text-[16px]">download</span>
        </a>
      </div>
    `;
    if (modalLoader) modalLoader.classList.add("hidden");
  }
};

window.closePreviewModal = () => {
  const modal = document.querySelector("#previewModal");
  const modalContent = document.querySelector("#previewModalContent");
  if (modal) {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }
  if (modalContent) {
    modalContent.innerHTML = ""; // Clear content to free resources
  }
};

// Close modal when clicking outside preview card
document.querySelector("#previewModal")?.addEventListener("click", (e) => {
  if (e.target === e.currentTarget) {
    window.closePreviewModal();
  }
});

// Toggle Bookmark Feature
window.toggleBookmark = async (event, noteId) => {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  if (!currentUser) {
    window.location.href = "login.html";
    return;
  }

  const index = userBookmarks.indexOf(noteId);
  let isAdding = false;
  
  if (index === -1) {
    userBookmarks.push(noteId);
    isAdding = true;
  } else {
    userBookmarks.splice(index, 1);
  }

  try {
    const userDocRef = doc(db, "users", currentUser.uid);
    await setDoc(userDocRef, { bookmarks: userBookmarks }, { merge: true });

    showToast(isAdding ? "Note saved to bookmarks" : "Bookmark removed successfully", true);

    // Refresh currently active page rendering to reflect changes instantly
    const activeHash = window.location.hash.slice(1) || "home";
    if (activeHash === "home") {
      applyFilters();
    } else if (activeHash === "browse") {
      applySubjectFilters();
    } else if (activeHash === "profile") {
      const savedTab = document.querySelector("#tabSavedNotes");
      const isSavedActive = savedTab?.classList.contains("bg-primary");
      if (isSavedActive) {
        if (typeof window.renderSavedNotes === "function") {
          window.renderSavedNotes();
        }
      } else {
        if (typeof window.renderUserUploads === "function") {
          window.renderUserUploads();
        }
      }
    }
  } catch (err) {
    console.error("Error toggling bookmark:", err);
    showToast("Failed to update bookmarks", false);
  }
};

// SPA Router
const routes = {
  home: {
    sectionId: "homePage",
    title: "CampusNotes - Home",
    setup: () => setupHome()
  },
  browse: {
    sectionId: "browsePage",
    title: "Academic Library - CampusNotes",
    setup: () => setupSubjectPage()
  },
  upload: {
    sectionId: "uploadPage",
    title: "Upload Notes - CampusNotes",
    setup: () => {
      if (!currentUser) {
        window.location.href = "login.html";
      }
    }
  },
  profile: {
    sectionId: "profilePage",
    title: "User Profile - CampusNotes",
    setup: () => {
      if (!currentUser) {
        window.location.href = "login.html";
        return;
      }
      setupProfilePage();
    }
  }
};

window.handleRouting = () => {
  let hash = window.location.hash.slice(1);
  if (!hash) {
    const path = window.location.pathname.toLowerCase();
    if (path.includes("subject.html")) {
      hash = "browse";
    } else if (path.includes("profile.html")) {
      hash = "profile";
    } else {
      hash = "home";
    }
  }
  const route = routes[hash] || routes.home;

  document.title = route.title;

  document.querySelectorAll(".page-view").forEach(section => {
    section.classList.toggle("hidden", section.id !== route.sectionId);
  });

  document.querySelectorAll(".nav-link").forEach(link => {
    const isCurrent = link.getAttribute("data-route") === hash;
    link.classList.toggle("active", isCurrent);
  });

  const mobileNavLinks = document.querySelectorAll("nav.md\\:hidden a");
  mobileNavLinks.forEach(link => {
    const isCurrent = link.getAttribute("data-route") === hash;
    if (isCurrent) {
      link.className = "flex flex-col items-center justify-center bg-secondary-container text-on-secondary-container rounded-xl px-4 py-1 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:scale-95 transition-transform duration-75";
      const icon = link.querySelector(".material-symbols-outlined");
      if (icon) icon.style.fontVariationSettings = "'FILL' 1";
    } else {
      link.className = "flex flex-col items-center justify-center text-on-surface-variant px-4 py-1 hover:text-primary active:scale-95 transition-transform duration-75";
      const icon = link.querySelector(".material-symbols-outlined");
      if (icon) icon.style.fontVariationSettings = "'FILL' 0";
    }
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
  route.setup();
};

window.addEventListener("hashchange", window.handleRouting);
window.addEventListener("load", window.handleRouting);
