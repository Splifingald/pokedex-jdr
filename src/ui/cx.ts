/** Assemble des classes en ignorant les valeurs fausses. */
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')
