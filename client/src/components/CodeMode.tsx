import { useState } from 'react';
import { Code2 } from 'lucide-react';
import { CodeEditor } from './CodeEditor';
import type { CodeLabLang } from '../types';

const APPROACH = `Binary Search keeps a closed interval [low, high] on a sorted array. Each step computes mid = floor((low + high) / 2), compares array[mid] with the target, and discards the half that cannot contain the target. The Concept Card assumes distinct ascending values and 0-based indexes.`;

const PSEUDO = `low ← 0
high ← n − 1
while low ≤ high:
  mid ← floor((low + high) / 2)
  if array[mid] = target: return mid
  if array[mid] < target: low ← mid + 1
  else: high ← mid − 1
return not found`;

const IMPL: Record<CodeLabLang, string> = {
  python: `def binary_search(arr, target):
    low, high = 0, len(arr) - 1
    while low <= high:
        mid = (low + high) // 2
        if arr[mid] == target:
            return mid
        if arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1`,
  java: `public class Solution {
    public static int binary_search(int[] arr, int target) {
        int low = 0, high = arr.length - 1;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (arr[mid] == target) return mid;
            if (arr[mid] < target) low = mid + 1;
            else high = mid - 1;
        }
        return -1;
    }
}`,
  cpp: `#include <vector>
using namespace std;

int binary_search(const vector<int>& arr, int target) {
    int low = 0, high = (int)arr.size() - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) return mid;
        if (arr[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    return -1;
}`,
};

const LANGS: Array<{ id: CodeLabLang; label: string }> = [
  { id: 'python', label: 'Python 3' },
  { id: 'java', label: 'Java' },
  { id: 'cpp', label: 'C++' },
];

type Tab = 'approach' | 'pseudo' | 'impl' | 'lines' | 'complexity';

export function CodeMode({
  revealed,
  onOpenCodeLab,
}: {
  revealed: boolean;
  onOpenCodeLab?: () => void;
}) {
  const [tab, setTab] = useState<Tab>('impl');
  const [lang, setLang] = useState<CodeLabLang>('python');

  return (
    <section className="surface rounded-2xl p-5 md:p-6" aria-label="Code Mode">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue">Code Mode</p>
          <h2 className="font-display mt-1 text-xl font-semibold">Binary Search implementation</h2>
          <p className="mt-1 text-sm text-muted">
            View Python / Java / C++ templates with syntax highlighting. To edit, Run, and Submit —
            open CodeLab.
          </p>
        </div>
        {onOpenCodeLab ? (
          <button type="button" className="btn-primary text-sm" onClick={onOpenCodeLab}>
            <Code2 className="h-4 w-4" aria-hidden />
            Open CodeLab
          </button>
        ) : null}
      </div>

      <p className="mt-3 rounded-xl border border-blue/20 bg-blue/5 px-3 py-2 text-xs text-ink">
        Supported languages: <strong>Python 3</strong>, <strong>Java</strong>, <strong>C++</strong>{' '}
        only. Switch below to preview each. Full editing + syntax check + Run live in CodeLab.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {(
          [
            ['approach', 'Understand the approach'],
            ['pseudo', 'Pseudocode'],
            ['impl', 'Language templates'],
            ['lines', 'Line-by-line prompts'],
            ['complexity', 'Complexity'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              tab === id ? 'border-blue bg-blue/10 text-blue' : 'border-line bg-canvas text-muted'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'impl' ? (
        <div className="mt-4 space-y-3">
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label="Language"
          >
            {LANGS.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setLang(l.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  lang === l.id
                    ? 'border-coral bg-coral/15 text-coral'
                    : 'border-line bg-canvas text-muted'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
          <CodeEditor language={lang} value={IMPL[lang]} onChange={() => undefined} readOnly height="280px" />
          {onOpenCodeLab ? (
            <button type="button" className="btn-secondary text-sm" onClick={onOpenCodeLab}>
              Edit &amp; run this language in CodeLab
            </button>
          ) : null}
        </div>
      ) : (
        <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-2xl border border-line bg-canvas p-4 font-mono text-xs leading-relaxed text-ink">
          {tab === 'approach'
            ? APPROACH
            : tab === 'pseudo'
              ? PSEUDO
              : tab === 'lines'
                ? `• Why initialise high to len(arr) - 1 instead of len(arr)?
• What happens if you write low = mid (without +1) when the target is greater?
• When low > high, why is “not found” the only correct conclusion for distinct keys?`
                : `Time: O(log n) — the search range halves each iteration.
Auxiliary space: O(1) iterative — only a few integer variables.`}
        </pre>
      )}

      {revealed ? (
        <p className="mt-3 text-xs text-muted">
          You&apos;ve earned the worked trace — compare with Visual Tutor without changing your
          official label.
        </p>
      ) : (
        <p className="mt-3 text-xs text-muted">
          Completing the Socratic run still uses the same 3/2/1 limits. Code Mode never bypasses
          assessment.
        </p>
      )}
    </section>
  );
}
