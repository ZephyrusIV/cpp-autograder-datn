const PATTERNS = [
  { regex: /^(.+?)[_.-]?(?:in|input)\.txt$/i, type: 'in' },
  { regex: /^(.+?)[_.-]?(?:out|output|ans)\.txt$/i, type: 'out' },
  { regex: /^(?:in|input)[_.-]?(.+)\.txt$/i, type: 'in' },
  { regex: /^(?:out|output|ans)[_.-]?(.+)\.txt$/i, type: 'out' },
];

function classifyFile(file) {
  const name = file?.name || '';
  if (!/\.txt$/i.test(name)) {
    return null;
  }

  for (const { regex, type } of PATTERNS) {
    const match = name.match(regex);
    if (match && match[1]) {
      const normalizedKey = match[1].replace(/^[_.-]+|[_.-]+$/g, '').toLowerCase();
      if (normalizedKey) {
        return { key: normalizedKey, displayKey: match[1], type };
      }
    }
  }

  return null;
}

export function matchTestCaseFiles(fileList) {
  const files = Array.from(fileList || []);
  const buckets = new Map();
  const unmatched = [];

  for (const file of files) {
    const parsed = classifyFile(file);
    if (!parsed) {
      unmatched.push({
        file,
        reason: 'Tên file không khớp mẫu input/output (.txt)',
      });
      continue;
    }

    if (!buckets.has(parsed.key)) {
      buckets.set(parsed.key, {
        key: parsed.key,
        displayKey: parsed.displayKey,
        inputFile: null,
        outputFile: null,
      });
    }

    const entry = buckets.get(parsed.key);
    if (parsed.type === 'in') {
      if (entry.inputFile) {
        unmatched.push({ file, reason: `Trùng file Input cho nhóm "${parsed.displayKey}"` });
      } else {
        entry.inputFile = file;
      }
    } else if (entry.outputFile) {
      unmatched.push({ file, reason: `Trùng file Output cho nhóm "${parsed.displayKey}"` });
    } else {
      entry.outputFile = file;
    }
  }

  const pairs = [];
  const sortedKeys = Array.from(buckets.keys()).sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
  );

  for (const key of sortedKeys) {
    const entry = buckets.get(key);
    if (entry.inputFile && entry.outputFile) {
      pairs.push({
        key: entry.key,
        label: entry.displayKey,
        inputFile: entry.inputFile,
        outputFile: entry.outputFile,
        isSample: false,
      });
    } else if (entry.inputFile) {
      unmatched.push({
        file: entry.inputFile,
        reason: `Thiếu file Output tương ứng cho nhóm "${entry.displayKey}"`,
      });
    } else if (entry.outputFile) {
      unmatched.push({
        file: entry.outputFile,
        reason: `Thiếu file Input tương ứng cho nhóm "${entry.displayKey}"`,
      });
    }
  }

  return { pairs, unmatched };
}
