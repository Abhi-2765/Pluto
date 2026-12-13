// Minimal React Hooks & Context runtime for headless provider/hook testing in Node.
const contextValues = new Map();

let currentComponent = null;
let hookIndex = 0;
let pendingRenders = new Set();

function depsChanged(prev, next) {
  if (!prev || !next) return true;
  if (prev.length !== next.length) return true;
  for (let i = 0; i < prev.length; i++) {
    if (!Object.is(prev[i], next[i])) return true;
  }
  return false;
}

export function createContext(defaultValue) {
  const ctx = {
    _defaultValue: defaultValue,
    Provider: function ContextProvider({ value, children }) {
      const prev = contextValues.has(ctx) ? contextValues.get(ctx) : undefined;
      const hadPrev = contextValues.has(ctx);
      contextValues.set(ctx, value);
      try {
        return typeof children === 'function' ? children() : children;
      } finally {
        if (hadPrev) {
          contextValues.set(ctx, prev);
        } else {
          contextValues.delete(ctx);
        }
      }
    },
  };
  return ctx;
}

export function useContext(ctx) {
  return contextValues.has(ctx) ? contextValues.get(ctx) : ctx._defaultValue;
}

export function useState(initial) {
  const comp = currentComponent;
  const idx = hookIndex++;
  if (!(idx in comp.hooks)) {
    comp.hooks[idx] = typeof initial === 'function' ? initial() : initial;
  }
  const setState = (updater) => {
    const prev = comp.hooks[idx];
    const next = typeof updater === 'function' ? updater(prev) : updater;
    if (!Object.is(prev, next)) {
      comp.hooks[idx] = next;
      comp.scheduleRender();
    }
  };
  return [comp.hooks[idx], setState];
}

export function useRef(initial) {
  const comp = currentComponent;
  const idx = hookIndex++;
  if (!(idx in comp.hooks)) {
    comp.hooks[idx] = { current: initial };
  }
  return comp.hooks[idx];
}

export function useMemo(factory, deps) {
  const comp = currentComponent;
  const idx = hookIndex++;
  const prev = comp.hooks[idx];
  if (!prev || depsChanged(prev.deps, deps)) {
    comp.hooks[idx] = { value: factory(), deps };
  }
  return comp.hooks[idx].value;
}

export function useCallback(fn, deps) {
  return useMemo(() => fn, deps);
}

export function useEffect(effect, deps) {
  const comp = currentComponent;
  const idx = hookIndex++;
  const prev = comp.hooks[idx];
  if (!prev || depsChanged(prev.deps, deps)) {
    comp.pendingEffects.push({ idx, effect, deps, prevCleanup: prev?.cleanup });
  }
}

export function createElement(type, props, ...children) {
  const flatChildren = children.length <= 1 ? children[0] : children;
  if (typeof type === 'function') {
    return () => type({ ...(props || {}), children: flatChildren });
  }
  return flatChildren;
}

function createInstance(renderFn, onUpdate) {
  const inst = {
    hooks: [],
    pendingEffects: [],
    mounted: true,
    render() {
      if (!inst.mounted) return null;
      const prevComp = currentComponent;
      const prevIdx = hookIndex;
      currentComponent = inst;
      hookIndex = 0;
      inst.pendingEffects = [];
      let out;
      try {
        out = renderFn();
      } finally {
        currentComponent = prevComp;
        hookIndex = prevIdx;
      }
      const effectsToRun = inst.pendingEffects;
      inst.pendingEffects = [];
      for (const eff of effectsToRun) {
        if (typeof eff.prevCleanup === 'function') {
          eff.prevCleanup();
        }
        const cleanup = eff.effect();
        inst.hooks[eff.idx] = { deps: eff.deps, cleanup };
      }
      return typeof out === 'function' ? out() : out;
    },
    scheduleRender() {
      if (!inst.mounted) return;
      pendingRenders.add(onUpdate);
    },
    unmount() {
      inst.mounted = false;
      for (const h of inst.hooks) {
        if (h && typeof h.cleanup === 'function') {
          h.cleanup();
        }
      }
    },
  };
  return inst;
}

/**
 * Mounts nested Providers and a consumer hook function for testing.
 * Returns { current, flush, unmount } where `current()` returns the latest hook output.
 */
export async function mountProviders(providers, readHook) {
  let latestValue;
  const instances = [];

  const renderTree = () => {
    let node = () => {
      latestValue = readHook();
      return latestValue;
    };
    for (let i = providers.length - 1; i >= 0; i--) {
      const Provider = providers[i];
      const child = node;
      node = () => {
        if (!instances[i]) {
          instances[i] = createInstance(
            () => Provider({ children: child }),
            renderTree
          );
        }
        return instances[i].render();
      };
    }
    return node();
  };

  renderTree();

  const flush = async (rounds = 5) => {
    for (let i = 0; i < rounds; i++) {
      await new Promise((r) => setTimeout(r, 0));
      if (pendingRenders.size > 0) {
        pendingRenders.clear();
        renderTree();
      }
    }
  };

  await flush();

  return {
    get current() {
      return latestValue;
    },
    flush,
    unmount() {
      for (const inst of instances) {
        inst?.unmount();
      }
    },
  };
}

export default {
  createContext,
  useContext,
  useState,
  useRef,
  useMemo,
  useCallback,
  useEffect,
  createElement,
};
