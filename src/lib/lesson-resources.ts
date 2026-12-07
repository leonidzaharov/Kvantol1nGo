export const IMAGE_RESOURCE_TITLE = "kvantolingo:image";

/** Only explicit absolute web addresses can be offered for pasting into src. */
export function isImageResourceUrl(url: string): boolean {
  if (!/^https?:\/\//i.test(url) || /[\s\u0000-\u001f\u007f]/.test(url)) return false;
  try {
    const parsed = new URL(url);
    return parsed.hostname !== "" && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}
