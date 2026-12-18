# In-app switcher

Build a development-only control that swaps the target between its current version and each variant, live on the real page. The panel is ready-made: copy [../assets/variant-switcher.js](../assets/variant-switcher.js) and write only the glue that connects it to the project's framework.

## Keep the change removable

The exploration must be easy to remove completely, because it is temporary code inside a real codebase.

1. Check `git status` first. Tell the user about uncommitted changes in files you need to touch.
2. Put all exploration code in one folder named `__variant-exploration__`, next to the target component. Follow a different location only if project conventions require it.
3. Add a `README.md` to that folder. List every file outside the folder that you changed, and how to undo each change.
4. Change as little existing code as possible, ideally one render site. Mark each change with a `variant-exploration` comment so that a search finds it.
   - Check who else uses the target and the components it wraps. Place the swap at a render site that only the explored page uses, so that other pages keep the original design. If that is not possible, tell the user which pages also change.
5. Leave the original component's code intact, and use it as the "Current" option.

## Switcher panel

1. Copy the template with a shell command, such as `cp <skill-dir>/assets/variant-switcher.js <target>/__variant-exploration__/`, so that its content is not rewritten. Do not edit it. In a TypeScript project, also copy `variant-switcher.d.ts` from the same folder.
2. Pass it one option per version, "Current" first. Use the variant letter as the id, such as `b`, and give each option its type tag, name, one-line idea, and the source on plugin variants, such as `source: "impeccable"`.
3. Call `mountSwitcher(options, onChange)` once after mount, and call the returned function on unmount. `onChange` receives the active id: render that option.

The panel already provides the labeled buttons with `aria-pressed`, the active variant's idea, collapsing, a Move button that shifts the panel to another corner when it covers the design, the `?variant=` query parameter, restoring the choice after in-app navigation, and styles isolated in a shadow root. Do not rebuild any of this.

The glue must:

- Mount the switcher only in development, using the framework's own check, such as `import.meta.env.DEV` or `process.env.NODE_ENV !== "production"`. Production builds must render the original component and include no switcher.
- Render "Current" until `onChange` first fires. This avoids a hydration mismatch with server rendering.
- In server components, live in a client component. Pass server-rendered variants to it as props or children, so that data fetching stays on the server.
- Give each variant the same props and data source as the original. Shared hooks keep behavior comparable.

Glue in React:

```tsx
"use client"; // only with server components
// variant-exploration: temporary exploration code, do not ship
import { useEffect, useState, type ComponentProps } from "react";
import { mountSwitcher } from "./variant-switcher.js";

type Props = ComponentProps<typeof Original>;
const options = [
  { id: "current", tag: "Reference", name: "Current", idea: "Existing design", render: (p: Props) => <Original {...p} /> },
  { id: "a", tag: "Similar", name: "Denser rows", idea: "Compresses rows for faster comparison", render: (p: Props) => <VariantA {...p} /> },
  { id: "e", tag: "Different", source: "impeccable", name: "Editorial layout", idea: "Leads with the plan story", render: (p: Props) => <VariantE {...p} /> },
];

export function TargetExploration(props: Props) {
  const [active, setActive] = useState("current");
  // Next.js check; with Vite use import.meta.env.DEV
  useEffect(() => (process.env.NODE_ENV === "production" ? undefined : mountSwitcher(options, setActive)), []);
  return (options.find((o) => o.id === active) ?? options[0]).render(props);
}
```

Glue in Vue:

```vue
<script setup lang="ts">
// variant-exploration: temporary exploration code, do not ship
import { onMounted, onUnmounted, ref } from "vue";
import { mountSwitcher } from "./variant-switcher.js";
const options = [/* same shape, with component: Original, VariantA, ... */];
const active = ref("current");
let unmount: (() => void) | undefined;
onMounted(() => { if (import.meta.env.DEV) unmount = mountSwitcher(options, (id) => (active.value = id)); });
onUnmounted(() => unmount?.());
</script>
<template><component :is="(options.find((o) => o.id === active) ?? options[0]).component" v-bind="$attrs" /></template>
```

## Verify

1. Run the project's type check and lint.
2. Start the app, or use the dev server that already runs. Confirm that the server runs this checkout, because another checkout can hold the same port.
3. Keep browser profiles and check scripts in a new temporary folder, and use a free debugging port, because other sessions can run at the same time.
4. Open the page and select every option. Use browser tools if available, and capture screenshots of each variant.
5. Fix all failures in one batch, then confirm once. If you cannot open the page here, report the browser check as blocked, list what the user needs to check, and stop checking. Do not build a substitute setup.

## Cleanup

1. Delete every `__variant-exploration__` folder.
2. Undo the changes listed in its `README.md`.
3. Search the project for `variant-exploration` and `__variant-exploration__`. The search must find nothing, apart from intended references in this skill or its installation.
4. Run the type check again.
