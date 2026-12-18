-- Idempotent migration: standardize descriptions of the 10 seeded C++ problems to Markdown + LaTeX (KaTeX)
-- Does NOT modify problem titles or any test_cases records.

UPDATE problems
SET description = E'### Yêu cầu\nCho hai số nguyên $A$ và $B$. Hãy tính và in ra tổng:\n\n$$S = A + B$$\n\n### Dữ liệu vào (Input)\n- Một dòng duy nhất chứa hai số nguyên $A$ và $B$ cách nhau bởi dấu cách.\n\n### Kết quả (Output)\n- Một số nguyên duy nhất là giá trị $A + B$.\n\n### Ràng buộc\n- $-10^9 \\le A, B \\le 10^9$\n- Độ phức tạp gợi ý: $O(1)$ (khuyến nghị dùng kiểu `long long`).'
WHERE title = 'A + B Problem';

UPDATE problems
SET description = E'### Yêu cầu\nCho một số nguyên không âm $N$. Hãy kiểm tra xem $N$ có phải là **số nguyên tố** hay không.\n\nSố nguyên tố là số nguyên lớn hơn $1$ chỉ có đúng hai ước dương là $1$ và chính nó.\n\n### Dữ liệu vào (Input)\n- Một dòng duy nhất chứa số nguyên không âm $N$.\n\n### Kết quả (Output)\n- In ra `YES` nếu $N$ là số nguyên tố, ngược lại in ra `NO`.\n\n### Ràng buộc\n- $0 \\le N \\le 10^9$\n- Độ phức tạp gợi ý: $O(\\sqrt{N})$.'
WHERE title = 'Kiểm tra số nguyên tố';

UPDATE problems
SET description = E'### Yêu cầu\nCho số nguyên dương $N$ và dãy gồm $N$ số nguyên $a_1, a_2, \\dots, a_N$. Hãy tìm giá trị lớn nhất trong dãy:\n\n$$M = \\max_{1 \\le i \\le N} a_i$$\n\n### Dữ liệu vào (Input)\n- Dòng đầu tiên chứa số nguyên dương $N$.\n- Dòng thứ hai chứa $N$ số nguyên $a_1, a_2, \\dots, a_N$ cách nhau bởi dấu cách.\n\n### Kết quả (Output)\n- Một số nguyên duy nhất là giá trị lớn nhất $M$.\n\n### Ràng buộc\n- $1 \\le N \\le 10^5$\n- $-10^9 \\le a_i \\le 10^9$\n- Độ phức tạp gợi ý: $O(N)$.'
WHERE title = 'Tìm số lớn nhất trong mảng';

UPDATE problems
SET description = E'### Yêu cầu\nCho một số nguyên dương $Y$ biểu diễn năm theo lịch Gregory. Hãy kiểm tra xem $Y$ có phải là **năm nhuận** hay không.\n\nNăm $Y$ là năm nhuận nếu thỏa mãn điều kiện:\n\n$$(Y \\bmod 400 = 0) \\lor (Y \\bmod 4 = 0 \\land Y \\bmod 100 \\ne 0)$$\n\n### Dữ liệu vào (Input)\n- Một dòng duy nhất chứa số nguyên dương $Y$.\n\n### Kết quả (Output)\n- In ra `YES` nếu $Y$ là năm nhuận, ngược lại in ra `NO`.\n\n### Ràng buộc\n- $1 \\le Y \\le 10^9$\n- Độ phức tạp gợi ý: $O(1)$.'
WHERE title = 'Kiểm tra năm nhuận';

UPDATE problems
SET description = E'### Yêu cầu\nCho một số nguyên không âm $N$. Hãy tính và in ra giai thừa $N!$, được định nghĩa như sau:\n\n$$N! = \\begin{cases} 1 & \\text{nếu } N = 0 \\\\ 1 \\times 2 \\times \\dots \\times N & \\text{nếu } N \\ge 1 \\end{cases}$$\n\n### Dữ liệu vào (Input)\n- Một dòng duy nhất chứa số nguyên không âm $N$.\n\n### Kết quả (Output)\n- Một số nguyên duy nhất là giá trị $N!$.\n\n### Ràng buộc & Lưu ý\n- $0 \\le N \\le 20$\n- Kết quả $20! \\approx 2.43 \\times 10^{18}$ vượt phạm vi `int` 32-bit, cần dùng kiểu `long long` (64-bit).\n- Độ phức tạp gợi ý: $O(N)$.'
WHERE title = 'Tính giai thừa N!';

UPDATE problems
SET description = E'### Yêu cầu\nCho hai số nguyên dương $a$ và $b$. Hãy tìm **ước chung lớn nhất** $\\gcd(a, b)$ của $a$ và $b$.\n\nThuật toán Euclid dựa trên tính chất:\n\n$$\\gcd(a, b) = \\gcd(b, a \\bmod b), \\quad \\gcd(a, 0) = a$$\n\n### Dữ liệu vào (Input)\n- Một dòng duy nhất chứa hai số nguyên dương $a$ và $b$ cách nhau bởi dấu cách.\n\n### Kết quả (Output)\n- Một số nguyên dương duy nhất là $\\gcd(a, b)$.\n\n### Ràng buộc\n- $1 \\le a, b \\le 10^9$\n- Độ phức tạp gợi ý: $O(\\log(\\min(a, b)))$.'
WHERE title = 'Ước chung lớn nhất (GCD)';

UPDATE problems
SET description = E'### Yêu cầu\nCho một dòng chuỗi ký tự $S$ có thể chứa chữ cái, chữ số, ký tự đặc biệt và khoảng trắng ở giữa chuỗi (không có khoảng trắng thừa ở đầu và cuối dòng).\n\nHãy đảo ngược thứ tự toàn bộ các ký tự trong chuỗi $S$ và in ra kết quả.\n\n### Dữ liệu vào (Input)\n- Một dòng duy nhất chứa chuỗi $S$.\n\n### Kết quả (Output)\n- Chuỗi $S$ sau khi đảo ngược.\n\n### Ràng buộc & Gợi ý\n- $1 \\le |S| \\le 10^5$\n- Sử dụng `getline(cin, s)` để đọc cả khoảng trắng và `std::reverse`.\n- Độ phức tạp gợi ý: $O(|S|)$.'
WHERE title = 'Đảo ngược chuỗi ký tự';

UPDATE problems
SET description = E'### Yêu cầu\nCho số nguyên dương $N$ và mảng gồm $N$ số nguyên $a_1, a_2, \\dots, a_N$. Hãy sắp xếp mảng theo thứ tự không giảm:\n\n$$a_1'' \\le a_2'' \\le \\dots \\le a_N''$$\n\n### Dữ liệu vào (Input)\n- Dòng đầu tiên chứa số nguyên dương $N$.\n- Dòng thứ hai chứa $N$ số nguyên $a_1, a_2, \\dots, a_N$ cách nhau bởi dấu cách.\n\n### Kết quả (Output)\n- Một dòng chứa $N$ số nguyên sau khi sắp xếp tăng dần, cách nhau bởi một dấu cách.\n\n### Ràng buộc & Lưu ý\n- $1 \\le N \\le 50\\,000$\n- $-10^9 \\le a_i \\le 10^9$\n- Cần dùng thuật toán $O(N \\log N)$ như `std::sort` để tránh quá thời gian (`TLE`).'
WHERE title = 'Sắp xếp mảng tăng dần';

UPDATE problems
SET description = E'### Yêu cầu\nCho một dòng chuỗi ký tự $S$ có thể chứa nhiều khoảng trắng thừa ở đầu dòng, cuối dòng và giữa các từ. Một **từ** được định nghĩa là một dãy liên tiếp các ký tự khác khoảng trắng.\n\nHãy đếm và in ra tổng số lượng từ trong chuỗi $S$.\n\n### Dữ liệu vào (Input)\n- Một dòng duy nhất chứa chuỗi $S$.\n\n### Kết quả (Output)\n- Một số nguyên không âm là số lượng từ trong câu.\n\n### Ràng buộc & Gợi ý\n- $0 \\le |S| \\le 10^5$\n- Có thể đọc cả dòng bằng `getline(cin, line)` rồi tách từ bằng `std::istringstream`.\n- Độ phức tạp gợi ý: $O(|S|)$.'
WHERE title = 'Đếm số lượng từ trong câu';

UPDATE problems
SET description = E'### Yêu cầu\nDãy số **Fibonacci** được định nghĩa như sau:\n\n$$F(0) = 0, \\quad F(1) = 1, \\quad F(N) = F(N - 1) + F(N - 2) \\; (\\forall N \\ge 2)$$\n\nCho số nguyên không âm $N$, hãy tính và in ra giá trị $F(N)$.\n\n### Dữ liệu vào (Input)\n- Một dòng duy nhất chứa số nguyên không âm $N$.\n\n### Kết quả (Output)\n- Một số nguyên duy nhất là giá trị $F(N)$.\n\n### Ràng buộc & Lưu ý\n- $0 \\le N \\le 90$\n- Sử dụng vòng lặp/quy hoạch động $O(N)$ và kiểu `long long` (64-bit) để tránh `TLE` và tràn số.'
WHERE title = 'Tính số Fibonacci thứ N';
