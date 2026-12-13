import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, resolve as pathResolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { registerHooks, stripTypeScriptTypes } from 'node:module';

const TESTS_DIR = dirname(fileURLToPath(import.meta.url));
const MOBILE_DIR = pathResolve(TESTS_DIR, '..');
const SRC_DIR = pathResolve(MOBILE_DIR, 'src');

const MOCK_MAP = new Map([
  ['react', pathToFileURL(pathResolve(TESTS_DIR, 'helpers/react-shim.mjs')).href],
  ['lucide-react-native', pathToFileURL(pathResolve(TESTS_DIR, 'helpers/lucide-stub.mjs')).href],
  ['@/db', pathToFileURL(pathResolve(TESTS_DIR, 'helpers/mock-db.mjs')).href],
  ['@/hooks/useUser', pathToFileURL(pathResolve(TESTS_DIR, 'helpers/mock-user.mjs')).href],
  ['@/hooks/context/useUser', pathToFileURL(pathResolve(TESTS_DIR, 'helpers/mock-user.mjs')).href],
]);

function resolveFileCandidate(basePath) {
  const candidates = [
    basePath,
    `${basePath}.ts`,
    `${basePath}.tsx`,
    `${basePath}.mjs`,
    `${basePath}.js`,
    pathResolve(basePath, 'index.ts'),
    pathResolve(basePath, 'index.tsx'),
    pathResolve(basePath, 'index.mjs'),
    pathResolve(basePath, 'index.js'),
  ];
  for (const c of candidates) {
    if (existsSync(c) && statSync(c).isFile()) {
      return pathToFileURL(c).href;
    }
  }
  return null;
}

function transformProviderJsx(source) {
  let out = source;
  const openRe = /<([A-Za-z0-9_$.]+)\s+value=\{/g;
  let match;
  while ((match = openRe.exec(out)) !== null) {
    const tag = match[1];
    const startIdx = match.index;
    let i = match.index + match[0].length;
    let depth = 1;
    while (i < out.length && depth > 0) {
      if (out[i] === '{') depth += 1;
      else if (out[i] === '}') depth -= 1;
      i += 1;
    }
    if (depth !== 0) break;
    const valueExpr = out.slice(match.index + match[0].length, i - 1);
    const rest = out.slice(i);
    const closeMatch = rest.match(
      new RegExp(`^\\s*>\\s*\\{children\\}\\s*</${tag.replace('.', '\\.')}>`)
    );
    if (!closeMatch) continue;
    const replacement = `React.createElement(${tag}, { value: ${valueExpr} }, children)`;
    out =
      out.slice(0, startIdx) +
      replacement +
      out.slice(i + closeMatch[0].length);
    openRe.lastIndex = startIdx + replacement.length;
  }
  return out;
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (MOCK_MAP.has(specifier)) {
      return { url: MOCK_MAP.get(specifier), shortCircuit: true };
    }
    if (specifier.startsWith('@/')) {
      const target = pathResolve(SRC_DIR, specifier.slice(2));
      const found = resolveFileCandidate(target);
      if (found) {
        return { url: found, shortCircuit: true };
      }
    }
    if (
      (specifier.startsWith('./') || specifier.startsWith('../')) &&
      context.parentURL?.startsWith('file://')
    ) {
      const parentDir = dirname(fileURLToPath(context.parentURL));
      const target = pathResolve(parentDir, specifier);
      const found = resolveFileCandidate(target);
      if (found) {
        return { url: found, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },

  load(url, context, nextLoad) {
    if (url.endsWith('.tsx')) {
      const filePath = fileURLToPath(url);
      const raw = readFileSync(filePath, 'utf8');
      const noJsx = transformProviderJsx(raw);
      const stripped = stripTypeScriptTypes(noJsx, { mode: 'strip' });
      return {
        format: 'module',
        source: stripped,
        shortCircuit: true,
      };
    }
    if (url.endsWith('.ts')) {
      const filePath = fileURLToPath(url);
      const raw = readFileSync(filePath, 'utf8');
      const stripped = stripTypeScriptTypes(raw, { mode: 'strip' });
      return {
        format: 'module',
        source: stripped,
        shortCircuit: true,
      };
    }
    return nextLoad(url, context);
  },
});
