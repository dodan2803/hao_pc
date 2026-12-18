document.addEventListener('DOMContentLoaded', function () {
  if (getCurrentUser()) {
    location.href = getRedirectPage();
    return;
  }

  if (getQueryParam('redirect')) {
    document.getElementById('login-notice').hidden = false;
    document.getElementById('register-link').href = 'register.html?redirect=' + encodeURIComponent(getQueryParam('redirect'));
  }

  const form = document.getElementById('login-form');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const email = form.email.value.trim().toLowerCase();
    const password = form.password.value;

    const emailError = checkEmail(email);
    let passwordError = '';
    if (password === '') passwordError = 'Vui lòng nhập mật khẩu.';
    showError(form, 'email', emailError);
    showError(form, 'password', passwordError);
    if (emailError || passwordError) return;

    const users = getUsers();
    let user = null;
    for (let i = 0; i < users.length; i++) {
      if (users[i].email === email && users[i].password === password) {
        user = users[i];
      }
    }

    if (!user) {
      document.getElementById('login-error').textContent = 'Email hoặc mật khẩu không đúng.';
      form.password.value = '';
      return;
    }

    setCurrentUser(user.id);
    location.href = getRedirectPage();
  });
});
