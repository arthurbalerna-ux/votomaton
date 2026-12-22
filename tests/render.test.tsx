import React, { act } from "react";
import { createRoot } from "test-renderer";
import { Art, warning } from "../src/cards";
import { result, feast, qs } from "../src/model";
import { Question } from "../src/scan";
import { Duel, Quiz } from "../src/play";
import {
  mkdirSync,
  writeFileSync,
  existsSync,
  mkdtempSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const v = result("12".repeat(32), [], 0);
async function render(element: React.ReactElement) {
  const root = createRoot();
  await act(async () => {
    root.render(element);
  });
  const json = JSON.stringify(root.container.toJSON());
  await act(async () => {
    root.unmount();
  });
  return json;
}
for (const story of [true, false]) {
  test("Photomaton " + (story ? "story" : "carré"), async () => {
    const data = {
      story,
      v,
      mode: "Un pote" as const,
      name: "Bob",
      show: false,
      hide: false,
      secret: false,
      link: "",
      photo: { uri: "private.jpg", hash: "secret", frame: "" },
    };
    const s = await render(<Art {...data} />);
    expect(s.split(warning)).toHaveLength(3);
    expect(s).not.toContain("private.jpg");
    expect(s).toContain(v.c.tribe_name);
    const festive = await render(<Art {...data} festive />);
    expect(festive).toContain("ÉDITION RÉVEILLON");
    expect(festive.split(warning)).toHaveLength(3);
    expect(festive).not.toContain("private.jpg");
    expect(JSON.parse(s)).toMatchSnapshot();
    const group = await render(
      <Art {...data} table={feast("ff".repeat(32), ["Alice", "Bob"])} />,
    );
    expect(group).toContain("PALMARÈS");
  });
}
test("Boutons de jeu accessibles", async () => {
  for (const screen of [
    <Question key="q" n={0} q={qs[0]} choose={() => {}} />,
    <Duel key="d" finish={() => {}} />,
    <Quiz key="t" daily timed={false} finish={() => {}} />,
  ])
    expect(await render(screen)).toContain("accessibilityLabel");
});
test("Nettoyage du cache de la cabine", () => {
  const cache = mkdtempSync(tmpdir() + "/voto-");
  process.env.VOTO_TEST_CACHE = cache;
  jest.resetModules();
  const { purge } = require("../src/photo");
  mkdirSync(cache + "/votomaton");
  writeFileSync(cache + "/votomaton/photo.jpg", "fixture");
  purge();
  purge();
  expect(existsSync(cache + "/votomaton")).toBe(false);
  rmSync(cache, { recursive: true });
});
