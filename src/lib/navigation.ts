/** Which main destination owns this screen, including preserved legacy links. */
export function activeDestination(path: string) {
  if (/^\/(circle|group|friends|messages|u)(\/|$)/.test(path)) return "/circle";
  if (/^\/(drops|reveal)(\/|$)/.test(path)) return "/drops";
  if (/^\/(profile|settings|admin|history|welcome)(\/|$)/.test(path)) return "/profile";
  if (path === "/create") return "/create";
  return "/";
}