"use client";

import * as d3 from "d3";
import { useEffect, useRef } from "react";
import { shortAddr } from "@/lib/utils";

interface Holder {
  address: string;
  pct: number;
}

export function HolderTreemap({ holders }: { holders: Holder[] }) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!ref.current || holders.length === 0) return;
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const width = ref.current.clientWidth || 600;
    const height = 260;
    svg.attr("viewBox", `0 0 ${width} ${height}`);

    const remainder = Math.max(0, 100 - holders.reduce((a, h) => a + h.pct, 0));
    const data = {
      name: "root",
      children: [
        ...holders.map((h, i) => ({
          name: h.address,
          value: Math.max(0.01, h.pct),
          rank: i + 1,
        })),
        ...(remainder > 0.5
          ? [{ name: "others", value: remainder, rank: 0 }]
          : []),
      ],
    };

    const root = d3
      .hierarchy<typeof data>(data as never)
      .sum((d) => (d as { value?: number }).value ?? 0)
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

    d3.treemap().size([width, height]).padding(2)(root as never);

    const nodes = svg
      .selectAll("g")
      .data(root.leaves())
      .enter()
      .append("g")
      .attr("transform", (d) => {
        const n = d as unknown as { x0: number; y0: number };
        return `translate(${n.x0},${n.y0})`;
      });

    nodes
      .append("rect")
      .attr("width", (d) => {
        const n = d as unknown as { x0: number; x1: number };
        return n.x1 - n.x0;
      })
      .attr("height", (d) => {
        const n = d as unknown as { y0: number; y1: number };
        return n.y1 - n.y0;
      })
      .attr("fill", (d) => {
        const rank =
          (d.data as unknown as { rank: number }).rank;
        if (rank === 0) return "#1a1a1a";
        if (rank === 1) return "#9945FF";
        if (rank <= 3) return "#7a3fd6";
        return "#14F19566";
      })
      .attr("stroke", "#000")
      .attr("rx", 2);

    nodes
      .append("text")
      .attr("x", 6)
      .attr("y", 14)
      .attr("fill", "#fff")
      .attr("font-size", 10)
      .attr("font-family", "JetBrains Mono, monospace")
      .text((d) => {
        const n = d as unknown as { x1: number; x0: number };
        if (n.x1 - n.x0 < 60) return "";
        const name = (d.data as unknown as { name: string }).name;
        return name === "others" ? "others" : shortAddr(name, 4);
      });

    nodes
      .append("text")
      .attr("x", 6)
      .attr("y", 28)
      .attr("fill", "#fff")
      .attr("font-size", 11)
      .attr("font-weight", 600)
      .attr("font-family", "JetBrains Mono, monospace")
      .text((d) => {
        const n = d as unknown as { x1: number; x0: number; y1: number; y0: number };
        if (n.x1 - n.x0 < 50 || n.y1 - n.y0 < 30) return "";
        return `${((d.data as { value: number }).value).toFixed(1)}%`;
      });
  }, [holders]);

  return <svg ref={ref} width="100%" height={260} />;
}
