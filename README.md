# HảoPC – Web bán máy tính, linh kiện (web tĩnh)

Bài tập lớn môn Công nghệ Web. Chỉ dùng HTML, CSS, JavaScript thuần: không framework, không server, không cơ sở dữ liệu.

## Chạy thử

1. Mở thư mục `shop-static` bằng VS Code.
2. Cài extension **Live Server**, bấm chuột phải vào `index.html` → **Open with Live Server**.

Không mở file bằng cách bấm đúp (đường dẫn `file://`), vì trình duyệt chặn `fetch` đọc file JSON.

## Tài khoản dùng thử

| Email | Mật khẩu |
|---|---|
| an@example.com | Khach@123 |
| binh@example.com | Khach@123 |

Tài khoản, người đang đăng nhập và giỏ hàng nằm trong `localStorage` của trình duyệt. Muốn làm lại từ đầu: DevTools → Application → Local Storage → xoá các khoá bắt đầu bằng `haopc_`.

## Cấu trúc

```
index.html        Trang chủ
products.html     Danh sách sản phẩm (lọc, tìm, phân trang)
product.html      Chi tiết sản phẩm
cart.html         Giỏ hàng
login.html, register.html, profile.html   Tài khoản
css/style.css     CSS chung        css/<trang>.css   CSS riêng
js/common.js      JS dùng chung    js/<trang>.js     JS riêng
data/             categories.json, brands.json, products.json
images/           favicon, ảnh sản phẩm
fonts/            font logo Baloo 2 (chạy được khi không có mạng)
```
