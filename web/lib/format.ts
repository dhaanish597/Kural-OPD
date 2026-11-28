/** Local wall-clock time such as "10:42", or "" when the timestamp cannot be read. */
export function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/** "Lakshmi (58y)", with a fallback name and no age part when age is unknown. */
export function patientLabel(name: string | null, age: number | null, fallback: string): string {
  return `${name || fallback} ${age ? `(${age}y)` : ""}`.trim();
}
