const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new Error(payload?.error || `Request failed with status ${response.status}`);
  }

  return payload;
}

export async function fetchProblems() {
  const data = await request('/api/problems');
  return data.problems || [];
}

export async function fetchProblemById(id) {
  return request(`/api/problems/${id}`);
}

export async function fetchSubmissionsByProblem(problemId, limit = 20) {
  const data = await request(`/api/submissions?problem_id=${problemId}&limit=${limit}`);
  return data.submissions || [];
}

export async function submitSolution({ problemId, sourceCode }) {
  return request('/api/submissions', {
    method: 'POST',
    body: JSON.stringify({
      problem_id: Number(problemId),
      source_code: sourceCode,
    }),
  });
}
