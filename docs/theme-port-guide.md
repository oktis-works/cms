# Theme Port Guide: React → Solid (v3.0.0)

OkCMS v3.0.0 requires **Solid-only themes**. React themes are no longer supported.

## Key Differences

| Aspect | React (v2.x) | Solid (v3.0.0) |
|--------|--------------|----------------|
| Engine | `react` or `solid` | `solid` only |
| JSX | `className` | `class` (or `classList`) |
| State | `useState` | `createSignal` |
| Effects | `useEffect` | `createEffect` / `onMount` |
| Context | `useContext` | `useContext` (same) |
| Refs | `useRef` | `createRef` |
| Memo | `React.memo` | `memo` (from solid-js) |
| Children | `props.children` | `props.children` (same) |

## Manifest Updates

**v2.x:**
```json
{
  "render": {
    "engine": "react"
  }
}
```

**v3.0.0:**
```json
{
  "render": {
    "engine": "solid"
  }
}
```

## Component Migration Patterns

### 1. Functional Components

**React:**
```tsx
import { useState, useEffect } from 'react';

export function Card({ title, children }) {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    document.title = `Count: ${count}`;
  }, [count]);
  
  return (
    <div className="card">
      <h2>{title}</h2>
      <p>Count: {count}</p>
      <button onClick={() => setCount(c => c + 1)}>Increment</button>
      {children}
    </div>
  );
}
```

**Solid:**
```tsx
import { createSignal, createEffect, onMount } from 'solid-js';

export function Card({ title, children }) {
  const [count, setCount] = createSignal(0);
  
  createEffect(() => {
    document.title = `Count: ${count()}`;
  });
  
  return (
    <div class="card">
      <h2>{title}</h2>
      <p>Count: {count()}</p>
      <button onClick={() => setCount(c => c + 1)}>Increment</button>
      {children}
    </div>
  );
}
```

### 2. Event Handlers

**React:** `onClick`, `onChange`, `onSubmit`
**Solid:** `onClick`, `onChange`, `onSubmit` (same names, but use `() =>` not `{}`)

```tsx
// React
<button onClick={handleClick}>Click</button>

// Solid
<button onClick={handleClick}>Click</button>
// or inline
<button onClick={() => setCount(c => c + 1)}>Click</button>
```

### 3. Conditional Rendering

**React:**
```tsx
{show && <div>Content</div>}
{items.map(item => <Item key={item.id} {...item} />)}
```

**Solid:**
```tsx
{show() && <div>Content</div>}
{items().map(item => <Item key={item.id} {...item} />)}
```

### 4. Props & Spread

**React:** `...props`
**Solid:** `...props` (same)

```tsx
// Both
<div {...props} class="custom" />
```

### 5. Refs

**React:**
```tsx
const inputRef = useRef<HTMLInputElement>(null);
<input ref={inputRef} />;
inputRef.current?.focus();
```

**Solid:**
```tsx
const inputRef = createRef<HTMLInputElement>();
<input ref={inputRef} />;
onMount(() => inputRef.current?.focus());
```

## Solid-Specific Features

### 1. Fine-Grained Reactivity

No re-renders - only changed DOM nodes update:

```tsx
const [count, setCount] = createSignal(0);
const double = () => count() * 2; // Derived signal

// Only the text node updates, not the whole component
<div>{double()}</div>
```

### 2. Control Flow Components

```tsx
import { For, Show, Switch, Match } from 'solid-js';

<For each={items()}>{item => <Item {...item} />}</For>
<Show when={show()}>
  <div>Visible</div>
</Show>
```

### 3. Islands Hydration

Theme components hydrate independently:

```tsx
// In theme manifest
{
  "provides": {
    "Header": { "island": true },
    "Footer": { "island": true }
  }
}
```

## CSS Migration

CSS is unchanged - Solid uses standard CSS:

```tsx
// CSS Modules, Tailwind, plain CSS all work
import styles from './Card.module.css';
<div class={styles.card}>Content</div>

// Or Tailwind
<div class="bg-white rounded-lg shadow p-4">Content</div>
```

## Theme Builder

```bash
# Build theme (Solid SSR artifact)
okcms theme:build

# Dev mode with hot reload
okcms theme:dev
```

## Common Migration Issues

| Issue | Solution |
|-------|----------|
| `className` not working | Use `class` |
| `onClick={handleClick}` not firing | Use `onClick={handleClick}` (same) but ensure function reference |
| State not updating | Use signals: `count()` not `count`, `setCount(c => c + 1)` |
| `useEffect` runs twice | Solid runs once; use `onMount` for mount-only |
| Children not rendering | Use `props.children` (same) but ensure it's a function if dynamic |

## Verification

```bash
# Check theme manifest
cat theme.json | jq '.render.engine'  # must be "solid"

# Build test
okcms theme:build

# Dev test
okcms theme:dev
```

## Resources

- [SolidJS Docs](https://www.solidjs.com/)
- [SolidJS Migration from React](https://www.solidjs.com/guides/migrating-from-react)
- [OkCMS Theme Development](../theme-development.md)