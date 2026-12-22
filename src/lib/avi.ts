function concat(chunks: Uint8Array[]) {
  const size = chunks.reduce((n, c) => n + c.length, 0);
  const out = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function fourcc(s: string) {
  return new TextEncoder().encode(s);
}
function u16(n: number) {
  return new Uint8Array([n & 255, (n >> 8) & 255]);
}
function u32(n: number) {
  return new Uint8Array([
    n & 255,
    (n >> 8) & 255,
    (n >> 16) & 255,
    (n >> 24) & 255,
  ]);
}
function chunk(id: string, data: Uint8Array) {
  const pad = data.length & 1 ? new Uint8Array([0]) : new Uint8Array();
  return concat([fourcc(id), u32(data.length), data, pad]);
}
function list(type: string, data: Uint8Array) {
  const body = concat([fourcc(type), data]);
  return concat([fourcc("LIST"), u32(body.length), body]);
}

export function muxMjpegAvi(
  frames: Uint8Array[],
  width: number,
  height: number,
  fps: number,
) {
  const jpeg = frames.map((frame) =>
    frame.length & 1 ? concat([frame, new Uint8Array([0])]) : frame,
  );
  const max = Math.max(...jpeg.map((f) => f.length));
  const micro = Math.round(1_000_000 / fps);
  const avih = concat([
    u32(micro),
    u32(max * fps),
    u32(0),
    u32(0x10),
    u32(jpeg.length),
    u32(0),
    u32(1),
    u32(max),
    u32(width),
    u32(height),
    u32(0),
    u32(0),
    u32(0),
    u32(0),
  ]);
  const strh = concat([
    fourcc("vids"),
    fourcc("MJPG"),
    u32(0),
    u16(0),
    u16(0),
    u32(0),
    u32(1),
    u32(fps),
    u32(0),
    u32(jpeg.length),
    u32(max),
    u32(0xffffffff),
    u32(0),
    u16(0),
    u16(0),
    u16(width),
    u16(height),
  ]);
  const strf = concat([
    u32(40),
    u32(width),
    u32(height),
    u16(1),
    u16(24),
    fourcc("MJPG"),
    u32(width * height * 3),
    u32(0),
    u32(0),
    u32(0),
    u32(0),
  ]);
  const hdrl = list(
    "hdrl",
    concat([
      chunk("avih", avih),
      list("strl", concat([chunk("strh", strh), chunk("strf", strf)])),
    ]),
  );
  const moviParts = jpeg.map((frame) => chunk("00dc", frame));
  const movi = list("movi", concat(moviParts));
  let indexOffset = 4;
  const idx = concat(
    jpeg.map((frame) => {
      const entry = concat([
        fourcc("00dc"),
        u32(0x10),
        u32(indexOffset),
        u32(frame.length),
      ]);
      indexOffset += 8 + frame.length;
      return entry;
    }),
  );
  const body = concat([fourcc("AVI "), hdrl, movi, chunk("idx1", idx)]);
  return concat([fourcc("RIFF"), u32(body.length), body]);
}
