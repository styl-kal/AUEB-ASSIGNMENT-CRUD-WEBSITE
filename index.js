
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