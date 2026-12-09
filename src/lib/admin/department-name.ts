// Keep acronyms and the rest of the administrator's spelling intact.
export function capitalizeDepartmentName(name: string) {
  return name.replace(new RegExp('\\p{L}', 'u'), letter => letter.toUpperCase());
}
