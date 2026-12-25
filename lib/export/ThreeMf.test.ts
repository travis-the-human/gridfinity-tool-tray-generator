import { describe, expect, it } from "vitest";
import JsZip from "jszip";
import { layoutOf, packOnPlates, plateOriginOf, threeMfZipOf, weldMesh, ThreeMfPart } from "./ThreeMf";

const cube = (x: number, y: number, z: number, size: number) => {
  // Two triangles per face, vertices repeated per face like the mesher does.
  const corners = (dx: number[], dy: number[], dz: number[]) => [dx, dy, dz];
  const faces = [
    [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]],
    [[0, 0, 1], [0, 1, 1], [1, 1, 1], [1, 0, 1]],
  ];
  void corners;
  const vertices: number[] = [];
  const triangles: number[] = [];
  faces.forEach((face) => {
    const base = vertices.length / 3;
    face.forEach(([a, b, c]) => vertices.push(x + a * size, y + b * size, z + c * size));
    triangles.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });
  return { vertices, triangles };
};

describe("3MF export", () => {
  it("welds repeated vertices", () => {
    const mesh = { vertices: [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0], triangles: [0, 1, 2, 3, 5, 4] };
    const welded = weldMesh(mesh);
    expect(welded.vertices.length).toBe(12);
    expect(welded.triangles).toEqual([0, 1, 2, 1, 3, 2]);
  });

  it("puts each colour on its own plates", () => {
    const placements = packOnPlates(
      [
        { width: 100, depth: 100, group: "00" },
        { width: 100, depth: 100, group: "01" },
        { width: 100, depth: 100, group: "00" },
      ],
      { width: 256, depth: 256 }
    );
    expect(placements[0].plate).toBe(placements[2].plate);
    expect(placements[1].plate).not.toBe(placements[0].plate);
  });

  it("starts a new plate when one is full", () => {
    const items = Array.from({ length: 5 }, () => ({ width: 120, depth: 120, group: "00" }));
    const placements = packOnPlates(items, { width: 256, depth: 256 });
    expect(placements.map((it) => it.plate)).toEqual([0, 0, 0, 0, 1]);
  });

  it("lays plates out like the slicers do", () => {
    expect(plateOriginOf(0, 3, { width: 256, depth: 256 })).toEqual({ x: 0, y: 0 });
    expect(plateOriginOf(1, 3, { width: 256, depth: 256 }).x).toBeCloseTo(307.2);
    expect(plateOriginOf(2, 3, { width: 256, depth: 256 }).y).toBeCloseTo(-307.2);
  });

  it("writes colours, parts and filament slots", async () => {
    const parts: ThreeMfPart[] = [
      {
        name: "Drawer - Bin",
        bodies: [
          { name: "Drawer - Bin", color: "#545454", mesh: cube(10, 10, -5, 40) },
          { name: "Drawer - Bin-text", color: "#FFFFFF", mesh: cube(20, 20, 30, 5) },
        ],
      },
      { name: "Drawer - Baseplate", bodies: [{ name: "Drawer - Baseplate", color: "#000000", mesh: cube(0, 0, 0, 50) }] },
    ];
    expect(layoutOf(parts, { width: 256, depth: 256 }).colors).toEqual(["#545454", "#000000", "#FFFFFF"]);
    const built = threeMfZipOf(parts, { width: 256, depth: 256 }, "Test");
    expect(built.layout.plates).toBe(2);
    const zip = await JsZip.loadAsync(await built.zip.generateAsync({ type: "uint8array" }));
    const model = await zip.file("3D/3dmodel.model")!.async("string");
    const settings = await zip.file("Metadata/model_settings.config")!.async("string");
    expect(model).toContain('<m:colorgroup id="3"><m:color color="#FFFFFFFF"/>');
    expect(model).toContain('name="Drawer - Bin (Dark Gray + White)"');
    expect(model).toMatch(/<components><component objectid="\d+"\/><component objectid="\d+"\/><\/components>/);
    expect(settings).toContain('<metadata key="extruder" value="3"/>');
    // Each object starts at z = 0 in its own coordinates.
    expect(model).not.toContain('z="-5"');
    expect(zip.file("[Content_Types].xml")).toBeTruthy();
  });
});
