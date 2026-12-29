export const styles = { classic: "Klasik", aegean: "Ege" } as const;
export type Style = keyof typeof styles;
export const prototypeIds = ["pump0", "market", "board"] as const;
export type PrototypeId = (typeof prototypeIds)[number];
type Design = { style: Style; overrides: Partial<Record<PrototypeId, Style>> };
export type Architecture = Design & {
  version: 1;
  presets: (Design & { name: string })[];
};

const valid = (value: unknown): value is Style =>
  value === "classic" || value === "aegean";

function design(raw: unknown): Design {
  const data = raw as Partial<Design> | null;
  const overrides: Design["overrides"] = {};
  for (const id of prototypeIds) {
    const value = data?.overrides?.[id];
    if (valid(value)) overrides[id] = value;
  }
  return { style: valid(data?.style) ? data.style : "classic", overrides };
}

export function normalizeArchitecture(raw: unknown): Architecture {
  const data = raw as Partial<Architecture> | null;
  if (data?.version !== 1) return { version: 1, ...design(null), presets: [] };
  const presets: Architecture["presets"] = [];
  if (Array.isArray(data.presets)) {
    for (const item of data.presets.slice(0, 3)) {
      const name =
        typeof item?.name === "string" ? item.name.trim().slice(0, 36) : "";
      if (name) presets.push({ name, ...design(item) });
    }
  }
  return { version: 1, ...design(data), presets };
}

export function styleFor(data: Design | undefined, id: PrototypeId): Style {
  return data?.overrides[id] ?? data?.style ?? "classic";
}
