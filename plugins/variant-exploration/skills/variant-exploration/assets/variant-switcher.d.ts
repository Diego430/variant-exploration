// variant-exploration: temporary exploration code, do not ship.
export interface SwitcherOption {
  id: string;
  tag: string;
  name: string;
  idea?: string;
  source?: string;
  [extra: string]: unknown; // render functions, components, ...
}

export function mountSwitcher(options: SwitcherOption[], onChange: (id: string) => void): () => void;
