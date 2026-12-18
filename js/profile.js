function updateCurrentUser(fullName, phone, password) {
  const current = getCurrentUser();
  const users = getUsers();
  for (let i = 0; i < users.length; i++) {
    if (users[i].id === current.id) {
      if (fullName) users[i].fullName = fullName;
      if (phone) users[i].phone = phone;
      if (password) users[i].password = password;
    }
  }
  saveUsers(users);
}

function renderSummary() {
  const user = getCurrentUser();
  const words = user.fullName.trim().split(' ');
  document.getElementById('profile-avatar').textContent = words[words.length - 1][0].toUpperCase();
  document.getElementById('profile-name').textContent = user.fullName;
  document.getElementById('profile-email').textContent = user.email + ' · ' + user.phone;
}

document.addEventListener('DOMContentLoaded', function () {
  const user = getCurrentUser();
  if (!user) {
    goToLogin();
    return;
  }

  const infoForm = document.getElementById('info-form');
  const passwordForm = document.getElementById('password-form');

  renderSummary();
  document.getElementById('info-email').value = user.email;
  infoForm.fullName.value = user.fullName;
  infoForm.phone.value = user.phone;

  infoForm.addEventListener('submit', function (e) {
    e.preventDefault();
    const fullName = infoForm.fullName.value.trim();
    const phone = infoForm.phone.value.trim();
    const nameError = checkFullName(fullName);
    const phoneError = checkPhone(phone);
    showError(infoForm, 'fullName', nameError);
    showError(infoForm, 'phone', phoneError);
    if (nameError || phoneError) return;

    updateCurrentUser(fullName, phone, null);
    renderSummary();
    renderHeader();
    showToast('Đã lưu thông tin.');
  });

  passwordForm.addEventListener('submit', function (e) {
    e.preventDefault();
    const oldPassword = passwordForm.oldPassword.value;
    const newPassword = passwordForm.newPassword.value;
    const confirmPassword = passwordForm.confirmPassword.value;

    let oldError = '';
    if (oldPassword === '') oldError = 'Vui lòng nhập mật khẩu hiện tại.';
    else if (oldPassword !== getCurrentUser().password) oldError = 'Mật khẩu hiện tại không đúng.';

    let newError = checkPassword(newPassword);
    if (newError === '' && newPassword === oldPassword) newError = 'Mật khẩu mới phải khác mật khẩu cũ.';

    let confirmError = '';
    if (confirmPassword === '') confirmError = 'Vui lòng nhập lại mật khẩu mới.';
    else if (confirmPassword !== newPassword) confirmError = 'Mật khẩu nhập lại không khớp.';

    showError(passwordForm, 'oldPassword', oldError);
    showError(passwordForm, 'newPassword', newError);
    showError(passwordForm, 'confirmPassword', confirmError);
    if (oldError || newError || confirmError) return;

    updateCurrentUser(null, null, newPassword);
    passwordForm.reset();
    showToast('Đã đổi mật khẩu.');
  });

  document.getElementById('profile-logout').onclick = logout;
});
