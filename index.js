const STORAGE_KEY = "users";

class User {
  constructor(name, surname, email, role, registrationDate, password, id = null) {
    this.id = id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    this.name = name;
    this.surname = surname;
    this.email = email;
    this.role = role;
    this.registrationDate = registrationDate;
    // Μόνο για την εκπαιδευτική εργασία: σε πραγματική εφαρμογή δεν αποθηκεύουμε password εδώ.
    this.password = password;
  }
}

class UserStore {
  constructor() { this.users = this.load(); }

  load() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (!Array.isArray(data)) return [];
      return data.map(u => new User(u.name, u.surname, u.email, u.role, u.registrationDate, u.password, u.id));
    } catch (error) {
      console.error("Αδυναμία ανάγνωσης χρηστών από το localStorage:", error);
      return [];
    }
  }

  save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.users)); }
  add(user) { this.users.push(user); this.save(); return user; }
  getById(id) { return this.users.find(user => String(user.id) === String(id)) || null; }

  emailExists(email, excludeId = null) {
    const normalized = email.trim().toLowerCase();
    return this.users.some(user => user.email.trim().toLowerCase() === normalized &&
      (excludeId === null || String(user.id) !== String(excludeId)));
  }

  search(keyword = "", role = "All") {
    const term = normalizeText(keyword);
    return this.users.filter(user => {
      const roleMatches = role === "All" || user.role === role;
      const textMatches = !term || [user.name, user.surname, user.email].some(value => normalizeText(value).includes(term));
      return roleMatches && textMatches;
    });
  }

  update(id, changes) {
    const user = this.getById(id);
    if (!user) return false;
    Object.assign(user, changes);
    this.save();
    return true;
  }

  remove(id) {
    const oldLength = this.users.length;
    this.users = this.users.filter(user => String(user.id) !== String(id));
    if (this.users.length === oldLength) return false;
    this.save();
    return true;
  }
}

function normalizeText(value) {
  return String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ς/g, "σ").trim();
}

const store = new UserStore();
const $ = id => document.getElementById(id);
const dialog = $("formDialog");
const form = $("userSubmit");
const nameInput = $("name");
const surnameInput = $("surname");
const emailInput = $("email");
const roleInput = $("role");
const dateInput = $("regDate");
const passwordInput = $("password");
const confirmInput = $("conPassword");
const searchInput = $("search");
const roleFilter = $("roleFilter");
const usersBody = $("usersBody");
const noResults = $("noResults");
const sortButtons = document.querySelectorAll(".sort-btn");
let editingId = null;

function todayISO() {
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}
function formatDate(value) {
  if (!value) return "";
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}
function showMessage(element, message, valid) {
  element.textContent = message;
  element.classList.toggle("valid", valid);
  element.classList.toggle("invalid", !valid && message !== "");
}

function validateGreek(input, messageElement, fieldName) {
  const value = input.value.trim();
  const valid = value !== "" && /^[Α-Ω]+(?:[ -][Α-Ω]+)*$/.test(value);
  input.setCustomValidity(value && !valid ? `${fieldName}: χρησιμοποιήστε κεφαλαία ελληνικά χωρίς τόνους.` : "");
  showMessage(messageElement, !value ? "" : valid ? "Έγκυρο" : "Χρησιμοποιήστε κεφαλαία ελληνικά χωρίς τόνους.", valid);
}
function validateName() { validateGreek(nameInput, $("nameError"), "Όνομα"); }
function validateSurname() { validateGreek(surnameInput, $("surnameError"), "Επώνυμο"); }

function validateEmail() {
  const value = emailInput.value.trim();
  emailInput.setCustomValidity("");
  if (!value) { showMessage($("emailError"), "", false); return; }
  if (emailInput.validity.typeMismatch || !emailInput.validity.valid) {
    showMessage($("emailError"), "Μη έγκυρη μορφή email.", false);
  } else if (store.emailExists(value, editingId)) {
    emailInput.setCustomValidity("Το email χρησιμοποιείται ήδη.");
    showMessage($("emailError"), "Το email χρησιμοποιείται ήδη.", false);
  } else {
    showMessage($("emailError"), "Έγκυρο", true);
  }
}

function setRule(id, valid) {
  const item = $(id);
  const description = item.textContent.slice(2);
  item.textContent = `${valid ? "✔" : "✘"} ${description}`;
  item.classList.toggle("valid", valid);
  item.classList.toggle("invalid", !valid);
}

function validatePasswords() {
  const pass = passwordInput.value;
  const confirmation = confirmInput.value;
  const keepExisting = editingId !== null && pass === "" && confirmation === "";
  const lengthOK = pass.length >= 8;
  const numberOK = /[0-9]/.test(pass);
  const letterOK = /[A-Za-zΑ-Ωα-ωΆ-Ώά-ώ]/.test(pass);
  const symbolOK = /[!@#$%^&*]/.test(pass);
  setRule("lengthRule", keepExisting || lengthOK);
  setRule("numberRule", keepExisting || numberOK);
  setRule("letterRule", keepExisting || letterOK);
  setRule("symbolRule", keepExisting || symbolOK);

  passwordInput.setCustomValidity("");
  confirmInput.setCustomValidity("");
  if (keepExisting) {
    passwordInput.required = false;
    confirmInput.required = false;
    showMessage($("passwordError"), "", false);
    showMessage($("passwordErrorMatch"), "", false);
    return;
  }
  passwordInput.required = true;
  confirmInput.required = true;
  if (pass && !(lengthOK && numberOK && letterOK && symbolOK)) {
    passwordInput.setCustomValidity("Το password δεν πληροί όλους τους κανόνες.");
    showMessage($("passwordError"), "Το password δεν πληροί όλους τους κανόνες.", false);
  } else if (pass) {
    showMessage($("passwordError"), "Έγκυρο", true);
  } else {
    showMessage($("passwordError"), "", false);
  }
  if (confirmation && pass !== confirmation) {
    confirmInput.setCustomValidity("Τα password δεν ταιριάζουν.");
    showMessage($("passwordErrorMatch"), "Τα password δεν ταιριάζουν.", false);
  } else if (confirmation) {
    showMessage($("passwordErrorMatch"), "Έγκυρο", true);
  } else {
    showMessage($("passwordErrorMatch"), "", false);
  }
}

function validateOtherFields() {
  showMessage($("roleError"), roleInput.checkValidity() ? "Έγκυρο" : "Επιλέξτε ρόλο.", roleInput.checkValidity());
  showMessage($("dateError"), dateInput.value ? "Έγκυρο" : "Συμπληρώστε ημερομηνία.", dateInput.checkValidity());
}
function validateAll() {
  validateName(); validateSurname(); validateEmail(); validatePasswords(); validateOtherFields();
}

function openForm(user = null) {
  form.reset();
  editingId = user ? user.id : null;
  const editing = Boolean(user);
  $("formTitle").textContent = editing ? "Επεξεργασία χρήστη" : "Προσθήκη χρήστη";
  $("submitBtn").textContent = editing ? "Αποθήκευση αλλαγών" : "Προσθήκη χρήστη";
  if (editing) {
    nameInput.value = user.name;
    surnameInput.value = user.surname;
    emailInput.value = user.email;
    roleInput.value = user.role;
    dateInput.value = user.registrationDate;
  } else {
    dateInput.value = todayISO();
  }
  passwordInput.required = !editing;
  confirmInput.required = !editing;
  $("passwordHint").hidden = !editing;
  validateAll();
  dialog.showModal();
}
function closeForm() { dialog.close(); }

$("revealForm").addEventListener("click", () => openForm());
$("closeForm").addEventListener("click", closeForm);
$("cancelForm").addEventListener("click", closeForm);
dialog.addEventListener("click", event => { if (event.target === dialog) closeForm(); });
dialog.addEventListener("close", () => { editingId = null; });

nameInput.addEventListener("input", validateName);
surnameInput.addEventListener("input", validateSurname);
emailInput.addEventListener("input", validateEmail);
roleInput.addEventListener("change", validateOtherFields);
dateInput.addEventListener("input", validateOtherFields);
passwordInput.addEventListener("input", validatePasswords);
confirmInput.addEventListener("input", validatePasswords);

form.addEventListener("submit", event => {
  event.preventDefault();
  validateAll();
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }
  const data = {
    name: nameInput.value.trim(), surname: surnameInput.value.trim(),
    email: emailInput.value.trim(), role: roleInput.value,
    registrationDate: dateInput.value
  };
  if (editingId !== null) {
    if (passwordInput.value) data.password = passwordInput.value;
    store.update(editingId, data);
  } else {
    store.add(new User(data.name, data.surname, data.email, data.role, data.registrationDate, passwordInput.value));
  }
  closeForm();
  renderTable();
});

let sortKey = null;
let sortDirection = "asc";
function compareUsers(a, b) {
  const result = sortKey === "registrationDate"
    ? a.registrationDate.localeCompare(b.registrationDate)
    : a[sortKey].localeCompare(b[sortKey], "el", { sensitivity: "base" });
  return sortDirection === "asc" ? result : -result;
}
function getVisibleUsers() {
  const result = store.search(searchInput.value, roleFilter.value);
  if (sortKey) result.sort(compareUsers);
  return result;
}
function createCell(value) {
  const cell = document.createElement("td");
  cell.textContent = value;
  return cell;
}
function createActionButton(label, action, id, className) {
  const button = document.createElement("button");
  button.type = "button"; button.textContent = label;
  button.dataset.action = action; button.dataset.id = id; button.className = className;
  return button;
}
function renderTable() {
  const users = getVisibleUsers();
  usersBody.replaceChildren();
  noResults.hidden = users.length > 0;
  users.forEach(user => {
    const row = document.createElement("tr");
    row.append(createCell(user.name), createCell(user.surname), createCell(user.email),
      createCell(user.role), createCell(formatDate(user.registrationDate)));
    const actions = document.createElement("td");
    actions.className = "actions";
    actions.append(createActionButton("Επεξεργασία", "edit", user.id, "btn-edit"),
      createActionButton("Διαγραφή", "delete", user.id, "btn-delete"));
    row.append(actions);
    usersBody.append(row);
  });
  sortButtons.forEach(button => {
    const active = button.dataset.sort === sortKey;
    button.closest("th").setAttribute("aria-sort", active ? (sortDirection === "asc" ? "ascending" : "descending") : "none");
    button.querySelector(".sort-icon").textContent = active ? (sortDirection === "asc" ? "▲" : "▼") : "⇅";
  });
}

sortButtons.forEach(button => button.addEventListener("click", () => {
  const key = button.dataset.sort;
  if (sortKey === key) sortDirection = sortDirection === "asc" ? "desc" : "asc";
  else { sortKey = key; sortDirection = "asc"; }
  renderTable();
}));
searchInput.addEventListener("input", renderTable);
roleFilter.addEventListener("change", renderTable);
usersBody.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const user = store.getById(button.dataset.id);
  if (!user) return;
  if (button.dataset.action === "edit") openForm(user);
  if (button.dataset.action === "delete" && confirm(`Είστε σίγουροι ότι θέλετε να διαγράψετε τον χρήστη ${user.name} ${user.surname};`)) {
    store.remove(user.id);
    renderTable();
  }
});

renderTable();
