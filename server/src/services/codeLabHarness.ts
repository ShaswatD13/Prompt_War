import type { CodeLabLang } from '../data/codeLabProblems.js';
import type { PistonLanguage } from './pistonClient.js';

export function toPistonLanguage(lang: CodeLabLang): PistonLanguage {
  if (lang === 'cpp') return 'c++';
  return lang;
}

export function buildStdin(arr: number[], target: number): string {
  return `${JSON.stringify(arr)}\n${target}\n`;
}

/** Wrap learner source so stdin → print binary_search result on stdout. */
export function wrapLearnerCode(lang: CodeLabLang, learnerCode: string): {
  files: Array<{ name: string; content: string }>;
} {
  if (lang === 'python') {
    const content = `${learnerCode}

import sys, json
_line = sys.stdin.readline()
_arr = json.loads(_line) if _line.strip() else []
_target = int(sys.stdin.readline().strip())
print(binary_search(_arr, _target))
`;
    return { files: [{ name: 'main.py', content }] };
  }

  if (lang === 'java') {
    // Learner provides Solution with binary_search; we add Main.
    const stripped = learnerCode.replace(/public\s+class\s+Solution/g, 'class Solution');
    const content = `${stripped}

public class Main {
    public static void main(String[] args) throws Exception {
        java.io.BufferedReader br = new java.io.BufferedReader(new java.io.InputStreamReader(System.in));
        String line = br.readLine();
        line = line.trim();
        int[] arr;
        if (line.equals("[]")) {
            arr = new int[0];
        } else {
            String inner = line.substring(1, line.length() - 1).trim();
            if (inner.isEmpty()) arr = new int[0];
            else {
                String[] parts = inner.split(",");
                arr = new int[parts.length];
                for (int i = 0; i < parts.length; i++) arr[i] = Integer.parseInt(parts[i].trim());
            }
        }
        int target = Integer.parseInt(br.readLine().trim());
        System.out.println(Solution.binary_search(arr, target));
    }
}
`;
    return { files: [{ name: 'Main.java', content }] };
  }

  // C++ — portable headers only (macOS Clang has no bits/stdc++.h)
  const cleaned = learnerCode
    .replace(/^\s*#\s*include\s*<bits\/stdc\+\+\.h>\s*$/gm, '// stripped non-portable include')
    .replace(/^\s*int\s+main\s*\([^)]*\)\s*\{[\s\S]*$/m, '// learner main stripped — harness provides main\n');

  const content = `#include <algorithm>
#include <cctype>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

${cleaned}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string line;
    if (!getline(cin, line)) return 0;
    vector<int> arr;
    {
        string s = line;
        if (!s.empty() && s.front() == '[') s = s.substr(1);
        if (!s.empty() && s.back() == ']') s.pop_back();
        stringstream ss(s);
        string item;
        while (getline(ss, item, ',')) {
            item.erase(remove_if(item.begin(), item.end(), ::isspace), item.end());
            if (!item.empty()) arr.push_back(stoi(item));
        }
    }
    int target;
    if (!(cin >> target)) return 0;
    cout << binary_search(arr, target) << "\\n";
    return 0;
}
`;
  return { files: [{ name: 'main.cpp', content }] };
}
