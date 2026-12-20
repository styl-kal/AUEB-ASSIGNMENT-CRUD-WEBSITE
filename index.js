<<<<<<< HEAD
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
=======

/* button functionality for submition form*/
const revealButton = document.getElementById('revealForm');
const submitForm = document.getElementById('userSubmit');
const closeButton = document.getElementById('closeForm');

closeButton.addEventListener('click', function () {
    submitForm.style.display = 'none';
});

revealButton.addEventListener('click', function () {
    submitForm.style.display = 'block';
});

/* get todays date and display it*/
const dateInput = document.getElementById('regDate');
const date = new Date();
let day = date.getDate();
let month = date.getMonth() + 1;
let year = date.getFullYear();

dateInput.value = `${year}-${month}-${day}`;

console.log(dateInput.value)

/* live validation checks*/

const nameInput = document.getElementById('name');
const nameError = document.getElementById('nameError');
const surnameInput = document.getElementById('surname');
const surnameError = document.getElementById('surnameError');
const greekNamePattern = /^[Α-Ω -]+$/

nameInput.addEventListener("input", function () {

    if (greekNamePattern.test(nameInput.value) && nameInput.value !== "") {
        nameError.textContent = "Έγκυρο";
        nameError.style.color = "green";
    } else {
        nameError.textContent = "Μη έγκυρο";
        nameError.style.color = "red";
    }

});


surnameInput.addEventListener("input", function () {

    if (greekNamePattern.test(surnameInput.value) && surnameInput.value !== "") {
        surnameError.textContent = "Έγκυρο";
        surnameError.style.color = "green";
    } else {
        surnameError.textContent = "Μη έγκυρο";
        surnameError.style.color = "red";
    }

});

/* check email uniqueness */
const emailInput = document.getElementById("email");
const emailError = document.getElementById("emailError");

emailInput.addEventListener("input", function () {
    if (emailInput.checkValidity()) {
        emailError.textContent = ("το email ειναι σωστο");
        emailError.style.color = "green";
    } else {
        emailError.textContent = ('το email ειναι λαθος');
        emailError.style.color = "red";
    }
});

const password = document.getElementById("password");
const confirmationPassword = document.getElementById("conPassword");
const passMatchError = document.getElementById("passwordError");

/* helper function that is used twice to update error message*/
function checkPasswordsMatch(params) {

    if (password.value !== confirmationPassword.value) {
        
        confirmationPassword.setCustomValidity("Ο κωδικος ειναι διαφορετικος");
        passMatchError.textContent = "Ο κωδικος ειναι διαφορετικος";
        passMatchError.style.color = 'red';
        passMatchError.style.display = 'block';
        console.log("error message for not correct con password")
    } else if (password.value == confirmationPassword.value) {
        confirmationPassword.setCustomValidity("");
        passMatchError.style.display = 'none';
        passMatchError.textContent = "Έγκυρο";
        passMatchError.style.color = "green";
        passMatchError.style.display = "block";
    }

}

password.addEventListener("input", function () {

    const hasLength = password.value.length >= 8;
    const hasNumber = /[0-9]/.test(password.value);
    const hasLetter = /[A-Za-zΑ-Ωα-ω]/.test(password.value);
    const hasSymbol = /[!@#$%^&*]/.test(password.value);

    function updateRule(id, valid) {
        const rule = document.getElementById(id);
        rule.textContent = (valid ? "✔ " : "✘ ") + rule.textContent.substring(2);
        rule.style.color = valid ? "green" : "red";
    }

    checkPasswordsMatch();
    updateRule("lengthRule", hasLength);
    updateRule("numberRule", hasNumber);
    updateRule("letterRule", hasLetter);
    updateRule("symbolRule", hasSymbol);
    

    if (hasLength && hasNumber && hasLetter && hasSymbol) {
        password.setCustomValidity("");
    } else {
        password.setCustomValidity("Το password δεν πληροί τους κανόνες ασφαλείας.");
    }
    /* TODO: make check if password and conf password are the same, make submit button not submit until everything is correct*/
});


confirmationPassword.addEventListener("input", checkPasswordsMatch)
/* user and userstore classes */
class User {
    constructor(name, surname, email, role, registrationDate, password) {
        this.id = Date.now() + Math.random();
        this.name = name;
        this.surname = surname;
        this.email = email;
        this.role = role;
        this.registrationDate = registrationDate;
        this.password = password;
    }
}

class UserStro {

    constructor(){
        this.user = JSON.parse(localStorage.getItem("users"))|| [];
    }
}
>>>>>>> 4799c28699b0584e1a6d699b26bf1cf399ae7405
