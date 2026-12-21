export function summarizeDays(values: (number | null)[], range?: number[]) {
  const days = values.filter((v): v is number => v !== null).sort((a,b) => a-b);
  const n = days.length;
  const avg = n ? (days.reduce((a,b) => a+b,0)/n).toFixed(1) : '–';
  const median = n ? (days[Math.floor((n-1)/2)] + days[Math.floor(n/2)])/2 : '–';
  const within = range ? days.filter(d => d >= range[0] && d <= range[1]).length : null;
  return `เฉลี่ย ${avg} วัน มัธยฐาน ${median} สำเร็จ ${n}/${values.length}` +
    (within === null ? '' : ` ในกรอบ ${within}/${values.length}`);
}
