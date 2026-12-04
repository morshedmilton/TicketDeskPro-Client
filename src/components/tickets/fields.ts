/** §5.5 field recipe — G3: one shared class instead of copy-pasted selects/textareas. */
const fieldClass =
  "w-full rounded-md border border-border bg-surface px-3 text-sm text-text transition-colors duration-(--motion-hover) placeholder:text-text-muted focus-visible:border-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export const selectClass = `flex h-10 ${fieldClass}`;
export const textareaClass = `flex min-h-24 resize-y py-2 ${fieldClass}`;
