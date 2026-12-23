/** Coarse, best-effort labels for playtest reports. Never send the user-agent
 * string, stable hardware identifiers or exact OS/browser versions. */
export function deviceLabels(agent: string, touches: number) {
  const tablet = /iPad/.test(agent) || (/Macintosh/.test(agent) && touches > 1);
  const android = /Android/.test(agent);
  const phone = /iPhone|iPod/.test(agent);
  const os =
    tablet || phone
      ? "iOS"
      : android
        ? "Android"
        : /Windows/.test(agent)
          ? "Windows"
          : /Mac OS/.test(agent)
            ? "macOS"
            : /CrOS/.test(agent)
              ? "ChromeOS"
              : /Linux/.test(agent)
                ? "Linux"
                : "Other";
  const device =
    tablet || (android && !/Mobile/.test(agent))
      ? "Tablet"
      : phone || android
        ? "Phone"
        : os === "Other"
          ? "Other"
          : "Desktop";
  const browser = /Edg(A|iOS)?\//.test(agent)
    ? "Edge"
    : /Firefox|FxiOS/.test(agent)
      ? "Firefox"
      : /Chrome|CriOS/.test(agent)
        ? "Chromium"
        : /Safari/.test(agent)
          ? "Safari"
          : "Other";
  return { device, os, browser };
}
