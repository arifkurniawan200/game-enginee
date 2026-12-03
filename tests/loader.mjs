import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');

export async function resolve(specifier, context, nextResolve) {
  if (specifier === '/shared/protocol.js') {
    return {
      shortCircuit: true,
      url: pathToFileURL(path.join(ROOT, 'src/shared/protocol.js')).href,
    };
  }
  if (specifier === '/vendor/three/three.module.js') {
    return {
      shortCircuit: true,
      url: pathToFileURL(path.join(ROOT, 'node_modules/three/build/three.module.js')).href,
    };
  }
  if (specifier.startsWith('/core/')) {
    return {
      shortCircuit: true,
      url: pathToFileURL(path.join(ROOT, 'public', specifier.slice(1))).href,
    };
  }
  return nextResolve(specifier, context);
}
