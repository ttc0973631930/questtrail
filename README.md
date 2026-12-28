# Quest Trail + MySQL
Cần: Node.js 18+ và MySQL 8 (hoặc MariaDB).
1. `mysql -u root -p < schema.sql`
2. Trong MySQL: `CREATE USER 'questtrail'@'localhost' IDENTIFIED BY 'mật-khẩu'; GRANT ALL ON questtrail.* TO 'questtrail'@'localhost';`
3. Đổi tên `.env.example` thành `.env`, điền mật khẩu.
4. `npm install`, `npm run seed`, `npm start`
5. Mở http://localhost:3000, đăng nhập `admin@questtrail.demo` với ADMIN_PASSWORD.

Đưa lên mạng: bắt buộc dùng HTTPS. Điểm số do trình duyệt gửi lên nên chưa chống gian lận.
Toàn bộ câu hỏi (kể cả Toán) và sách nằm trong MySQL; seed-data.json chỉ dùng để nạp lần đầu.

## Trang quản trị: http://localhost:3000/admin.html
Quản lý tài khoản, câu hỏi, sách và nội dung trang (tiêu đề, cấp bậc, avatar, loại quiz, hình nền, "bạn có biết").
Nếu đã cài bản trước: chạy lại `schema.sql`, xoá dữ liệu bảng questions và books (`TRUNCATE questions; TRUNCATE books;`, mất câu hỏi tự thêm), rồi `npm run seed`.

## Trang quản trị
Mở http://localhost:3000/admin.html (hoặc nút 🛠️ Quản trị trên website) để quản lý câu hỏi, truyện, tài khoản và nội dung khác.
`npm run seed` nạp dữ liệu mẫu từ seed-data.json vào các bảng còn trống. Cài mới nên dùng một cơ sở dữ liệu trống.
