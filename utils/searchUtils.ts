
export const normalizeText = (text: string): string => {
  if (!text) return "";
  return text.toLowerCase().trim();
};

export const isSmartMatch = (text: string, query: string): boolean => {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return true;
  
  const tokens = normalizedQuery.split(/\s+/).filter(t => t.length > 0);
  const normalizedText = normalizeText(text);
  
  return tokens.every(token => normalizedText.includes(token));
};
