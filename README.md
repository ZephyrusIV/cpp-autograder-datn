# C++ AutoGrader — Hệ thống chấm bài lập trình C++ tự động

![React](https://img.shields.io/badge/React-19-0B57D0?style=for-the-badge&logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-0B57D0?style=for-the-badge&logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-0B57D0?style=for-the-badge&logo=postgresql&logoColor=white)
![Judge0 CE](https://img.shields.io/badge/Judge0%20CE-1.13.1-0B57D0?style=for-the-badge&logo=cplusplus&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-0B57D0?style=for-the-badge&logo=docker&logoColor=white)
![Material Design 3](https://img.shields.io/badge/Material%20Design%203-Pure%20CSS-0B57D0?style=for-the-badge&logo=materialdesign&logoColor=white)

Hệ thống web chấm bài lập trình C++ tự động phục vụ giảng dạy và luyện tập thuật toán, tích hợp sandbox **Judge0 CE**, cơ sở dữ liệu **PostgreSQL**, backend **Node.js + Express** (xác thực JWT & phân quyền giảng viên/sinh viên) và giao diện **ReactJS + Pure CSS Material Design 3 (`#0B57D0`) + Material Symbols Rounded + Monaco Editor**.

[Giao diện](#giao-diện-hệ-thống) · [Kiến trúc](#1-kiến-trúc-3-phân-hệ) · [Cài đặt](#4-hướng-dẫn-cài-đặt--khởi-chạy) · [Kiểm thử & Benchmark](#6-kiểm-thử-tự-động) · [Hướng dẫn Demo](#7-hướng-dẫn-demo-upload-test-case-txt-trên-admin) · [API](#8-tóm-tắt-api-chính)

---

## Giao diện hệ thống

| Trải nghiệm Sinh viên & IDE | Quản trị Giảng viên (`/admin`) |
| :---: | :---: |
| ![IDE Split-Pane Light Mode](docs/screenshots/01-ide-split-light.png)<br />**IDE Split-Pane (Light Mode)** — Monaco Editor C++, khung Chạy thử tùy chỉnh & Console thu gọn được | ![Thống kê Pure SVG /admin](docs/screenshots/04-admin-stats-light.png)<br />**Thống kê Pure SVG (`/admin`)** — Biểu đồ Donut phân bố kết quả & thanh tiến độ tỷ lệ AC thuần CSS |
| ![Sample Test Diff khi WA](docs/screenshots/02-sample-diff-wa.png)<br />**Sample Test Diff khi WA** — So sánh 2 cột dòng lệch trên test mẫu, ẩn tuyệt đối dữ liệu test ẩn | ![Bulk Upload .txt](docs/screenshots/05-admin-bulk-upload.png)<br />**Bulk Upload `.txt`** — Tự động ghép cặp `*_in.txt`/`*_out.txt`, cảnh báo file lẻ & chọn `is_sample` từng cặp |
| ![Danh sách bài tập Dark Mode](docs/screenshots/03-problem-list-dark.png)<br />**Danh sách bài & MD3 Dark Mode** — Đánh dấu *Đã giải*, chip tiến độ & lọc độ khó | ![Theo dõi bài nộp & Phân trang Dark Mode](docs/screenshots/06-admin-pagination-dark.png)<br />**Theo dõi bài nộp & Phân trang (Dark Mode)** — Lọc bài/trạng thái, xem mã nguồn & Xuất CSV Excel |
| ![Đề bài Markdown & KaTeX](docs/screenshots/07-solve-markdown-katex.png)<br />**Đề bài Markdown & KaTeX** — Công thức toán LaTeX sắc nét, an toàn XSS & xem trước trực tiếp | ![Bảng điểm & Tiến độ Sinh viên](docs/screenshots/08-admin-gradebook-light.png)<br />**Bảng điểm & Tiến độ Sinh viên (`/admin`)** — Thanh tiến độ giải bài, điểm thang 10, tìm kiếm & xuất CSV |

---

## 1. Kiến trúc 3 phân hệ

```mermaid
flowchart LR
    subgraph Frontend ["1. Frontend (/frontend — Port 5173)"]
        StudentUI["Sinh viên: Danh sách bài tập, Monaco Editor C++,\nKết quả chấm & Lịch sử nộp bài"]
        AdminUI["Giảng viên (/admin): CRUD bài tập, Upload .txt,\nTheo dõi bài nộp, Bảng điểm & Thống kê"]
    end

    subgraph Backend ["2. Backend API (/backend — Port 3000)"]
        Express["Node.js + Express REST API\nJWT Auth · RBAC · Multer · Concurrency Queue"]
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
    Express -->|"Batch API + Fail-fast CE (2358)"| J0Server
    J0Server <--> J0Redis
    J0Server <--> J0DB
    J0Worker <--> J0Redis
    J0Worker <--> J0DB
```

| Phân hệ | Thư mục | Công nghệ chính | Cổng mặc định |
| --- | --- | --- | --- |
| **Judger & Database** | `/judge0` | Docker Compose, Judge0 CE `1.13.1`, Redis `7.2.4`, PostgreSQL `16.2` (nội bộ, cách ly), App PostgreSQL `16-alpine` | Judge0: `2358` · App DB: `5432` |
| **Backend API** | `/backend` | Node.js (ESM), Express, `pg`, `bcryptjs`, `jsonwebtoken`, `multer`, `cors`, `helmet`, `compression`, `express-rate-limit` | `3000` |
| **Frontend Web UI** | `/frontend` | Vite, React, Pure CSS Material Design 3 (Light & Dark Mode `#0B57D0`), Material Symbols Rounded, `@monaco-editor/react`, `react-markdown` + `KaTeX`, `react-router-dom` | `5173` |

---

## 2. Cấu trúc thư mục dự án

```text
cpp-autograder-datn/
├── judge0/                     # Docker Compose cho Judge0 CE + App PostgreSQL
│   ├── docker-compose.yml
│   ├── judge0.conf.example
│   └── .env.example
├── backend/                    # REST API, migration/seed SQL và script kiểm thử
│   ├── sql/                    # 001_init.sql .. 005_markdown_descriptions.sql (10 bài C++ Markdown/LaTeX)
│   ├── src/                    # config, db, middleware, routes, services, utils (Concurrency Queue, CSV)
│   ├── scripts/                # test-grader.js, verify-seed-problems.js, benchmark-grader.js
│   └── .env.example
├── frontend/                   # Giao diện sinh viên & phân hệ quản trị giảng viên (MD3 Pure CSS)
│   ├── src/                    # api, context, components, pages, styles (MD3 tokens), utils
│   └── .env.example
├── demo-testcases/             # Bộ dữ liệu mẫu phục vụ demo upload .txt trên /admin
│   └── palindrome/
├── docs/
│   └── screenshots/            # Ảnh chụp giao diện minh họa cho README.md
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

Chạy tại thư mục gốc dự án (`cpp-autograder-datn/`):

```powershell
Copy-Item judge0\.env.example judge0\.env
Copy-Item judge0\judge0.conf.example judge0\judge0.conf
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Mở và cập nhật các mật khẩu / khóa bí mật khớp nhau trước khi chạy:
- `judge0\.env` (`APP_DB_PASSWORD`) khớp với `backend\.env` (`DB_PASSWORD`).
- `judge0\judge0.conf`: đặt `REDIS_PASSWORD` và `POSTGRES_PASSWORD` (không để trống).
- `backend\.env`: đặt `JWT_SECRET` (khóa ký JWT), kiểm tra `CORS_ORIGIN=http://localhost:5173`, các biến hiệu năng Judge0 (`JUDGE0_USE_BATCH=true`, `JUDGE0_BATCH_CHUNK_SIZE=20`, `GRADER_CONCURRENCY=4`) và các ngưỡng `RATE_LIMIT_*` (mặc định `15 req / 15 phút` cho Auth và `30 req / phút` cho chấm/chạy thử).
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
| **Giảng viên (`admin`)** | `admin` | `Admin@123` | Giảng viên Quản trị | Toàn quyền truy cập `/admin` (quản lý bài tập, upload test `.txt`, xem test ẩn, theo dõi bài nộp, bảng điểm, thống kê & xuất CSV) |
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

# 3. Đo tải Benchmark chấm đồng thời (mặc định --concurrency=10, kèm đo Fail-fast CE & tự dọn bản ghi tạm)
npm.cmd --prefix backend run test:benchmark

# 4. Kiểm tra đóng gói production cho Frontend
npm.cmd --prefix frontend run build
```

### Kết quả Benchmark đối chứng A/B

Đo tải thực tế qua `npm.cmd --prefix backend run test:benchmark` (`--concurrency=10` bài nộp AC đồng thời + `1` lượt Fail-fast CE, bài `#1 A + B Problem` gồm 5 test cases, `GRADER_CONCURRENCY=4`):

| Chỉ số | `JUDGE0_USE_BATCH=false` | `JUDGE0_USE_BATCH=true` | Chênh lệch |
| --- | --- | --- | --- |
| Thành công / Lỗi / HTTP 429 | `10 / 0 / 0` | `10 / 0 / 0` | Ổn định (`0` lỗi) |
| Tổng thời gian (`Total Wall Time`) | `18603.1 ms` | `16271.6 ms` | **-12.5%** |
| Throughput | `0.54 req/s` | `0.61 req/s` | **+13.0%** |
| Độ trễ Min / Avg | `6822.0 / 12630.3 ms` | `4090.6 / 10552.2 ms` | **-40.0% / -16.5%** |
| Độ trễ P50 / P95 / Max | `13318.1 / 18599.6 / 18599.6 ms` | `12271.8 / 16268.5 / 16268.5 ms` | **-7.9% / -12.5%** |
| Fail-fast CE (`0/5`) | `1283.8 ms` | `1292.1 ms` | ~1.29s |

*(Script tự động xóa sạch toàn bộ bản ghi submission tạm do phiên benchmark tạo ra sau khi đo xong.)*

---

## 7. Hướng dẫn Demo Upload Test Case `.txt` trên `/admin`

Thư mục `demo-testcases/palindrome/` chuẩn bị sẵn bài **"Kiểm tra chuỗi đối xứng (Palindrome)"** (chưa seed vào DB) để giảng viên trình diễn trực tiếp tính năng tạo bài và upload cặp file `.txt`:

1. Đăng nhập bằng tài khoản **`admin`** / **`Admin@123`** và mở **`/admin`**.
2. Ở tab **Quản lý bài tập**, nhấn **Thêm bài tập mới** và dán nội dung từ `demo-testcases/palindrome/de_bai.txt`.
3. Chuyển sang tab **Quản lý Test case**, chọn bài vừa tạo (mặc định ở chế độ **Upload hàng loạt (.txt)**):
   - Chọn cùng lúc toàn bộ các file trong `demo-testcases/palindrome/` — hệ thống tự động ghép thành **3 cặp** (`01`, `02`, `03`) và cảnh báo bỏ qua file lẻ `de_bai.txt`.
   - Tích chọn `is_sample` (**Mẫu**) cho cặp `01` & `02`, để trống (**Ẩn**) cho cặp `03`, rồi bấm **Tải lên tất cả**.
   - *(Ngoài ra, hệ thống vẫn hỗ trợ chế độ **1 cặp .txt** và **Nhập tay** ngay trên thanh chuyển chế độ.)*
4. Đăng xuất, đăng nhập tài khoản **`student`** / **`Student@123`**, mở bài vừa tạo (xác nhận chỉ thấy 2 test mẫu), nộp lời giải C++ và kiểm tra kết quả **AC** rồi quay lại tab **Theo dõi bài nộp** ở `/admin`.

*(Backend tự động loại bỏ UTF-8 BOM nếu có và chuẩn hóa ký tự xuống dòng CRLF `\r\n` sang LF `\n` khi đọc file `.txt` upload từ Windows.)*

---

## 8. Tóm tắt API chính

| Nhóm | Endpoint | Quyền truy cập | Mô tả |
| --- | --- | --- | --- |
| **Health** | `GET /api/health` | Public | Kiểm tra trạng thái Backend & kết nối DB |
| **Auth** | `POST /api/auth/register` | Public (Rate-limited) | Đăng ký tài khoản `student` |
| **Auth** | `POST /api/auth/login` | Public (Rate-limited) | Đăng nhập, trả về JWT token & thông tin user |
| **Auth** | `GET /api/auth/me` | Bearer JWT | Lấy thông tin người dùng hiện tại |
| **Problems** | `GET /api/problems` | Public / Optional JWT | Danh sách bài tập kèm `user_status` (`AC` / `ATTEMPTED` / `null`) cho tài khoản đang đăng nhập |
| **Problems** | `GET /api/problems/:id` | Public | Chi tiết đề bài kèm **chỉ các test mẫu (`is_sample = true`)** |
| **Run Code** | `POST /api/run` | Public (Rate-limited) | Chạy thử mã nguồn C++ với `stdin` tùy chỉnh trên Judge0 (trả `stdout`/`stderr`/`compile_output`, **không** lưu DB) |
| **Submissions** | `POST /api/submissions` | Public / Optional JWT (Rate-limited) | Gửi bài C++ chấm bất đồng bộ qua Judge0 (**Batch API + Fail-fast CE + Concurrency Queue**), lưu DB (`user_id` nếu đã đăng nhập) |
| **Submissions** | `GET /api/submissions?problem_id=...` | Optional JWT | Lịch sử các lần nộp gần nhất của chính tài khoản đang đăng nhập (`[]` nếu chưa đăng nhập) |
| **Submissions** | `GET /api/submissions/:id` | Optional JWT | Chi tiết một lần nộp bài (chặn `403` nếu không phải chủ sở hữu hoặc `admin`) |
| **Admin** | `GET /api/admin/stats` | JWT + `admin` | Thống kê tổng quan (tổng bài tập, sinh viên, lượt nộp, phân bố AC/WA/TLE/CE/RE và tỷ lệ AC theo bài) |
| **Admin** | `GET /api/admin/gradebook` | JWT + `admin` | Bảng điểm & tiến độ toàn bộ sinh viên (`?q=...`), điểm thang 10, số bài đã giải/đang thử, tỷ lệ AC |
| **Admin** | `GET/POST /api/admin/problems`, `PUT/DELETE /api/admin/problems/:id` | JWT + `admin` | Quản lý bài tập (xóa an toàn trong transaction) |
| **Admin** | `GET/POST /api/admin/problems/:id/test-cases`, `DELETE /api/admin/test-cases/:id` | JWT + `admin` | Xem cả test mẫu & ẩn, thêm JSON hoặc **Upload 1 cặp / hàng loạt file `.txt`** |
| **Admin** | `GET /api/admin/submissions` | JWT + `admin` | Theo dõi bài nộp của sinh viên có **phân trang (`page`, `limit`)**, lọc theo `problem_id`, `status` |
| **Admin** | `GET /api/admin/submissions/export` | JWT + `admin` | **Xuất CSV trọn bộ** theo bộ lọc `problem_id`/`status` (UTF-8 BOM, chống CSV Formula Injection, tối đa 10.000 dòng) |

---

## 9. Tính năng nổi bật

### Trải nghiệm Sinh viên & IDE
- **Đề bài Markdown & Công thức toán KaTeX**: Hiển thị sắc nét định dạng Markdown GFM (heading, bảng, code block `JetBrains Mono`) và công thức LaTeX (`$inline$`, `$$display$$`) trên cả Light & Dark Mode, an toàn XSS tuyệt đối (không `rehype-raw`) và tự nạp theo lazy chunk.
- **Phím tắt toàn trang làm bài**: `Ctrl + Enter` (Chạy thử) và `Ctrl + Shift + Enter` (Nộp bài) hoạt động trên toàn trang làm bài (kể cả khi con trỏ đang focus trong ô `stdin`), tự động tạm dừng khi hộp thoại xác nhận đang mở.
- **Bố cục IDE Split-Pane linh hoạt**: **Resizable Split-Pane ngang** (`28%–62%`) kết hợp **thanh kéo dọc chỉnh chiều cao khung Console** (gộp 2 tab *Chạy thử* / *Kết quả chấm*, thu gọn/mở rộng được, lưu `localStorage`, nhấp đúp đặt lại mặc định).
- **Hộp thoại xác nhận đặt lại code mẫu**: Mở hộp thoại MD3 xác nhận khi bấm *Đặt lại code mẫu* lúc mã nguồn đã thay đổi, tránh bấm nhầm mất bài đang làm.
- **Sample Test Diff khi WA**: So sánh 2 cột *"Kết quả mong đợi"* vs *"Chương trình của bạn in ra"* bằng font `JetBrains Mono` và tô sáng dòng lệch cho test mẫu (`is_sample = true`).
- **Nạp code từ Lịch sử & Chạy thử tùy chỉnh**: Nạp lại mã nguồn các lần nộp trước (`GET /api/submissions/:id`) vào Monaco Editor; chạy thử với `stdin` tự nhập (`POST /api/run`) xem `stdout`/`stderr`/lỗi biên dịch GCC mà không ảnh hưởng lịch sử nộp bài.
- **Đánh dấu "Đã giải" & MD3 Dark Mode**: Hiển thị trạng thái `Đã giải` / `Đã thử`, chip tiến độ `"Đã giải X / Y bài"` theo tài khoản và nút chuyển Sáng/Tối (`cpp_autograder_theme`, nạp sớm trong `<head>` không nháy trắng).

### Tiện ích Giảng viên (`/admin`)
- **Soạn thảo Markdown/LaTeX có Xem trước trực tiếp**: Chuyển đổi nhanh *Soạn thảo / Xem trước* bằng KaTeX ngay trong form thêm/sửa bài tập (an toàn không crash khi gõ dở cú pháp toán).
- **Bảng điểm & Tiến độ Sinh viên (`Bảng điểm sinh viên`)**: Tổng hợp toàn bộ sinh viên (`LEFT JOIN` không bỏ sót sinh viên chưa nộp), thanh tiến độ giải bài, điểm thang 10, tỷ lệ AC, tìm kiếm có debounce và xuất bảng điểm CSV.
- **Bulk Upload `.txt`**: Chọn nhiều file `.txt` cùng lúc, tự động ghép cặp theo tiền tố tên file, cảnh báo file lẻ chưa ghép được, tùy chọn `is_sample` riêng từng cặp và tải lên tuần tự (kèm chế độ *1 cặp `.txt`* và *Nhập tay*).
- **Phân trang & Xuất CSV trọn bộ theo bộ lọc**: Hỗ trợ `page`/`limit` trên bảng Theo dõi bài nộp và nút *Xuất CSV* gọi `GET /api/admin/submissions/export` tải toàn bộ bản ghi khớp bộ lọc (UTF-8 BOM `\uFEFF`, tách riêng 2 cột `Test đạt` / `Tổng test`, chống **CSV Formula Injection**).
- **Hộp thoại MD3 xác nhận thao tác xóa**: Xác nhận an toàn trước khi xóa bài tập hoặc xóa test case (hiển thị rõ STT và phân loại Mẫu/Ẩn).
- **Thống kê tổng quan**: Biểu đồ Donut phân bố `AC`/`WA`/`TLE`/`CE`/`RE` (và `IE` nếu có) bằng **Pure SVG** kết hợp **thanh tiến độ tỷ lệ AC theo bài tập thuần CSS** (không cài thư viện biểu đồ ngoài).

### Hiệu năng & Bảo mật
- **Judge0 Batch API + Fail-fast CE**: Chấm `testCases[0]` trước để dừng ngay khi `CE`; nếu biên dịch thành công và `JUDGE0_USE_BATCH=true`, gom toàn bộ các test còn lại qua `POST/GET /submissions/batch` (tự động chia chunk `<= 20`) giúp giảm mạnh số HTTP round-trip.
- **Hàng đợi giới hạn đồng thời (Concurrency Queue)**: Semaphore FIFO thuần JS theo `GRADER_CONCURRENCY=4` giúp xếp hàng mượt khi nhiều sinh viên nộp đồng thời mà không gây quá tải Judge0.
- **Gia cố Production & DB Indexes**: Bảo vệ HTTP headers bằng `helmet`, nén phản hồi gzip bằng `compression`, giới hạn JSON body (`256 KB`), giới hạn `source_code` / `stdin` (`<= 64 KB`), chỉ mục tổng hợp PostgreSQL (`004_perf_indexes.sql`) và script đo tải `test:benchmark`.
- **Bảo vệ Rate Limiting (`express-rate-limit`)**: Giới hạn tần suất đăng nhập/đăng ký (`15 req / 15 phút`) và nộp/chạy bài (`30 req / phút`), trả HTTP `429` kèm thông báo tiếng Việt.
- **Cách ly dữ liệu theo `user_id`**: Lịch sử nộp bài, trạng thái đã giải và bản nháp `localStorage` được tách biệt hoàn toàn theo từng tài khoản; chặn `403` khi truy cập bài nộp của người khác.
- **Bảo mật dữ liệu test ẩn tuyệt đối ở Backend**: Không bao giờ trả về `input`, `expected_output`, `actual_output` hay `stdout` của test ẩn (`is_sample = false`) ở mọi endpoint sinh viên/công khai.
- **Code-splitting theo route**: Tách chunk riêng cho `ProblemSolvePage` và `AdminPage` bằng `React.lazy` + `Suspense` giúp tải nhanh trang danh sách bài tập.
