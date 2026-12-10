/* =====================================================================
 * login.js – ĐĂNG NHẬP (Người 4)
 * Kiểm tra email + mật khẩu (so sánh chuỗi băm SHA-256) với danh sách
 * tài khoản trong localStorage. Đúng thì lưu id người dùng vào
 * localStorage rồi quay về trang ghi trong ?redirect= (nếu có).
 * ===================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // Đã đăng nhập rồi thì không cần ở trang này nữa
  if (getCurrentUser()) {
    window.location.replace(getRedirectTarget());
    return;
  }

  const form = document.getElementById('login-form');
  const formError = document.getElementById('login-error');
  const redirect = getQueryParam('redirect');

  // Bị chuyển tới từ trang khác (VD: bấm "Thêm vào giỏ" khi chưa đăng nhập)
  if (redirect) {
    document.getElementById('login-notice').hidden = false;
    // Sang trang đăng ký vẫn mang theo ?redirect= để đăng ký xong quay lại đúng chỗ
    document.getElementById('register-link').href = 'register.html?redirect=' + encodeURIComponent(redirect);
  }

  // Gõ lại vào ô nào thì xoá lỗi của ô đó
  form.addEventListener('input', e => {
    setFieldError(form, e.target.name, '');
    formError.textContent = '';
  });

  form.addEventListener('submit', e => {
    e.preventDefault(); // chặn trình duyệt gửi form, tự xử lý bằng JS
    const email = form.elements.email.value.trim().toLowerCase();
    const password = form.elements.password.value;

    // 1. Kiểm tra đã nhập đủ chưa
    const emailError = validateEmail(email);
    const passwordError = password ? '' : 'Vui lòng nhập mật khẩu.';
    setFieldError(form, 'email', emailError);
    setFieldError(form, 'password', passwordError);
    if (emailError || passwordError) return;

    // 2. Tìm tài khoản có email này và chuỗi băm mật khẩu trùng khớp
    const user = getUsers().find(u => u.email === email && u.passwordHash === sha256(password));
    if (!user) {
      // Không nói rõ sai email hay sai mật khẩu, để người lạ không dò được email nào có tài khoản
      formError.textContent = 'Email hoặc mật khẩu không đúng.';
      form.elements.password.value = '';
      form.elements.password.focus();
      return;
    }

    // 3. Lưu người đang đăng nhập rồi chuyển trang
    setCurrentUser(user.id);
    window.location.href = getRedirectTarget();
  });
});
