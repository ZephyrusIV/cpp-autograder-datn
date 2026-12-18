import dotenv from 'dotenv';

dotenv.config();

const BASE_URL = (process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/+$/, '');
const PROBLEM_ID = Number(process.env.TEST_PROBLEM_ID || 1);

const TEST_CASES = [
  {
    name: 'Accepted (AC)',
    expectedStatus: 'AC',
    sourceCode: `#include <iostream>
using namespace std;

int main() {
    long long a, b;
    if (cin >> a >> b) {
        cout << (a + b) << "\\n";
    }
    return 0;
}
`,
  },
  {
    name: 'Wrong Answer (WA)',
    expectedStatus: 'WA',
    sourceCode: `#include <iostream>
using namespace std;

int main() {
    long long a, b;
    if (cin >> a >> b) {
        cout << (a - b) << "\\n";
    }
    return 0;
}
`,
  },
  {
    name: 'Time Limit Exceeded (TLE)',
    expectedStatus: 'TLE',
    sourceCode: `#include <iostream>
using namespace std;

int main() {
    long long a, b;
    cin >> a >> b;
    volatile long long x = a + b;
    while (true) {
        x++;
    }
    return 0;
}
`,
  },
  {
    name: 'Compilation Error (CE)',
    expectedStatus: 'CE',
    sourceCode: `#include <iostream>
using namespace std;

int main() {
    long long a, b
    cin >> a >> b;
    cout << unknown_var << "\\n";
    return 0;
}
`,
  },
];

async function run() {
  console.log(`Testing auto-grader API at ${BASE_URL} (problem_id=${PROBLEM_ID})\n`);
  let passed = 0;

  for (const testCase of TEST_CASES) {
    const postRes = await fetch(`${BASE_URL}/api/submissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        problem_id: PROBLEM_ID,
        source_code: testCase.sourceCode,
      }),
    });

    const data = await postRes.json();
    if (!postRes.ok) {
      console.error(`[FAIL] ${testCase.name}: HTTP ${postRes.status} -> ${JSON.stringify(data)}`);
      continue;
    }

    const getRes = await fetch(`${BASE_URL}/api/submissions/${data.id}`);
    const fetched = await getRes.json();

    const statusMatched = data.status === testCase.expectedStatus;
    const persistedMatched = getRes.ok && fetched.id === data.id && fetched.status === data.status;

    if (statusMatched && persistedMatched) {
      passed += 1;
      console.log(
        `[PASS] ${testCase.name} -> id=${data.id}, status=${data.status}, ` +
          `passed=${data.passed_test_cases}/${data.total_test_cases}, ` +
          `time=${data.execution_time ?? 'N/A'}s, memory=${data.memory_used ?? 'N/A'}KB`
      );
    } else {
      console.error(
        `[FAIL] ${testCase.name} -> expected=${testCase.expectedStatus}, actual=${data.status}, persisted=${persistedMatched}`
      );
      console.error(JSON.stringify(data, null, 2));
    }
  }

  console.log(`\nSummary: ${passed}/${TEST_CASES.length} checks passed.`);
  if (passed !== TEST_CASES.length) {
    process.exit(1);
  }
}

run().catch((error) => {
  console.error('Test script failed:', error);
  process.exit(1);
});
