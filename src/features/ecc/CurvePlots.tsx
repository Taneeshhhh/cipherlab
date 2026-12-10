import { useId, type MouseEvent } from 'react';
import { FigureCaption } from '../../components/ui/FigureCaption';
import { realPoint, type Addition, type Curve, type Point } from '../../crypto/ellipticCurve';

const realX = (x: number) => 240 + x * 38;
const realY = (y: number) => 196 - y * 38;
const grid = Array.from({ length: 11 }, (_, index) => index - 5);

function realCurvePath(curve: Curve<number>, branch: 1 | -1) {
  function axisCrossing(inside: number, outside: number) {
    for (let iteration = 0; iteration < 20; iteration++) {
      const midpoint = (inside + outside) / 2;
      if (realPoint(curve, midpoint, branch)) inside = midpoint;
      else outside = midpoint;
    }
    return `${realX(inside).toFixed(2)} ${realY(0)}`;
  }
  const commands: string[] = [];
  let previous: Point<number> = null;
  for (let step = -550; step <= 550; step++) {
    const x = step / 100;
    const point = realPoint(curve, x, branch);
    if (point) {
      if (!previous && step > -550) commands.push(`M${axisCrossing(x, (step - 1) / 100)}`);
      commands.push(`${previous || step > -550 ? 'L' : 'M'}${realX(x).toFixed(2)} ${realY(point.y).toFixed(2)}`);
    } else if (previous) {
      commands.push(`L${axisCrossing(previous.x, x)}`);
    }
    previous = point;
  }
  return commands.join(' ');
}

export function formatPoint(point: Point<number | bigint>) {
  if (!point) return '∞';
  const coordinate = (value: number | bigint) =>
    typeof value === 'bigint' ? String(value) : String(Number(value.toPrecision(5)));
  return `(${coordinate(point.x)}, ${coordinate(point.y)})`;
}

export function RealPlot({ curve, p, q, r, line, reflect, pick }: {
  curve: Curve<number>;
  p: Point<number>;
  q: Point<number>;
  r: Point<number>;
  line?: Addition<number>;
  reflect: boolean;
  pick: (x: number, branch: 1 | -1) => void;
}) {
  const clipId = useId();
  const path = `${realCurvePath(curve, 1)} ${realCurvePath(curve, -1)}`;
  function select(event: MouseEvent<SVGSVGElement>) {
    const svg = event.currentTarget;
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const position = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const x = Math.round((position.x - 240) / 38 * 20) / 20;
    if (Math.abs(x) <= 5 && realPoint(curve, x, 1)) pick(x, position.y > 196 ? -1 : 1);
  }
  const intersection = line?.slope !== undefined && r ? { x: r.x, y: -r.y } : null;
  const markers = [[p, 'P'], [q, 'Q'], [r, 'R'], [intersection, '−R']] as const;
  return (
    <figure className="curve-figure">
      <svg viewBox="0 0 480 394" role="img" aria-label="Real elliptic curve with input points and result" onClick={select}>
        <defs><clipPath id={clipId}><rect x="31" y="24" width="418" height="344" /></clipPath></defs>
        <g clipPath={`url(#${clipId})`}>
          {grid.map((value) => <g key={value} className={value === 0 ? 'curve-axis' : 'curve-grid'}>
            <line x1={realX(value)} x2={realX(value)} y1="24" y2="368" />
            <line x1="31" x2="449" y1={realY(value)} y2={realY(value)} />
          </g>)}
          <path className="curve-trace" d={path} />
          {p && line?.kind === 'vertical' && <line className="curve-construction" x1={realX(p.x)} x2={realX(p.x)} y1="24" y2="368" />}
          {p && line?.slope !== undefined && (() => {
            const intercept = p.y - line.slope * p.x;
            const direction = Math.min(12, 12 / Math.abs(line.slope));
            return <line className="curve-construction" x1={realX(p.x - direction)} y1={realY(intercept + line.slope * (p.x - direction))}
              x2={realX(p.x + direction)} y2={realY(intercept + line.slope * (p.x + direction))} />;
          })()}
          {r && (intersection || (reflect && p)) && <line className="curve-reflect" x1={realX(r.x)} x2={realX(r.x)} y1={realY(r.y)} y2={realY(-r.y)} />}
          {markers.map(([point, name]) => point && <g key={name === 'R' ? formatPoint(point) : name} className={name === 'R' ? 'curve-result' : 'curve-marker'}>
            <circle cx={realX(point.x)} cy={realY(point.y)} r={name === '−R' ? 3 : 4.5} />
            <text x={realX(point.x) + (name === '−R' ? -23 : 9)} y={realY(point.y) + (name === 'Q' ? 18 : -8)}>{name}</text>
          </g>)}
        </g>
        <text x="452" y={realY(0) + 4}>x</text><text x={realX(0) + 7} y="19">y</text>
        {[-4, -2, 2, 4].map((value) => <text key={value} x={realX(value)} y="386" textAnchor="middle">{value}</text>)}
      </svg>
      <FigureCaption number={1}>Real coordinates. Click the plot to set the chosen point, or use the coordinate controls.</FigureCaption>
    </figure>
  );
}

export function FieldPlot({ prime, points, p, q, r }: {
  prime: bigint;
  points: NonNullable<Point<bigint>>[];
  p: Point<bigint>;
  q: Point<bigint>;
  r: Point<bigint>;
}) {
  const max = Number(prime - 1n);
  const x = (value: number | bigint) => 70 + Number(value) / max * 340;
  const y = (value: number | bigint) => 365 - Number(value) / max * 340;
  const ticks = Array.from({ length: 5 }, (_, index) => Math.round(index * max / 4));
  const marks = [[p, 'P'], [q, 'Q'], [r, 'R']] as const;
  return (
    <figure className="curve-figure">
      <svg viewBox="0 0 480 400" role="img" aria-label={`Elliptic curve points over the field modulo ${prime}`}>
        {ticks.map((tick) => <g key={tick}>
          <line className="curve-grid" x1={x(tick)} x2={x(tick)} y1="25" y2="365" />
          <line className="curve-grid" x1="70" x2="410" y1={y(tick)} y2={y(tick)} />
          <text x={x(tick)} y="386" textAnchor="middle">{tick}</text>
          <text x="60" y={y(tick) + 4} textAnchor="end">{tick}</text>
        </g>)}
        <text x="431" y="386">x</text><text x="45" y="16">y</text>
        {points.map((point) => <circle className="curve-dot" key={formatPoint(point)} cx={x(point.x)} cy={y(point.y)} r={max > 45 ? 2.2 : 3.4} />)}
        {marks.map(([point, name], index) => point && <g key={name === 'R' ? formatPoint(point) : name} className={name === 'R' ? 'curve-result' : 'curve-marker'}>
          <circle cx={x(point.x)} cy={y(point.y)} r={9 - index * 2} fill="none" />
          <text x={x(point.x) + 13} y={y(point.y) - 9 + index * 13}>{name}</text>
        </g>)}
      </svg>
      <FigureCaption number={2}>{points.length} affine points plus the identity ∞, which has no grid coordinate.</FigureCaption>
    </figure>
  );
}
