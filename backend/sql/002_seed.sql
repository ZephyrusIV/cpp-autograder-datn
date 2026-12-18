DO $$
DECLARE
  v_problem_id INTEGER;
  v_tc_count INTEGER;
  v_sort_50k_in TEXT;
  v_sort_50k_out TEXT;
BEGIN
  -- 1. A + B Problem (Easy: 2 sample + 3 hidden) — kept intact for scripts/test-grader.js
  SELECT id INTO v_problem_id FROM problems WHERE title = 'A + B Problem' LIMIT 1;

  IF v_problem_id IS NULL THEN
    INSERT INTO problems (title, description, difficulty, time_limit, memory_limit)
    VALUES (
      'A + B Problem',
      E'Cho hai số nguyên A và B (-10^9 ≤ A, B ≤ 10^9).\n\nYêu cầu: Tính và in ra tổng A + B.\n\nDữ liệu vào:\n- Một dòng duy nhất chứa hai số nguyên A và B cách nhau bởi dấu cách.\n\nKết quả:\n- Một số nguyên duy nhất là tổng A + B.',
      'Easy',
      1.00,
      128000
    )
    RETURNING id INTO v_problem_id;

    INSERT INTO test_cases (problem_id, input, expected_output, is_sample, order_index)
    VALUES
      (v_problem_id, E'2 3\n', '5', TRUE, 1),
      (v_problem_id, E'-10 25\n', '15', TRUE, 2),
      (v_problem_id, E'0 0\n', '0', FALSE, 3),
      (v_problem_id, E'100000000 250000000\n', '350000000', FALSE, 4),
      (v_problem_id, E'-999999999 -1\n', '-1000000000', FALSE, 5);
  ELSE
    UPDATE problems
    SET difficulty = 'Easy',
        description = E'Cho hai số nguyên A và B (-10^9 ≤ A, B ≤ 10^9).\n\nYêu cầu: Tính và in ra tổng A + B.\n\nDữ liệu vào:\n- Một dòng duy nhất chứa hai số nguyên A và B cách nhau bởi dấu cách.\n\nKết quả:\n- Một số nguyên duy nhất là tổng A + B.'
    WHERE id = v_problem_id;

    IF NOT EXISTS (
      SELECT 1 FROM test_cases WHERE problem_id = v_problem_id AND order_index = 5
    ) THEN
      INSERT INTO test_cases (problem_id, input, expected_output, is_sample, order_index)
      VALUES (v_problem_id, E'-999999999 -1\n', '-1000000000', FALSE, 5);
    END IF;
  END IF;

  -- 2. Kiểm tra số nguyên tố (Medium: 2 sample + 4 hidden)
  SELECT id INTO v_problem_id FROM problems WHERE title = 'Kiểm tra số nguyên tố' LIMIT 1;

  IF v_problem_id IS NULL THEN
    INSERT INTO problems (title, description, difficulty, time_limit, memory_limit)
    VALUES (
      'Kiểm tra số nguyên tố',
      E'Cho một số nguyên không âm N (0 ≤ N ≤ 10^9).\n\nYêu cầu: Kiểm tra xem N có phải là số nguyên tố hay không. Số nguyên tố là số nguyên lớn hơn 1 chỉ chia hết cho 1 và chính nó.\n\nDữ liệu vào:\n- Một dòng duy nhất chứa số nguyên N.\n\nKết quả:\n- In ra "YES" nếu N là số nguyên tố, ngược lại in ra "NO".',
      'Medium',
      1.00,
      128000
    )
    RETURNING id INTO v_problem_id;

    INSERT INTO test_cases (problem_id, input, expected_output, is_sample, order_index)
    VALUES
      (v_problem_id, E'7\n', 'YES', TRUE, 1),
      (v_problem_id, E'10\n', 'NO', TRUE, 2),
      (v_problem_id, E'1\n', 'NO', FALSE, 3),
      (v_problem_id, E'2\n', 'YES', FALSE, 4),
      (v_problem_id, E'0\n', 'NO', FALSE, 5),
      (v_problem_id, E'999999937\n', 'YES', FALSE, 6);
  END IF;

  -- 3. Tìm số lớn nhất trong mảng (Easy: 2 sample + 3 hidden)
  SELECT id INTO v_problem_id FROM problems WHERE title = 'Tìm số lớn nhất trong mảng' LIMIT 1;

  IF v_problem_id IS NULL THEN
    INSERT INTO problems (title, description, difficulty, time_limit, memory_limit)
    VALUES (
      'Tìm số lớn nhất trong mảng',
      E'Cho số nguyên dương N (1 ≤ N ≤ 10^5) và một mảng gồm N số nguyên a_1, a_2, ..., a_N (-10^9 ≤ a_i ≤ 10^9).\n\nYêu cầu: Tìm và in ra giá trị lớn nhất trong mảng.\n\nDữ liệu vào:\n- Dòng đầu tiên chứa số nguyên dương N.\n- Dòng thứ hai chứa N số nguyên cách nhau bởi dấu cách.\n\nKết quả:\n- Một số nguyên duy nhất là giá trị lớn nhất trong mảng.',
      'Easy',
      1.00,
      128000
    )
    RETURNING id INTO v_problem_id;

    INSERT INTO test_cases (problem_id, input, expected_output, is_sample, order_index)
    VALUES
      (v_problem_id, E'5\n3 9 2 7 5\n', '9', TRUE, 1),
      (v_problem_id, E'4\n-5 -2 -9 -1\n', '-1', TRUE, 2),
      (v_problem_id, E'1\n42\n', '42', FALSE, 3),
      (v_problem_id, E'6\n0 0 0 0 0 0\n', '0', FALSE, 4),
      (v_problem_id, E'5\n-1000000000 1000000000 999999999 -999999999 0\n', '1000000000', FALSE, 5);
  END IF;

  -- 4. Kiểm tra năm nhuận (Easy: 2 sample + 4 hidden)
  SELECT id INTO v_problem_id FROM problems WHERE title = 'Kiểm tra năm nhuận' LIMIT 1;

  IF v_problem_id IS NULL THEN
    INSERT INTO problems (title, description, difficulty, time_limit, memory_limit)
    VALUES (
      'Kiểm tra năm nhuận',
      E'Cho một số nguyên dương Y biểu diễn năm theo lịch Gregory (1 ≤ Y ≤ 10^9).\n\nYêu cầu: Kiểm tra xem Y có phải là năm nhuận hay không. Một năm là năm nhuận nếu chia hết cho 400, hoặc chia hết cho 4 nhưng không chia hết cho 100.\n\nDữ liệu vào:\n- Một dòng duy nhất chứa số nguyên dương Y.\n\nKết quả:\n- In ra "YES" nếu Y là năm nhuận, ngược lại in ra "NO".',
      'Easy',
      1.00,
      128000
    )
    RETURNING id INTO v_problem_id;

    INSERT INTO test_cases (problem_id, input, expected_output, is_sample, order_index)
    VALUES
      (v_problem_id, E'2024\n', 'YES', TRUE, 1),
      (v_problem_id, E'2023\n', 'NO', TRUE, 2),
      (v_problem_id, E'2000\n', 'YES', FALSE, 3),
      (v_problem_id, E'1900\n', 'NO', FALSE, 4),
      (v_problem_id, E'2100\n', 'NO', FALSE, 5),
      (v_problem_id, E'2400\n', 'YES', FALSE, 6);
  END IF;

  -- 5. Tính giai thừa N! (Easy: 2 sample + 4 hidden)
  SELECT id INTO v_problem_id FROM problems WHERE title = 'Tính giai thừa N!' LIMIT 1;

  IF v_problem_id IS NULL THEN
    INSERT INTO problems (title, description, difficulty, time_limit, memory_limit)
    VALUES (
      'Tính giai thừa N!',
      E'Cho một số nguyên không âm N (0 ≤ N ≤ 20).\n\nYêu cầu: Tính và in ra giá trị N! (giai thừa của N), với quy ước 0! = 1. Lưu ý kết quả có thể vượt phạm vi kiểu int 32-bit, cần sử dụng kiểu long long (64-bit).\n\nDữ liệu vào:\n- Một dòng duy nhất chứa số nguyên N.\n\nKết quả:\n- Một số nguyên duy nhất là giá trị của N!.',
      'Easy',
      1.00,
      128000
    )
    RETURNING id INTO v_problem_id;

    INSERT INTO test_cases (problem_id, input, expected_output, is_sample, order_index)
    VALUES
      (v_problem_id, E'5\n', '120', TRUE, 1),
      (v_problem_id, E'0\n', '1', TRUE, 2),
      (v_problem_id, E'1\n', '1', FALSE, 3),
      (v_problem_id, E'10\n', '3628800', FALSE, 4),
      (v_problem_id, E'15\n', '1307674368000', FALSE, 5),
      (v_problem_id, E'20\n', '2432902008176640000', FALSE, 6);
  ELSE
    SELECT COUNT(*) INTO v_tc_count FROM test_cases WHERE problem_id = v_problem_id;

    IF v_tc_count < 6 THEN
      UPDATE problems
      SET difficulty = 'Easy',
          time_limit = 1.00,
          memory_limit = 128000,
          description = E'Cho một số nguyên không âm N (0 ≤ N ≤ 20).\n\nYêu cầu: Tính và in ra giá trị N! (giai thừa của N), với quy ước 0! = 1. Lưu ý kết quả có thể vượt phạm vi kiểu int 32-bit, cần sử dụng kiểu long long (64-bit).\n\nDữ liệu vào:\n- Một dòng duy nhất chứa số nguyên N.\n\nKết quả:\n- Một số nguyên duy nhất là giá trị của N!.'
      WHERE id = v_problem_id;

      DELETE FROM test_cases WHERE problem_id = v_problem_id;

      INSERT INTO test_cases (problem_id, input, expected_output, is_sample, order_index)
      VALUES
        (v_problem_id, E'5\n', '120', TRUE, 1),
        (v_problem_id, E'0\n', '1', TRUE, 2),
        (v_problem_id, E'1\n', '1', FALSE, 3),
        (v_problem_id, E'10\n', '3628800', FALSE, 4),
        (v_problem_id, E'15\n', '1307674368000', FALSE, 5),
        (v_problem_id, E'20\n', '2432902008176640000', FALSE, 6);
    END IF;
  END IF;

  -- 6. Ước chung lớn nhất (GCD) (Easy: 2 sample + 4 hidden)
  SELECT id INTO v_problem_id FROM problems WHERE title = 'Ước chung lớn nhất (GCD)' LIMIT 1;

  IF v_problem_id IS NULL THEN
    INSERT INTO problems (title, description, difficulty, time_limit, memory_limit)
    VALUES (
      'Ước chung lớn nhất (GCD)',
      E'Cho hai số nguyên dương a và b (1 ≤ a, b ≤ 10^9).\n\nYêu cầu: Tìm và in ra ước chung lớn nhất (GCD) của a và b. Gợi ý: Sử dụng thuật toán Euclid với độ phức tạp O(log(min(a, b))).\n\nDữ liệu vào:\n- Một dòng duy nhất chứa hai số nguyên dương a và b cách nhau bởi dấu cách.\n\nKết quả:\n- Một số nguyên dương duy nhất là GCD(a, b).',
      'Easy',
      1.00,
      128000
    )
    RETURNING id INTO v_problem_id;

    INSERT INTO test_cases (problem_id, input, expected_output, is_sample, order_index)
    VALUES
      (v_problem_id, E'12 18\n', '6', TRUE, 1),
      (v_problem_id, E'17 13\n', '1', TRUE, 2),
      (v_problem_id, E'100 25\n', '25', FALSE, 3),
      (v_problem_id, E'1000000000 1000000000\n', '1000000000', FALSE, 4),
      (v_problem_id, E'999999937 999999929\n', '1', FALSE, 5),
      (v_problem_id, E'480000000 720000000\n', '240000000', FALSE, 6);
  END IF;

  -- 7. Đảo ngược chuỗi ký tự (Easy: 2 sample + 4 hidden)
  SELECT id INTO v_problem_id FROM problems WHERE title = 'Đảo ngược chuỗi ký tự' LIMIT 1;

  IF v_problem_id IS NULL THEN
    INSERT INTO problems (title, description, difficulty, time_limit, memory_limit)
    VALUES (
      'Đảo ngược chuỗi ký tự',
      E'Cho một dòng chuỗi ký tự S (1 ≤ |S| ≤ 10^5) có thể chứa chữ cái, chữ số, ký tự đặc biệt và khoảng trắng ở giữa chuỗi (không có khoảng trắng thừa ở đầu và cuối dòng).\n\nYêu cầu: Đảo ngược thứ tự toàn bộ các ký tự trong chuỗi S và in ra kết quả. Gợi ý: Sử dụng getline(cin, s) để đọc cả khoảng trắng.\n\nDữ liệu vào:\n- Một dòng duy nhất chứa chuỗi S.\n\nKết quả:\n- Chuỗi S sau khi đảo ngược.',
      'Easy',
      1.00,
      128000
    )
    RETURNING id INTO v_problem_id;

    INSERT INTO test_cases (problem_id, input, expected_output, is_sample, order_index)
    VALUES
      (v_problem_id, E'Hello World\n', 'dlroW olleH', TRUE, 1),
      (v_problem_id, E'C++ 2026\n', '6202 ++C', TRUE, 2),
      (v_problem_id, E'a\n', 'a', FALSE, 3),
      (v_problem_id, E'Lap trinh huong doi tuong\n', 'gnout iod gnouh hnirt paL', FALSE, 4),
      (v_problem_id, E'123 456 789\n', '987 654 321', FALSE, 5),
      (v_problem_id, E'ab ba cd dc\n', 'cd dc ab ba', FALSE, 6);
  END IF;

  -- 8. Sắp xếp mảng tăng dần (Medium: 2 sample + 4 hidden including N=50000 stress test)
  SELECT id INTO v_problem_id FROM problems WHERE title = 'Sắp xếp mảng tăng dần' LIMIT 1;

  IF v_problem_id IS NULL THEN
    INSERT INTO problems (title, description, difficulty, time_limit, memory_limit)
    VALUES (
      'Sắp xếp mảng tăng dần',
      E'Cho số nguyên dương N (1 ≤ N ≤ 50000) và một mảng gồm N số nguyên a_1, a_2, ..., a_N (-10^9 ≤ a_i ≤ 10^9).\n\nYêu cầu: Sắp xếp mảng theo thứ tự không giảm (tăng dần) và in ra trên một dòng. Lưu ý sử dụng thuật toán O(N log N) như std::sort để tránh quá thời gian (TLE).\n\nDữ liệu vào:\n- Dòng đầu tiên chứa số nguyên dương N.\n- Dòng thứ hai chứa N số nguyên cách nhau bởi dấu cách.\n\nKết quả:\n- Một dòng chứa N số nguyên sau khi sắp xếp tăng dần, cách nhau bởi một dấu cách.',
      'Medium',
      1.00,
      128000
    )
    RETURNING id INTO v_problem_id;

    SELECT E'50000\n' || string_agg(i::text, ' ') || E'\n'
      INTO v_sort_50k_in
      FROM generate_series(50000, 1, -1) AS i;

    SELECT string_agg(i::text, ' ')
      INTO v_sort_50k_out
      FROM generate_series(1, 50000) AS i;

    INSERT INTO test_cases (problem_id, input, expected_output, is_sample, order_index)
    VALUES
      (v_problem_id, E'5\n5 2 9 1 5\n', '1 2 5 5 9', TRUE, 1),
      (v_problem_id, E'4\n-3 10 -1 0\n', '-3 -1 0 10', TRUE, 2),
      (v_problem_id, E'1\n100\n', '100', FALSE, 3),
      (v_problem_id, E'6\n6 5 4 3 2 1\n', '1 2 3 4 5 6', FALSE, 4),
      (v_problem_id, E'8\n-1000000000 1000000000 0 -1 1 500 -500 0\n', '-1000000000 -500 -1 0 0 1 500 1000000000', FALSE, 5),
      (v_problem_id, v_sort_50k_in, v_sort_50k_out, FALSE, 6);
  END IF;

  -- 9. Đếm số lượng từ trong câu (Medium: 2 sample + 4 hidden)
  SELECT id INTO v_problem_id FROM problems WHERE title = 'Đếm số lượng từ trong câu' LIMIT 1;

  IF v_problem_id IS NULL THEN
    INSERT INTO problems (title, description, difficulty, time_limit, memory_limit)
    VALUES (
      'Đếm số lượng từ trong câu',
      E'Cho một dòng chuỗi ký tự S (0 ≤ |S| ≤ 10^5) có thể chứa nhiều khoảng trắng thừa ở đầu dòng, cuối dòng và giữa các từ. Một từ được định nghĩa là một dãy liên tiếp các ký tự khác khoảng trắng.\n\nYêu cầu: Đếm và in ra tổng số lượng từ trong chuỗi S.\n\nDữ liệu vào:\n- Một dòng duy nhất chứa chuỗi S.\n\nKết quả:\n- Một số nguyên không âm là số lượng từ trong câu.',
      'Medium',
      1.00,
      128000
    )
    RETURNING id INTO v_problem_id;

    INSERT INTO test_cases (problem_id, input, expected_output, is_sample, order_index)
    VALUES
      (v_problem_id, E'   Xin   chao   C++   \n', '3', TRUE, 1),
      (v_problem_id, E'Lap trinh tu dong\n', '4', TRUE, 2),
      (v_problem_id, E'     \n', '0', FALSE, 3),
      (v_problem_id, E'SingleWord\n', '1', FALSE, 4),
      (v_problem_id, E'  a   b  c   d  e  f  \n', '6', FALSE, 5),
      (v_problem_id, E'   Hoc   phan   Thuc   tap   tot   nghiep   2026  \n', '7', FALSE, 6);
  END IF;

  -- 10. Tính số Fibonacci thứ N (Medium: 2 sample + 4 hidden)
  SELECT id INTO v_problem_id FROM problems WHERE title = 'Tính số Fibonacci thứ N' LIMIT 1;

  IF v_problem_id IS NULL THEN
    INSERT INTO problems (title, description, difficulty, time_limit, memory_limit)
    VALUES (
      'Tính số Fibonacci thứ N',
      E'Dãy Fibonacci được định nghĩa như sau: F(0) = 0, F(1) = 1 và F(N) = F(N - 1) + F(N - 2) với mọi N ≥ 2.\n\nYêu cầu: Cho số nguyên không âm N (0 ≤ N ≤ 90), hãy tính và in ra giá trị F(N). Lưu ý sử dụng quy hoạch động/vòng lặp O(N) và kiểu dữ liệu long long (64-bit) để tránh TLE và tràn số.\n\nDữ liệu vào:\n- Một dòng duy nhất chứa số nguyên N.\n\nKết quả:\n- Một số nguyên duy nhất là giá trị F(N).',
      'Medium',
      1.00,
      128000
    )
    RETURNING id INTO v_problem_id;

    INSERT INTO test_cases (problem_id, input, expected_output, is_sample, order_index)
    VALUES
      (v_problem_id, E'6\n', '8', TRUE, 1),
      (v_problem_id, E'0\n', '0', TRUE, 2),
      (v_problem_id, E'1\n', '1', FALSE, 3),
      (v_problem_id, E'10\n', '55', FALSE, 4),
      (v_problem_id, E'50\n', '12586269025', FALSE, 5),
      (v_problem_id, E'90\n', '2880067194370816120', FALSE, 6);
  END IF;
END $$;

SELECT setval(
  pg_get_serial_sequence('problems', 'id'),
  COALESCE((SELECT MAX(id) FROM problems), 1),
  TRUE
);

SELECT setval(
  pg_get_serial_sequence('test_cases', 'id'),
  COALESCE((SELECT MAX(id) FROM test_cases), 1),
  TRUE
);
