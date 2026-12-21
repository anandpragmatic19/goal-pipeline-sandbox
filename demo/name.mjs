export const displayName = name => (
  typeof name === 'string' ? name.replace(/^[\s\u200B]+|[\s\u200B]+$/g, '') : ''
);
