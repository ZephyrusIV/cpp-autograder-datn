import { useEffect, useRef, useState } from 'react';
import { MdIcon } from './MdIcon.jsx';

export function SampleTestTable({ samples = [] }) {
  const [copiedId, setCopiedId] = useState(null);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  async function handleCopy(sample) {
    try {
      await navigator.clipboard.writeText(sample.input ?? '');
      setCopiedId(sample.id);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedId(null);
        copyTimerRef.current = null;
      }, 1500);
    } catch {
      // Clipboard API may be blocked in non-HTTPS environments
    }
  }

  if (samples.length === 0) {
    return <div className="md-empty-state">Bài tập này chưa có test mẫu.</div>;
  }

  return (
    <div className="sample-list">
      {samples.map((sample, index) => {
        const isCopied = copiedId === sample.id;
        return (
          <div key={sample.id} className="sample-card">
            <div className="sample-card-header">
              <span className="sample-card-label">Ví dụ #{index + 1}</span>
              <button
                type="button"
                onClick={() => handleCopy(sample)}
                className="md-btn md-btn-text md-btn-sm"
                style={isCopied ? { color: 'var(--md-sys-color-ac)' } : undefined}
              >
                <MdIcon name={isCopied ? 'check' : 'content_copy'} size={16} />
                <span>{isCopied ? 'Đã chép' : 'Chép Input'}</span>
              </button>
            </div>
            <div className="sample-io-grid">
              <div className="sample-io-col">
                <div className="sample-io-heading">Input</div>
                <pre className="code-block-tonal">{(sample.input ?? '').trimEnd()}</pre>
              </div>
              <div className="sample-io-col">
                <div className="sample-io-heading">Output</div>
                <pre className="code-block-tonal">{(sample.expected_output ?? '').trimEnd()}</pre>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
