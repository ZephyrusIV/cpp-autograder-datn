DO $$
DECLARE
  v_problem_id INTEGER;
BEGIN
  -- 1. A + B Problem (Easy: 2 sample + 3 hidden)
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
END $$;
