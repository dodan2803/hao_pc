/* =====================================================================
 * register.js – ĐĂNG KÝ (Người 4)
 * Kiểm tra từng ô, kiểm tra email chưa ai dùng, lưu tài khoản mới vào
 * localStorage (mật khẩu lưu dạng băm), rồi tự đăng nhập luôn.
 * ===================================================================== */

// Kiểm tra cả form, trả về true nếu hợp lệ. Lỗi hiện ngay dưới từng ô.
function validateRegisterForm(form) {
  const values = {
    fullName: form.elements.fullName.value,
    email: form.elements.email.value.trim().toLowerCase(),
    phone: form.elements.phone.value,
    password: form.elements.password.value,
    confirmPassword: form.elements.confirmPassword.value
  };

  const errors = {
    fullName: validateFullName(values.fullName),
    email: validateEmail(values.email),
    phone: validatePhone(values.phone),
    password: validatePassword(values.password),
    confirmPassword: ''
  };

  if (!errors.email && getUsers().some(u => u.email === values.email)) {
    errors.email = 'Email này đã được đăng ký.';
  }
  if (!values.confirmPassword) errors.confirmPassword = 'Vui lòng nhập lại mật khẩu.';
  else if (values.confirmPassword !== values.password) errors.confirmPassword = 'Mật khẩu nhập lại không khớp.';

  Object.keys(errors).forEach(name => setFieldError(form, name, errors[name]));
  return Object.values(errors).every(msg => msg === '');
}

document.addEventListener('DOMContentLoaded', () => {
  if (getCurrentUser()) {
    window.location.replace(getRedirectTarget());
    return;
  }

  const form = document.getElementById('register-form');
  const redirect = getQueryParam('redirect');
  if (redirect) {
    document.getElementById('login-link').href = 'login.html?redirect=' + encodeURIComponent(redirect);
  }

  form.addEventListener('input', e => setFieldError(form, e.target.name, ''));

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!validateRegisterForm(form)) {
      form.querySelector('.is-invalid').focus(); // đưa con trỏ tới ô lỗi đầu tiên
      return;
    }

    const users = getUsers();
    const newUser = {
      // id mới = id lớn nhất hiện có + 1
      id: users.reduce((max, u) => Math.max(max, u.id), 0) + 1,
      fullName: form.elements.fullName.value.trim(),
      email: form.elements.email.value.trim().toLowerCase(),
      phone: form.elements.phone.value.trim(),
      passwordHash: sha256(form.elements.password.value)  // KHÔNG lưu mật khẩu gốc
    };
    users.push(newUser);
    saveUsers(users);

    setCurrentUser(newUser.id); // đăng ký xong tự đăng nhập
    window.location.href = getRedirectTarget();
  });
});
