"use client";

import * as d3 from "d3";
import { useEffect, useRef } from "react";

interface Point {
  t: number;
  v: number;
}

export function Sparkline({
  points,
  color = "#14F195",
  height = 48,
  label,
}: {
  points: Point[];
  color?: string;
  height?: number;
  label?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!ref.current || points.length < 2) return;
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();
    const width = ref.current.clientWidth || 200;
    svg.attr("viewBox", `0 0 ${width} ${height}`);

    const x = d3
      .scaleLinear()
      .domain(d3.extent(points, (p) => p.t) as [number, number])
      .range([2, width - 2]);
    const y = d3
      .scaleLinear()
      .domain(d3.extent(points, (p) => p.v) as [number, number])
      .range([height - 4, 4]);

    const line = d3
      .line<Point>()
      .x((p) => x(p.t))
      .y((p) => y(p.v))
      .curve(d3.curveMonotoneX);

    svg
      .append("path")
      .datum(points)
      .attr("fill", "none")
      .attr("stroke", color)
      .attr("stroke-width", 1.5)
      .attr("d", line as unknown as string);
  }, [points, color, height]);

  return (
    <div className="space-y-1">
      {label && <div className="text-xs text-muted mono">{label}</div>}
      <svg ref={ref} width="100%" height={height} />
    </div>
  );
}
