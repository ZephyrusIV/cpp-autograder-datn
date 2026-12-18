# C++ AutoGrader — Hệ thống chấm bài lập trình C++ tự động

Hệ thống web chấm bài lập trình C++ tự động phục vụ giảng dạy và luyện tập thuật toán, tích hợp sandbox **Judge0 CE**, cơ sở dữ liệu **PostgreSQL**, backend **Node.js + Express** (xác thực JWT & phân quyền giảng viên/sinh viên) và giao diện **ReactJS + Pure CSS Material Design 3 (`#0B57D0`) + Material Symbols Rounded + Monaco Editor**.

---

## 1. Kiến trúc 3 phân hệ

```mermaid
flowchart LR
    subgraph Frontend ["1. Frontend (/frontend — Port 5173)"]
        StudentUI["Sinh viên: Danh sách bài tập, Monaco Editor C++,\nKết quả chấm & Lịch sử nộp bài"]
        AdminUI["Giảng viên (/admin): CRUD bài tập,\nUpload test case .txt & Theo dõi bài nộp"]
    end

    subgraph Backend ["2. Backend API (/backend — Port 3000)"]
        Express["Node.js + Express REST API\nJWT Auth (bcryptjs) · RBAC · Multer"]
    end

    subgraph Infra ["3. Hạ tầng Docker (/judge0)"]
        AppDB[("App PostgreSQL 16\nPort 5432\nusers, problems, test_cases, submissions")]
        J0Server["Judge0 CE 1.13.1 API\nPort 2358 (privileged: true)"]
        subgraph J0Internal ["Docker Internal Network (isolated)"]
            J0Worker["Judge0 Worker (isolate sandbox)"]
            J0DB[("Judge0 Postgres")]
            J0Redis[("Judge0 Redis")]
        end
    end

    StudentUI -->|"HTTP/JSON + Bearer JWT"| Express
    AdminUI -->|"HTTP/JSON + multipart/form-data"| Express
    Express -->|"pg Pool (5432)"| AppDB
    Express -->|"Async POST (wait=false) + Polling (2358)"| J0Server
    J0Server <--> J0Redis
    J0Server <--> J0DB
    J0Worker <--> J0Redis
    J0Worker <--> J0DB
```

| Phân hệ | Thư mục | Công nghệ chính | Cổng mặc định |
| --- | --- | --- | --- |
| **Judger & Database** | `/judge0` | Docker Compose, Judge0 CE `1.13.1`, Redis `7.2.4`, PostgreSQL `16.2` (nội bộ, cách ly), App PostgreSQL `16-alpine` | Judge0: `2358` · App DB: `5432` |
| **Backend API** | `/backend` | Node.js (ESM), Express, `pg`, `bcryptjs`, `jsonwebtoken`, `multer`, `cors`, `express-rate-limit` | `3000` |
| **Frontend Web UI** | `/frontend` | Vite, React, Pure CSS Material Design 3 (Light & Dark Mode `#0B57D0`), Material Symbols Rounded, `@monaco-editor/react`, `react-router-dom` | `5173` |

---

## 2. Cấu trúc thư mục dự án

```text
D:\DATN\
├── judge0/                     # Docker Compose cho Judge0 CE + App PostgreSQL
│   ├── docker-compose.yml
│   ├── judge0.conf.example
│   └── .env.example
├── backend/                    # REST API, migration/seed SQL và script kiểm thử
│   ├── sql/                    # 001_init.sql, 002_seed.sql (10 bài C++), 003_auth_users.sql
│   ├── src/                    # config, db, middleware, routes, services
│   ├── scripts/                # test-grader.js (AC/WA/TLE/CE), verify-seed-problems.js (10/10 AC)
│   └── .env.example
├── frontend/                   # Giao diện sinh viên & phân hệ quản trị giảng viên (MD3 Pure CSS)
│   ├── src/                    # api, context, components, pages, styles (MD3 tokens), utils
│   └── .env.example
├── demo-testcases/             # Bộ dữ liệu mẫu phục vụ demo upload .txt trên /admin
│   └── palindrome/
├── AGENTS.md
└── README.md
```

---

## 3. Lưu ý quan trọng về Judge0 trên Windows Docker Desktop (WSL2 / cgroup v2)

Image chính thức `judge0/judge0:1.13.1` sử dụng sandbox **`isolate 1.8.1`**, vốn mặc định gọi cờ `--cg` yêu cầu cây **cgroup v1** (`/sys/fs/cgroup/memory/...`). Trên Windows chạy **Docker Desktop + WSL2** sử dụng thuần **cgroup v2**, nếu giữ cấu hình mặc định, worker của Judge0 sẽ trả về lỗi `Status 13 (Internal Error): Failed to create control group`.

**Cách cấu hình đã áp dụng sẵn trong `judge0/judge0.conf.example`:**
1. Giữ `privileged: true` cho cả 2 service `server` và `worker` trong `judge0/docker-compose.yml` để `isolate` thiết lập namespace/sandbox đúng chuẩn.
2. Bật 2 cờ cấu hình chính thức của Judge0 CE trong `judge0/judge0.conf`:
   ```env
   ENABLE_PER_PROCESS_AND_THREAD_TIME_LIMIT=true
   ENABLE_PER_PROCESS_AND_THREAD_MEMORY_LIMIT=true
   ```
   Khi cả 2 cờ này là `true`, Judge0 chuyển sang giới hạn tài nguyên trực tiếp theo tiến trình/luồng (`-t`, `-w`, `-m` của `isolate`) mà vẫn đo chính xác thời gian chạy (`time`) và bộ nhớ (`max-rss`) trên **đúng image chính thức `judge0/judge0:1.13.1`** và tương thích hoàn toàn với WSL2 cgroup v2.
3. Database và Redis nội bộ của Judge0 được đặt trong mạng `judge0_internal` (`internal: true`) và không publish cổng ra máy host, tránh xung đột cổng `5432` với PostgreSQL của ứng dụng (`app-db`).

---

## 4. Hướng dẫn cài đặt & khởi chạy

### Yêu cầu môi trường
- **Docker Desktop** (đã bật WSL2 backend)
- **Node.js** `>= 18` (khuyến nghị LTS mới nhất)
- *Lưu ý trên Windows PowerShell*: Nếu hệ thống chặn chạy script `npm.ps1` do ExecutionPolicy, hãy dùng `npm.cmd` thay cho `npm`.

### Bước 1: Tạo file cấu hình từ các file `.example`

Chạy tại thư mục gốc `D:\DATN`:

```powershell
Copy-Item judge0\.env.example judge0\.env
Copy-Item judge0\judge0.conf.example judge0\judge0.conf
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Mở và cập nhật các mật khẩu / khóa bí mật khớp nhau trước khi chạy:
- `judge0\.env` (`APP_DB_PASSWORD`) khớp với `backend\.env` (`DB_PASSWORD`).
- `judge0\judge0.conf`: đặt `REDIS_PASSWORD` và `POSTGRES_PASSWORD` (không để trống).
- `backend\.env`: đặt `JWT_SECRET` (khóa ký JWT), kiểm tra `CORS_ORIGIN=http://localhost:5173` và các ngưỡng `RATE_LIMIT_*` (mặc định `15 req / 15 phút` cho Auth và `30 req / phút` cho chấm/chạy thử).
- `frontend\.env`: kiểm tra `VITE_API_BASE_URL=http://localhost:3000`.

### Bước 2: Khởi chạy Docker Compose (Judge0 + App PostgreSQL)

```powershell
# Khởi động DB và Redis trước
docker compose -f judge0\docker-compose.yml up -d db redis app-db

# Khởi động Judge0 API server và worker
docker compose -f judge0\docker-compose.yml up -d server worker

# Kiểm tra trạng thái container và Judge0 API
docker compose -f judge0\docker-compose.yml ps
Invoke-RestMethod http://localhost:2358/about
```

### Bước 3: Cài đặt dependencies & khởi tạo cơ sở dữ liệu

```powershell
npm.cmd --prefix backend install
npm.cmd --prefix backend run db:init
npm.cmd --prefix frontend install
```

Lệnh `db:init` hoàn toàn **idempotent** (có thể chạy lại nhiều lần mà không trùng dữ liệu): tự động tạo 4 bảng (`users`, `problems`, `test_cases`, `submissions`), nạp sẵn **10 bài tập C++ cơ bản** (mỗi bài gồm test mẫu và test ẩn) và 2 tài khoản demo.

### Bước 4: Khởi chạy Backend và Frontend

Mở 2 cửa sổ terminal riêng:

```powershell
# Terminal 1 — Backend API (http://localhost:3000)
npm.cmd --prefix backend start

# Terminal 2 — Frontend Web UI (http://localhost:5173)
npm.cmd --prefix frontend run dev
```

Truy cập ứng dụng tại **http://localhost:5173**.

### Dừng hệ thống

- Nhấn `Ctrl + C` tại 2 terminal chạy Backend và Frontend.
- Dừng các container Docker (giữ nguyên dữ liệu volume):
  ```powershell
  docker compose -f judge0\docker-compose.yml down
  ```
- *(Chỉ khi muốn xóa sạch dữ liệu database để khởi tạo lại từ đầu)*:
  ```powershell
  docker compose -f judge0\docker-compose.yml down -v
  ```

---

## 5. Tài khoản Demo

Sau khi chạy `npm.cmd --prefix backend run db:init`, hệ thống tạo sẵn 2 tài khoản:

| Vai trò | Tên đăng nhập | Mật khẩu | Họ tên hiển thị | Quyền hạn |
| --- | --- | --- | --- | --- |
| **Giảng viên (`admin`)** | `admin` | `Admin@123` | Giảng viên Quản trị | Toàn quyền truy cập `/admin` (quản lý bài tập, upload test `.txt`, xem test ẩn, theo dõi bài nộp) |
| **Sinh viên (`student`)** | `student` | `Student@123` | Nguyễn Văn A | Xem danh sách bài, làm bài & nộp code C++, xem lịch sử cá nhân (bị chặn `403` ở `/admin`) |

*(Sinh viên mới cũng có thể tự đăng ký tài khoản tại trang `/register`.)*

---

## 6. Kiểm thử tự động

Đảm bảo Docker Judge0 và Backend (`http://localhost:3000`) đang chạy, sau đó chạy:

```powershell
# 1. Kiểm thử hồi quy 4 trạng thái chấm bài (AC, WA, TLE, CE) trên bài #1 A + B Problem
npm.cmd --prefix backend run test:grader

# 2. Kiểm chứng lời giải C++ chuẩn đạt AC cho toàn bộ 10/10 bài tập đã seed trên Judge0
npm.cmd --prefix backend run test:seed

# 3. Kiểm tra đóng gói production cho Frontend
npm.cmd --prefix frontend run build
```

---

## 7. Hướng dẫn Demo Upload Test Case `.txt` trên `/admin`

Thư mục `demo-testcases/palindrome/` chuẩn bị sẵn bài **"Kiểm tra chuỗi đối xứng (Palindrome)"** (chưa seed vào DB) để giảng viên trình diễn trực tiếp tính năng tạo bài và upload cặp file `.txt`:

1. Đăng nhập bằng tài khoản **`admin`** / **`Admin@123`** và mở **`/admin`**.
2. Ở tab **Quản lý bài tập**, nhấn **Thêm bài tập mới** và dán nội dung từ `demo-testcases/palindrome/de_bai.txt`.
3. Chuyển sang tab **Quản lý Test case**, chọn bài vừa tạo, chế độ **Upload file `.txt`**:
   - Upload `01_in.txt` + `01_out.txt` -> tích chọn `is_sample` (Test mẫu 1).
   - Upload `02_in.txt` + `02_out.txt` -> tích chọn `is_sample` (Test mẫu 2).
   - Upload `03_in.txt` + `03_out.txt` -> **bỏ chọn** `is_sample` (Test ẩn 1).
4. Đăng xuất, đăng nhập tài khoản **`student`** / **`Student@123`**, mở bài vừa tạo (xác nhận chỉ thấy 2 test mẫu), nộp lời giải C++ và kiểm tra kết quả **AC** rồi quay lại tab **Theo dõi bài nộp** ở `/admin`.

*(Backend tự động loại bỏ UTF-8 BOM nếu có và chuẩn hóa ký tự xuống dòng CRLF `\r\n` sang LF `\n` khi đọc file `.txt` upload từ Windows.)*

---

## 8. Tóm tắt API chính

| Nhóm | Endpoint | Quyền truy cập | Mô tả |
| --- | --- | --- | --- |
| **Health** | `GET /api/health` | Public | Kiểm tra trạng thái Backend & kết nối DB |
| **Auth** | `POST /api/auth/register` | Public | Đăng ký tài khoản `student` |
| **Auth** | `POST /api/auth/login` | Public | Đăng nhập, trả về JWT token & thông tin user |
| **Auth** | `GET /api/auth/me` | Bearer JWT | Lấy thông tin người dùng hiện tại |
| **Problems** | `GET /api/problems` | Public / Optional JWT | Danh sách bài tập kèm `user_status` (`AC` / `ATTEMPTED` / `null`) cho tài khoản đang đăng nhập |
| **Problems** | `GET /api/problems/:id` | Public | Chi tiết đề bài kèm **chỉ các test mẫu (`is_sample = true`)** |
| **Run Code** | `POST /api/run` | Public (Rate-limited) | Chạy thử mã nguồn C++ với `stdin` tùy chỉnh trên Judge0 (trả `stdout`/`stderr`/`compile_output`, **không** lưu DB) |
| **Submissions** | `POST /api/submissions` | Public / Optional JWT (Rate-limited) | Gửi bài C++ chấm bất đồng bộ qua Judge0 (tối ưu **Fail-fast CE**), lưu DB (`user_id` nếu đã đăng nhập) |
| **Submissions** | `GET /api/submissions?problem_id=...` | Optional JWT | Lịch sử các lần nộp gần nhất của chính tài khoản đang đăng nhập (`[]` nếu chưa đăng nhập) |
| **Submissions** | `GET /api/submissions/:id` | Optional JWT | Chi tiết một lần nộp bài (chặn `403` nếu không phải chủ sở hữu hoặc `admin`) |
| **Admin** | `GET /api/admin/stats` | JWT + `admin` | Thống kê tổng quan (tổng bài tập, sinh viên, lượt nộp, phân bố AC/WA/TLE/CE/RE và tỷ lệ AC theo bài) |
| **Admin** | `GET/POST /api/admin/problems`, `PUT/DELETE /api/admin/problems/:id` | JWT + `admin` | Quản lý bài tập (xóa an toàn trong transaction) |
| **Admin** | `GET/POST /api/admin/problems/:id/test-cases`, `DELETE /api/admin/test-cases/:id` | JWT + `admin` | Xem cả test mẫu & ẩn, thêm JSON hoặc **Upload 1 cặp / hàng loạt file `.txt`** |
| **Admin** | `GET /api/admin/submissions` | JWT + `admin` | Theo dõi toàn bộ lượt nộp của sinh viên (lọc theo `problem_id`, `status`, hỗ trợ **Xuất CSV UTF-8 BOM** cho Excel) |

### Tính năng nổi bật (Ưu tiên 5 & Ưu tiên 6)
- **Sample Test Diff khi WA**: Tự động so sánh 2 cột *"Kết quả mong đợi"* vs *"Chương trình của bạn in ra"* và tô sáng dòng lệch cho test mẫu (`is_sample = true`), đồng thời **bảo mật tuyệt đối** không lộ dữ liệu test ẩn (`is_sample = false`).
- **Bulk Upload `.txt`**: Chọn nhiều file `.txt` cùng lúc (ví dụ trọn bộ 6 file trong `demo-testcases/palindrome/`), tự động ghép cặp theo tiền tố tên file, chọn `is_sample` từng cặp và tải lên tuần tự.
- **Thống kê Pure SVG trên `/admin`**: Biểu đồ Donut phân bố `AC`/`WA`/`TLE`/`CE`/`RE` và biểu đồ cột ngang tỷ lệ AC theo từng bài tập bằng Pure SVG + MD3 CSS Tokens (không cài thư viện chart ngoài).
- **Tiện ích IDE & Code-splitting**: Thanh kéo **Resizable Split-Pane** (`28%–62%`, lưu `localStorage`, nhấp đúp đặt lại), phím tắt Monaco Editor **`Ctrl + Enter`** (Chạy thử) & **`Ctrl + Shift + Enter`** (Nộp bài), nút **Nạp code** từ Lịch sử nộp bài (`GET /api/submissions/:id`), và tách chunk theo route bằng `React.lazy` + `Suspense`.
- **Chạy thử (`POST /api/run`)**: Cho phép sinh viên tự nhập `stdin` và kiểm tra `stdout`/`stderr`/lỗi biên dịch GCC ngay dưới Monaco Editor mà không ảnh hưởng lịch sử nộp bài.
- **Fail-fast Compilation Error**: Khi nộp bài, hệ thống chấm test đầu tiên trước; nếu gặp `CE` thì dừng ngay không gửi các test còn lại sang Judge0.
- **Đánh dấu "Đã giải" & Chip tiến độ**: Hiển thị biểu tượng `check_circle` / `pending` và chip `"Đã giải X / Y bài"` theo từng tài khoản.
- **Bảo vệ Rate Limiting (`express-rate-limit`)**: Chống spam đăng nhập/đăng ký (`15 req / 15 phút`) và nộp/chạy bài (`30 req / phút`), trả HTTP `429` kèm thông báo tiếng Việt.
- **Xuất bảng điểm CSV**: Xuất đúng danh sách đang lọc ở `/admin` với UTF-8 BOM (`\uFEFF`) và tách riêng 2 cột `Test đạt`, `Tổng test` tương thích chuẩn Microsoft Excel.
- **MD3 Dark Mode**: Nút chuyển giao diện Sáng/Tối (`dark_mode` / `light_mode`) trên Top App Bar, lưu `localStorage` (`cpp_autograder_theme`) và nạp sớm trong `<head>` không nháy trắng.
