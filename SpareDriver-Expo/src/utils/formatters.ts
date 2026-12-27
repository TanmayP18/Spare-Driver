export const formatRating = (value: number | string | undefined | null): string => {
  if (value === undefined || value === null) return '0.00';
  const num = Number(value);
  if (!isFinite(num)) return '0.00';
  return num.toFixed(2);
};
