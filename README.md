# HảoPC

Web bán máy tính, linh kiện - bài tập lớn môn Công nghệ Web. Làm bằng HTML, CSS, JS thuần, không dùng framework hay server.

## Cách chạy

Mở thư mục bằng VS Code, cài extension Live Server rồi chuột phải `index.html` -> Open with Live Server.

Lưu ý: không mở bằng cách bấm đúp file vì trình duyệt sẽ chặn fetch file json.

## Tài khoản test

- an@example.com / Khach@123
- binh@example.com / Khach@123

Tài khoản và giỏ hàng lưu trong localStorage. Muốn reset thì vào DevTools -> Application -> Local Storage, xoá các key `users`, `currentUser`, `cart_...`.

## Thư mục

- `*.html`: các trang (trang chủ, danh sách, chi tiết, giỏ hàng, đăng nhập, đăng ký, cá nhân)
- `css/style.css`, `js/common.js`: phần dùng chung, mỗi trang có thêm file css/js riêng cùng tên
- `data/`: dữ liệu sản phẩm, danh mục, hãng (json)
- `images/`, `fonts/`: ảnh sản phẩm, font logo
