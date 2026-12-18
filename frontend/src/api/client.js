const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
const TOKEN_STORAGE_KEY = 'cpp_autograder_token';

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearAuthToken() {
  setAuthToken(null);
}

async function request(path, options = {}) {
  const token = getAuthToken();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const error = new Error(payload?.error || `Request failed with status ${response.status}`);
    error.status = response.status;
    throw error;
  }

  return payload;
}

export async function loginApi({ username, password }) {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export async function registerApi({ username, fullName, password }) {
  return request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      username,
      full_name: fullName,
      password,
    }),
  });
}

export async function fetchCurrentUser() {
  const data = await request('/api/auth/me');
  return data.user;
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

export async function fetchSubmissionById(id) {
  return request(`/api/submissions/${id}`);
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

export async function runCustomCode({ sourceCode, stdin = '' }) {
  return request('/api/run', {
    method: 'POST',
    body: JSON.stringify({
      source_code: sourceCode,
      stdin,
    }),
  });
}

export async function adminFetchProblems() {
  const data = await request('/api/admin/problems');
  return data.problems || [];
}

export async function adminCreateProblem(payload) {
  return request('/api/admin/problems', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function adminUpdateProblem(id, payload) {
  return request(`/api/admin/problems/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function adminDeleteProblem(id) {
  return request(`/api/admin/problems/${id}`, {
    method: 'DELETE',
  });
}

export async function adminFetchTestCases(problemId) {
  const data = await request(`/api/admin/problems/${problemId}/test-cases`);
  return data.test_cases || [];
}

export async function adminCreateTestCaseManual(problemId, { input, expectedOutput, isSample, orderIndex }) {
  return request(`/api/admin/problems/${problemId}/test-cases`, {
    method: 'POST',
    body: JSON.stringify({
      input,
      expected_output: expectedOutput,
      is_sample: Boolean(isSample),
      ...(orderIndex ? { order_index: Number(orderIndex) } : {}),
    }),
  });
}

export async function adminUploadTestCaseFiles(problemId, { inputFile, outputFile, isSample, orderIndex }) {
  const formData = new FormData();
  formData.append('input_file', inputFile);
  formData.append('output_file', outputFile);
  formData.append('is_sample', String(Boolean(isSample)));
  if (orderIndex) {
    formData.append('order_index', String(orderIndex));
  }

  return request(`/api/admin/problems/${problemId}/test-cases`, {
    method: 'POST',
    body: formData,
  });
}

export async function adminDeleteTestCase(testCaseId) {
  return request(`/api/admin/test-cases/${testCaseId}`, {
    method: 'DELETE',
  });
}

export async function adminFetchSubmissions({
  problemId = '',
  status = '',
  page = 1,
  limit = 20,
} = {}) {
  const params = new URLSearchParams();
  if (problemId) params.set('problem_id', String(problemId));
  if (status) params.set('status', String(status));
  if (page) params.set('page', String(page));
  if (limit) params.set('limit', String(limit));

  const queryString = params.toString();
  const data = await request(`/api/admin/submissions${queryString ? `?${queryString}` : ''}`);
  const submissions = data.submissions || [];
  const pagination = data.pagination || {
    page,
    limit,
    total: submissions.length,
    total_pages: 1,
  };
  return { submissions, pagination };
}

export async function adminFetchStats() {
  return request('/api/admin/stats');
}
