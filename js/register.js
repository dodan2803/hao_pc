document.addEventListener('DOMContentLoaded', function () {
  if (getCurrentUser()) {
    location.href = getRedirectPage();
    return;
  }

  if (getQueryParam('redirect')) {
    document.getElementById('login-link').href = 'login.html?redirect=' + encodeURIComponent(getQueryParam('redirect'));
  }

  const form = document.getElementById('register-form');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const fullName = form.fullName.value.trim();
    const email = form.email.value.trim().toLowerCase();
    const phone = form.phone.value.trim();
    const password = form.password.value;
    const confirmPassword = form.confirmPassword.value;
    const users = getUsers();

    let emailError = checkEmail(email);
    if (emailError === '') {
      for (let i = 0; i < users.length; i++) {
        if (users[i].email === email) emailError = 'Email này đã được đăng ký.';
      }
    }

    let confirmError = '';
    if (confirmPassword === '') confirmError = 'Vui lòng nhập lại mật khẩu.';
    else if (confirmPassword !== password) confirmError = 'Mật khẩu nhập lại không khớp.';

    const nameError = checkFullName(fullName);
    const phoneError = checkPhone(phone);
    const passwordError = checkPassword(password);

    showError(form, 'fullName', nameError);
    showError(form, 'email', emailError);
    showError(form, 'phone', phoneError);
    showError(form, 'password', passwordError);
    showError(form, 'confirmPassword', confirmError);
    if (nameError || emailError || phoneError || passwordError || confirmError) return;

    let maxId = 0;
    for (let i = 0; i < users.length; i++) {
      if (users[i].id > maxId) maxId = users[i].id;
    }

    const newUser = {
      id: maxId + 1,
      fullName: fullName,
      email: email,
      phone: phone,
      password: password
    };
    users.push(newUser);
    saveUsers(users);

    setCurrentUser(newUser.id);
    location.href = getRedirectPage();
  });
});
