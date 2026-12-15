import data from './network.json';
import { getDistance, type Point } from './projection';

export type RoadClass = 0 | 1 | 2; // street, avenue, highway
export type Neighbor = { node: number; length: number; roadClass: RoadClass };
export type MapLabel = { text: string; point: Point };
type Road = { from: number; to: number; roadClass: RoadClass };

const ROAD_CLASS_COUNT = 3;

/** The file stores base-36 differences to stay small. */
const decodeNumbers = (text: string) => text.split(' ').map((value) => parseInt(value, 36));

function decodeNodes() {
  const values = decodeNumbers(data.nodes);
  const points: Point[] = [];
  let current: Point = { x: 0, y: 0 };
  for (let i = 0; i < values.length; i += 2) {
    current = { x: current.x + values[i], y: current.y + values[i + 1] };
    points.push(current);
  }
  return points;
}

function decodeRoads() {
  const values = decodeNumbers(data.edges);
  const decoded: Road[] = [];
  let from = 0;
  for (let i = 0; i < values.length; i += 2) {
    from += values[i];
    const offset = Math.floor(values[i + 1] / ROAD_CLASS_COUNT);
    const roadClass = (values[i + 1] - offset * ROAD_CLASS_COUNT) as RoadClass;
    decoded.push({ from, to: from + offset, roadClass });
  }
  return decoded;
}

const decodeLabels = (rows: (string | number)[][]): MapLabel[] =>
  rows.map(([text, x, y]) => ({ text: String(text), point: { x: Number(x), y: Number(y) } }));

function connectNeighbors() {
  const list: Neighbor[][] = nodes.map(() => []);
  roads.forEach(({ from, to, roadClass }) => {
    const length = getDistance(nodes[from], nodes[to]);
    list[from].push({ node: to, length, roadClass });
    list[to].push({ node: from, length, roadClass });
  });
  return list;
}

const drawRoads = (roadClass: RoadClass) =>
  roads
    .filter((road) => road.roadClass === roadClass)
    .map(({ from, to }) => `M${nodes[from].x} ${nodes[from].y}L${nodes[to].x} ${nodes[to].y}`)
    .join('');

export const nodes = decodeNodes();
const roads = decodeRoads();
export const neighbors = connectNeighbors();

/** SVG path data for each layer. */
export const shapes = {
  streets: drawRoads(0),
  avenues: drawRoads(1),
  highways: drawRoads(2),
  parks: data.parks,
  water: data.water,
};

export const districtLabels = decodeLabels(data.districts);
export const highwayLabels = decodeLabels(data.highways);
export const BOUNDS = { left: -1930, right: 1930, top: -1436, bottom: 1446 };
