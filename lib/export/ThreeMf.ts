// Writes a standard 3MF file that Bambu Studio and OrcaSlicer both read with
// colours:
// - every printable part is its own object, laid out on a grid of build
//   plates (one colour per plate where possible);
// - a body of another colour that belongs to a part (embedded or coloured
//   text) is a second part of the same object, so it moves with it;
// - each colour is an `m:colorgroup` (Bambu Studio reads these and offers to
//   map them to filaments), and Metadata/model_settings.config gives every
//   part a filament slot, numbered by colour (OrcaSlicer reads this).
// No printer or filament settings are included, so the slicer keeps the
// user's own presets.

import JsZip from "jszip";
import { colorNameOf } from "../data/FilamentColors";

export type MeshData = { vertices: ArrayLike<number>; triangles: ArrayLike<number> };

export type ThreeMfBody = { name: string; color: string; mesh: MeshData };

// One printable object: its first body is the main one.
export type ThreeMfPart = { name: string; bodies: ThreeMfBody[] };

export type PlateSize = { width: number; depth: number };

type Box = { minX: number; minY: number; minZ: number; maxX: number; maxY: number; maxZ: number };

const PLATE_MARGIN = 5;
const PART_GAP = 5;
// The slicers place plate n at (col, row) × plate size × 1.2.
const PLATE_PITCH = 1.2;

const boxOf = (meshes: MeshData[]): Box => {
  const box = { minX: Infinity, minY: Infinity, minZ: Infinity, maxX: -Infinity, maxY: -Infinity, maxZ: -Infinity };
  meshes.forEach(({ vertices }) => {
    for (let i = 0; i + 2 < vertices.length; i += 3) {
      const x = vertices[i];
      const y = vertices[i + 1];
      const z = vertices[i + 2];
      if (x < box.minX) box.minX = x;
      if (y < box.minY) box.minY = y;
      if (z < box.minZ) box.minZ = z;
      if (x > box.maxX) box.maxX = x;
      if (y > box.maxY) box.maxY = y;
      if (z > box.maxZ) box.maxZ = z;
    }
  });
  return box;
};

// The mesher repeats the vertices on shared edges for each face; merging them
// gives the slicer a closed mesh.
export const weldMesh = (mesh: MeshData, shift: [number, number, number] = [0, 0, 0]) => {
  const index = new Map<string, number>();
  const remap: number[] = [];
  const vertices: number[] = [];
  for (let i = 0; i + 2 < mesh.vertices.length; i += 3) {
    const x = mesh.vertices[i] - shift[0];
    const y = mesh.vertices[i + 1] - shift[1];
    const z = mesh.vertices[i + 2] - shift[2];
    const key = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`;
    let id = index.get(key);
    if (id == undefined) {
      id = vertices.length / 3;
      index.set(key, id);
      vertices.push(x, y, z);
    }
    remap.push(id);
  }
  const triangles: number[] = [];
  for (let i = 0; i + 2 < mesh.triangles.length; i += 3) {
    const a = remap[mesh.triangles[i]];
    const b = remap[mesh.triangles[i + 1]];
    const c = remap[mesh.triangles[i + 2]];
    if (a != b && b != c && a != c) triangles.push(a, b, c);
  }
  return { vertices, triangles };
};

export type Placement = { plate: number; x: number; y: number };

type Footprint = { width: number; depth: number; group: string };

// Shelf-packs footprints onto plates, a new plate for each group (colour).
// Something bigger than a plate gets a plate of its own.
export const packOnPlates = (items: Footprint[], plate: PlateSize): Placement[] => {
  const usableWidth = plate.width - 2 * PLATE_MARGIN;
  const usableDepth = plate.depth - 2 * PLATE_MARGIN;
  const order = items
    .map((it, index) => ({ ...it, index }))
    .sort((a, b) => (a.group == b.group ? b.depth - a.depth || b.width - a.width : a.group < b.group ? -1 : 1));
  const result: Placement[] = new Array(items.length);
  let plateIndex = -1;
  let group: string | undefined;
  let x = 0;
  let y = 0;
  let shelf = 0;
  const newPlate = () => {
    plateIndex += 1;
    x = 0;
    y = 0;
    shelf = 0;
  };
  order.forEach((item) => {
    if (item.group != group) {
      group = item.group;
      newPlate();
    }
    if (x > 0 && x + item.width > usableWidth) {
      x = 0;
      y += shelf + PART_GAP;
      shelf = 0;
    }
    if (y > 0 && y + item.depth > usableDepth) newPlate();
    result[item.index] = { plate: plateIndex, x: PLATE_MARGIN + x, y: PLATE_MARGIN + y };
    x += item.width + PART_GAP;
    shelf = Math.max(shelf, item.depth);
  });
  return result;
};

export const plateOriginOf = (plate: number, plateCount: number, size: PlateSize) => {
  const columns = Math.max(1, Math.ceil(Math.sqrt(plateCount)));
  const column = plate % columns;
  const row = Math.floor(plate / columns);
  return { x: column * size.width * PLATE_PITCH, y: row == 0 ? 0 : -row * size.depth * PLATE_PITCH };
};

const escapeXml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const num = (value: number) => {
  const rounded = Math.round(value * 1e4) / 1e4;
  return Object.is(rounded, -0) ? "0" : String(rounded);
};

const meshXml = (mesh: { vertices: number[]; triangles: number[] }) => {
  const out: string[] = ["<mesh><vertices>"];
  for (let i = 0; i < mesh.vertices.length; i += 3) {
    out.push(`<vertex x="${num(mesh.vertices[i])}" y="${num(mesh.vertices[i + 1])}" z="${num(mesh.vertices[i + 2])}"/>`);
  }
  out.push("</vertices><triangles>");
  for (let i = 0; i < mesh.triangles.length; i += 3) {
    out.push(`<triangle v1="${mesh.triangles[i]}" v2="${mesh.triangles[i + 1]}" v3="${mesh.triangles[i + 2]}"/>`);
  }
  out.push("</triangles></mesh>");
  return out.join("");
};

export type ThreeMfLayout = {
  colors: string[]; // filament slot n+1 = colors[n]
  plates: number;
  placements: Placement[];
};

const normalColor = (color: string) => color.toUpperCase();

// The name shown in the slicer's object list, with the colour to load.
export const objectNameOf = (part: ThreeMfPart) => {
  const colors = part.bodies.map((it) => colorNameOf(it.color)).filter((it, i, all) => all.indexOf(it) == i);
  return `${part.name} (${colors.join(" + ")})`;
};

export const layoutOf = (parts: ThreeMfPart[], plate: PlateSize): ThreeMfLayout => {
  // Filament slots in order of first use, main colours first.
  const colors: string[] = [];
  const use = (color: string) => {
    if (!colors.includes(normalColor(color))) colors.push(normalColor(color));
  };
  parts.forEach((part) => use(part.bodies[0].color));
  parts.forEach((part) => part.bodies.forEach((body) => use(body.color)));
  const footprints = parts.map((part) => {
    const box = boxOf(part.bodies.map((it) => it.mesh));
    const colorsOfPart = part.bodies.map((it) => normalColor(it.color));
    // Plates hold one main colour; a part with an inlay of another colour
    // goes on a plate with others like it.
    const group = [colors.indexOf(colorsOfPart[0]), ...colorsOfPart.slice(1).map((it) => colors.indexOf(it))]
      .map((it) => String(it).padStart(2, "0"))
      .join("+");
    return { width: box.maxX - box.minX, depth: box.maxY - box.minY, group };
  });
  const placements = packOnPlates(footprints, plate);
  const plates = placements.reduce((max, it) => Math.max(max, it.plate + 1), 0);
  return { colors, plates, placements };
};

export const threeMfOf = async (parts: ThreeMfPart[], plate: PlateSize, title: string) => {
  const { zip, layout } = threeMfZipOf(parts, plate, title);
  const blob = await zip.generateAsync({
    type: "blob",
    mimeType: "model/3mf",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
  return { blob, layout };
};

export const threeMfZipOf = (
  parts: ThreeMfPart[],
  plate: PlateSize,
  title: string
): { zip: JsZip; layout: ThreeMfLayout } => {
  const layout = layoutOf(parts, plate);
  const { colors, plates, placements } = layout;
  const resources: string[] = [];
  colors.forEach((color, index) => {
    resources.push(`<m:colorgroup id="${index + 1}"><m:color color="${color}FF"/></m:colorgroup>`);
  });
  const build: string[] = [];
  const config: string[] = [];
  let nextId = colors.length + 1;

  parts.forEach((part, partIndex) => {
    const box = boxOf(part.bodies.map((it) => it.mesh));
    // Each object's own coordinates start at 0,0,0; the build item places it.
    const shift: [number, number, number] = [box.minX, box.minY, box.minZ];
    const bodyIds: number[] = [];
    const partConfig: string[] = [];
    part.bodies.forEach((body) => {
      const id = nextId++;
      bodyIds.push(id);
      const slot = colors.indexOf(normalColor(body.color));
      const name = `${body.name} (${colorNameOf(body.color)})`;
      resources.push(
        `<object id="${id}" type="model" name="${escapeXml(name)}" pid="${slot + 1}" pindex="0">${meshXml(weldMesh(body.mesh, shift))}</object>`
      );
      partConfig.push(
        `    <part id="${id}" subtype="normal_part">\n` +
          `      <metadata key="name" value="${escapeXml(name)}"/>\n` +
          `      <metadata key="extruder" value="${slot + 1}"/>\n` +
          `    </part>`
      );
    });
    const objectId = nextId++;
    const name = objectNameOf(part);
    const mainSlot = colors.indexOf(normalColor(part.bodies[0].color));
    resources.push(
      `<object id="${objectId}" type="model" name="${escapeXml(name)}" pid="${mainSlot + 1}" pindex="0"><components>` +
        bodyIds.map((id) => `<component objectid="${id}"/>`).join("") +
        `</components></object>`
    );
    const placement = placements[partIndex];
    const origin = plateOriginOf(placement.plate, plates, plate);
    build.push(
      `<item objectid="${objectId}" transform="1 0 0 0 1 0 0 0 1 ${num(origin.x + placement.x)} ${num(origin.y + placement.y)} 0" printable="1"/>`
    );
    config.push(
      `  <object id="${objectId}">\n` +
        `    <metadata key="name" value="${escapeXml(name)}"/>\n` +
        `    <metadata key="extruder" value="${mainSlot + 1}"/>\n` +
        partConfig.join("\n") +
        `\n  </object>`
    );
  });

  const model =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:m="http://schemas.microsoft.com/3dmanufacturing/material/2015/02">\n` +
    `<metadata name="Title">${escapeXml(title)}</metadata>\n` +
    `<metadata name="Application">Gridfinity Tool Tray Generator</metadata>\n` +
    `<resources>\n${resources.join("\n")}\n</resources>\n` +
    `<build>\n${build.join("\n")}\n</build>\n` +
    `</model>\n`;
  const modelSettings = `<?xml version="1.0" encoding="UTF-8"?>\n<config>\n${config.join("\n")}\n</config>\n`;

  const zip = new JsZip();
  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
      `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
      `<Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>` +
      `<Default Extension="config" ContentType="text/xml"/>` +
      `</Types>`
  );
  zip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>` +
      `</Relationships>`
  );
  zip.file("3D/3dmodel.model", model);
  zip.file("Metadata/model_settings.config", modelSettings);
  return { zip, layout };
};
