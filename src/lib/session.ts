export const session: {
  top: { id: string; percent: number }[];
  alias: string;
} = { top: [], alias: "Moi" };

export function rememberTop(top: { id: string; percent: number }[]) {
  session.top = top;
}
