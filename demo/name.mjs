export const displayName = name => {
  if (typeof name !== 'string') return '';

  const trimmed = name.replace(/^[\s\u200B]+|[\s\u200B]+$/g, '');
  const normalized = trimmed.normalize('NFC');
  return [...normalized].slice(0, 40).join('');
};
