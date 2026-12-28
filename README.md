# Quest Trail + MySQL

Cần: Node.js 18+ và MySQL 8 (hoặc MariaDB).

1. Tạo database: `mysql -u root -p < schema.sql`
2. Đăng nhập MySQL bằng tài khoản quản trị (`mysql -u root -p`), rồi chạy các lệnh sau. Thay `mật-khẩu-của-bạn` bằng mật khẩu bạn chọn:
   ```sql
   CREATE USER IF NOT EXISTS 'questtrail'@'localhost' IDENTIFIED BY 'mật-khẩu-của-bạn';
   ALTER USER 'questtrail'@'localhost' IDENTIFIED BY 'mật-khẩu-của-bạn';
   GRANT ALL ON questtrail.* TO 'questtrail'@'localhost';
   ```
3. Trong `.env`, đặt `DB_USER=questtrail`, `DB_PASSWORD` đúng bằng mật khẩu vừa dùng, và `DB_NAME=questtrail`. Không dùng nguyên các giá trị mẫu trong `.env.example`.
4. `npm install`, `npm run seed`, `npm start`
5. Mở http://localhost:3000, đăng nhập `admin@questtrail.demo` với ADMIN_PASSWORD.

Nếu gặp `ER_ACCESS_DENIED_ERROR`, thường mật khẩu trong `.env` không trùng mật khẩu MySQL hoặc tài khoản `questtrail` đã tồn tại với mật khẩu cũ. Chạy lại `ALTER USER` ở trên bằng tài khoản quản trị, cập nhật `DB_PASSWORD` cho khớp, rồi khởi động lại ứng dụng.

Đưa lên mạng: bắt buộc dùng HTTPS. Điểm số do trình duyệt gửi lên nên chưa chống gian lận.
Toán được tạo bằng công thức trong mã; câu hỏi Toán bạn thêm được lưu trong bảng questions.
