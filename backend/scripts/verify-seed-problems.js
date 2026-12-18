import dotenv from 'dotenv';
import { pool } from '../src/db/pool.js';

dotenv.config();

const BASE_URL = (process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/+$/, '');

const REFERENCE_SOLUTIONS = [
  {
    title: 'A + B Problem',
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
    title: 'Kiểm tra số nguyên tố',
    sourceCode: `#include <iostream>
using namespace std;

int main() {
    long long n;
    if (!(cin >> n)) return 0;
    if (n < 2) {
        cout << "NO\\n";
        return 0;
    }
    for (long long i = 2; i * i <= n; ++i) {
        if (n % i == 0) {
            cout << "NO\\n";
            return 0;
        }
    }
    cout << "YES\\n";
    return 0;
}
`,
  },
  {
    title: 'Tìm số lớn nhất trong mảng',
    sourceCode: `#include <iostream>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n)) return 0;
    long long mx, x;
    cin >> mx;
    for (int i = 1; i < n; ++i) {
        cin >> x;
        if (x > mx) mx = x;
    }
    cout << mx << "\\n";
    return 0;
}
`,
  },
  {
    title: 'Kiểm tra năm nhuận',
    sourceCode: `#include <iostream>
using namespace std;

int main() {
    long long y;
    if (!(cin >> y)) return 0;
    if (y % 400 == 0 || (y % 4 == 0 && y % 100 != 0)) {
        cout << "YES\\n";
    } else {
        cout << "NO\\n";
    }
    return 0;
}
`,
  },
  {
    title: 'Tính giai thừa N!',
    sourceCode: `#include <iostream>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    long long ans = 1;
    for (int i = 2; i <= n; ++i) {
        ans *= i;
    }
    cout << ans << "\\n";
    return 0;
}
`,
  },
  {
    title: 'Ước chung lớn nhất (GCD)',
    sourceCode: `#include <iostream>
using namespace std;

long long gcd(long long a, long long b) {
    while (b != 0) {
        long long r = a % b;
        a = b;
        b = r;
    }
    return a;
}

int main() {
    long long a, b;
    if (cin >> a >> b) {
        cout << gcd(a, b) << "\\n";
    }
    return 0;
}
`,
  },
  {
    title: 'Đảo ngược chuỗi ký tự',
    sourceCode: `#include <algorithm>
#include <iostream>
#include <string>
using namespace std;

int main() {
    string s;
    if (getline(cin, s)) {
        reverse(s.begin(), s.end());
        cout << s << "\\n";
    }
    return 0;
}
`,
  },
  {
    title: 'Sắp xếp mảng tăng dần',
    sourceCode: `#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) {
        cin >> a[i];
    }
    sort(a.begin(), a.end());
    for (int i = 0; i < n; ++i) {
        if (i > 0) cout << ' ';
        cout << a[i];
    }
    cout << "\\n";
    return 0;
}
`,
  },
  {
    title: 'Đếm số lượng từ trong câu',
    sourceCode: `#include <iostream>
#include <sstream>
#include <string>
using namespace std;

int main() {
    string line;
    getline(cin, line);
    istringstream iss(line);
    string word;
    int count = 0;
    while (iss >> word) {
        ++count;
    }
    cout << count << "\\n";
    return 0;
}
`,
  },
  {
    title: 'Tính số Fibonacci thứ N',
    sourceCode: `#include <iostream>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    if (n == 0) {
        cout << 0 << "\\n";
        return 0;
    }
    long long prev2 = 0, prev1 = 1;
    for (int i = 2; i <= n; ++i) {
        long long curr = prev1 + prev2;
        prev2 = prev1;
        prev1 = curr;
    }
    cout << prev1 << "\\n";
    return 0;
}
`,
  },
];

async function run() {
  console.log(`Verifying all ${REFERENCE_SOLUTIONS.length} seeded C++ problems at ${BASE_URL}\n`);

  const listRes = await fetch(`${BASE_URL}/api/problems`);
  if (!listRes.ok) {
    throw new Error(`Failed to fetch /api/problems (${listRes.status})`);
  }
  const { problems } = await listRes.json();
  const byTitle = new Map(problems.map((p) => [p.title, p]));

  const createdSubmissionIds = [];
  let passed = 0;

  try {
    for (const item of REFERENCE_SOLUTIONS) {
      const problem = byTitle.get(item.title);
      if (!problem) {
        console.error(`[FAIL] Missing problem in DB: "${item.title}"`);
        continue;
      }

      const res = await fetch(`${BASE_URL}/api/submissions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problem_id: problem.id,
          source_code: item.sourceCode,
        }),
      });
      const data = await res.json();
      if (data?.id) {
        createdSubmissionIds.push(data.id);
      }

      const isAc =
        res.ok &&
        data.status === 'AC' &&
        data.total_test_cases >= 5 &&
        data.passed_test_cases === data.total_test_cases;

      if (isAc) {
        passed += 1;
        console.log(
          `[PASS] #${problem.id} ${problem.title} (${problem.difficulty}) -> ` +
            `status=${data.status}, passed=${data.passed_test_cases}/${data.total_test_cases}, ` +
            `time=${data.execution_time}s, mem=${data.memory_used}KB`
        );
      } else {
        console.error(
          `[FAIL] #${problem.id} ${problem.title} -> HTTP ${res.status}, status=${data.status}, ` +
            `passed=${data.passed_test_cases}/${data.total_test_cases}`
        );
        console.error(JSON.stringify(data, null, 2));
      }
    }
  } finally {
    if (createdSubmissionIds.length > 0) {
      await pool.query('DELETE FROM submissions WHERE id = ANY($1::int[])', [createdSubmissionIds]);
      console.log(`\nCleaned up ${createdSubmissionIds.length} temporary verification submissions.`);
    }
    await pool.end();
  }

  console.log(`Summary: ${passed}/${REFERENCE_SOLUTIONS.length} seeded problems achieved AC.`);
  if (passed !== REFERENCE_SOLUTIONS.length) {
    process.exit(1);
  }
}

run().catch((error) => {
  console.error('Seed verification failed:', error);
  process.exit(1);
});
