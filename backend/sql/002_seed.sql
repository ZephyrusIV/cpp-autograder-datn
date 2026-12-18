DO $$
DECLARE
  v_problem_id INTEGER;
BEGIN
  SELECT id INTO v_problem_id FROM problems WHERE title = 'A + B Problem' LIMIT 1;

  IF v_problem_id IS NULL THEN
    INSERT INTO problems (title, description, time_limit, memory_limit)
    VALUES (
      'A + B Problem',
      'Given two integers A and B, compute and print their sum A + B.',
      1.00,
      128000
    )
    RETURNING id INTO v_problem_id;

    INSERT INTO test_cases (problem_id, input, expected_output, is_sample, order_index)
    VALUES
      (v_problem_id, E'2 3\n', '5', TRUE, 1),
      (v_problem_id, E'-10 25\n', '15', TRUE, 2),
      (v_problem_id, E'0 0\n', '0', FALSE, 3),
      (v_problem_id, E'100000000 250000000\n', '350000000', FALSE, 4);
  END IF;
END $$;
