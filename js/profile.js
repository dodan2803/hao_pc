/* =====================================================================
 * profile.js – THÔNG TIN CÁ NHÂN (Người 4)
 * Chỉ vào được khi đã đăng nhập.
 *   - Sửa họ tên, số điện thoại
 *   - Đổi mật khẩu: phải nhập đúng mật khẩu hiện tại
 * ===================================================================== */

// Sửa tài khoản đang đăng nhập trong mảng users rồi lưu lại
function updateCurrentUser(changes) {
  const current = getCurrentUser();
  const users = getUsers().map(u => (u.id === current.id ? { ...u, ...changes } : u));
  saveUsers(users);
}

// Chữ cái đầu của tên cuối: "Nguyễn Văn An" -> "A"
function getInitial(fullName) {
  const words = fullName.trim().split(/\s+/);
  return words[words.length - 1].charAt(0).toUpperCase();
}

function renderSummary() {
  const user = getCurrentUser();
  document.getElementById('profile-avatar').textContent = getInitial(user.fullName);
  document.getElementById('profile-name').textContent = user.fullName; // textContent: an toàn, không cần escape
  document.getElementById('profile-email').textContent = user.email + ' · ' + user.phone;
}

function fillInfoForm(form) {
  const user = getCurrentUser();
  document.getElementById('info-email').value = user.email;
  form.elements.fullName.value = user.fullName;
  form.elements.phone.value = user.phone;
}

/* ---------- Sửa họ tên, số điện thoại ---------- */
function handleInfoSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const fullNameError = validateFullName(form.elements.fullName.value);
  const phoneError = validatePhone(form.elements.phone.value);
  setFieldError(form, 'fullName', fullNameError);
  setFieldError(form, 'phone', phoneError);
  if (fullNameError || phoneError) return;

  updateCurrentUser({
    fullName: form.elements.fullName.value.trim(),
    phone: form.elements.phone.value.trim()
  });
  renderSummary();
  renderHeader(); // tên trên header đổi theo (hàm ở common.js)
  showToast('Đã lưu thông tin.');
}

/* ---------- Đổi mật khẩu ---------- */
function handlePasswordSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const user = getCurrentUser();
  const oldPassword = form.elements.oldPassword.value;
  const newPassword = form.elements.newPassword.value;
  const confirmPassword = form.elements.confirmPassword.value;

  const errors = { oldPassword: '', newPassword: validatePassword(newPassword), confirmPassword: '' };

  // So sánh chuỗi băm của mật khẩu vừa nhập với chuỗi băm đang lưu
  if (!oldPassword) errors.oldPassword = 'Vui lòng nhập mật khẩu hiện tại.';
  else if (sha256(oldPassword) !== user.passwordHash) errors.oldPassword = 'Mật khẩu hiện tại không đúng.';

  if (!errors.newPassword && newPassword === oldPassword) errors.newPassword = 'Mật khẩu mới phải khác mật khẩu hiện tại.';

  if (!confirmPassword) errors.confirmPassword = 'Vui lòng nhập lại mật khẩu mới.';
  else if (confirmPassword !== newPassword) errors.confirmPassword = 'Mật khẩu nhập lại không khớp.';

  Object.keys(errors).forEach(name => setFieldError(form, name, errors[name]));
  if (Object.values(errors).some(Boolean)) return;

  updateCurrentUser({ passwordHash: sha256(newPassword) });
  form.reset();
  showToast('Đã đổi mật khẩu.');
}

document.addEventListener('DOMContentLoaded', () => {
  // Chưa đăng nhập: sang login, đăng nhập xong quay lại trang này
  if (!getCurrentUser()) {
    redirectToLogin();
    return;
  }

  const infoForm = document.getElementById('info-form');
  const passwordForm = document.getElementById('password-form');

  renderSummary();
  fillInfoForm(infoForm);

  infoForm.addEventListener('submit', handleInfoSubmit);
  passwordForm.addEventListener('submit', handlePasswordSubmit);
  [infoForm, passwordForm].forEach(form =>
    form.addEventListener('input', e => setFieldError(form, e.target.name, '')));

  document.getElementById('profile-logout').addEventListener('click', logout);
});
