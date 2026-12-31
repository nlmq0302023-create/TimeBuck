export type TokenKind =
  | 'plain'
  | 'keyword'
  | 'string'
  | 'comment'
  | 'number'
  | 'decorator'
  | 'builtin';

export interface CodeToken {
  kind: TokenKind;
  text: string;
}

const PYTHON_KEYWORDS = new Set([
  'False',
  'None',
  'True',
  'and',
  'as',
  'assert',
  'async',
  'await',
  'break',
  'class',
  'continue',
  'def',
  'del',
  'elif',
  'else',
  'except',
  'finally',
  'for',
  'from',
  'global',
  'if',
  'import',
  'in',
  'is',
  'lambda',
  'nonlocal',
  'not',
  'or',
  'pass',
  'raise',
  'return',
  'try',
  'while',
  'with',
  'yield',
]);

const PYTHON_BUILTINS = new Set([
  'bool',
  'dict',
  'float',
  'int',
  'len',
  'list',
  'max',
  'min',
  'print',
  'range',
  'round',
  'set',
  'str',
  'tuple',
  'Path',
  'List',
  'Optional',
  'Tuple',
]);

const TOKEN_REGEX =
  /(#.*$|@[A-Za-z_]\w*|"""[\s\S]*?"""|'''[\s\S]*?'''|f?"(?:\\.|[^"\\])*"|f?'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*\b)/gm;

export function tokenizeLine(
  line: string,
  language: 'python' | 'text' | 'markdown',
): CodeToken[] {
  if (language === 'text') {
    if (line.trim().startsWith('#')) {
      return [{ kind: 'comment', text: line }];
    }
    const parts = line.split(/(>=|==|<=)/);
    if (parts.length === 3) {
      return [
        { kind: 'builtin', text: parts[0] },
        { kind: 'keyword', text: parts[1] },
        { kind: 'number', text: parts[2] },
      ];
    }
    return [{ kind: 'plain', text: line }];
  }

  if (language === 'markdown') {
    if (/^#{1,3}\s/.test(line)) {
      return [{ kind: 'keyword', text: line }];
    }
    if (line.trim().startsWith('```')) {
      return [{ kind: 'comment', text: line }];
    }
    return [{ kind: 'plain', text: line }];
  }

  const tokens: CodeToken[] = [];
  let lastIndex = 0;
  TOKEN_REGEX.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = TOKEN_REGEX.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ kind: 'plain', text: line.slice(lastIndex, match.index) });
    }
    const text = match[0];
    let kind: TokenKind = 'plain';
    if (text.startsWith('#')) {
      kind = 'comment';
    } else if (text.startsWith('@')) {
      kind = 'decorator';
    } else if (
      text.startsWith('"') ||
      text.startsWith("'") ||
      text.startsWith('f"') ||
      text.startsWith("f'")
    ) {
      kind = 'string';
    } else if (/^\d/.test(text)) {
      kind = 'number';
    } else if (PYTHON_KEYWORDS.has(text)) {
      kind = 'keyword';
    } else if (PYTHON_BUILTINS.has(text)) {
      kind = 'builtin';
    }
    tokens.push({ kind, text });
    lastIndex = match.index + text.length;
  }

  if (lastIndex < line.length) {
    tokens.push({ kind: 'plain', text: line.slice(lastIndex) });
  }

  return tokens.length > 0 ? tokens : [{ kind: 'plain', text: '' }];
}
