export function redirectSystemPath({
  path,
}: {
  path: string;
  initial: boolean;
}) {
  const m = path.match(/(?:^|\/)(duel|d|vs|clan)\/([^/?#]+)/);
  return m
    ? "/?kind=" + m[1] + "&code=" + encodeURIComponent(m[2].slice(0, 251))
    : "/";
}
