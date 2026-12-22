export function day(now = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
export function silence(
  now = Date.now(),
  force = process.env.EXPO_PUBLIC_SILENCE_FLAG,
) {
  return (
    force === "true" ||
    ["2027-04-17", "2027-05-01"].some((d) => {
      const start = Date.parse(d + "T00:00:00+02:00");
      return now >= start && now < start + 44 * 3600000;
    })
  );
}
