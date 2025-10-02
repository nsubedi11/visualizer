// src/AnnotationVisualization.js
import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';

const SearchDomainVisualization = ({ annotation, currentTime }) => {
  const svgRef = useRef(null);

  const { contains_scores, not_contains_scores, temporal_scores, merged_scores, gt_spans, pred_time } = annotation;

  const [visibleCurves, setVisibleCurves] = useState({
    contains: true,
    not_contains: true,
    temporal: true,
    merged: true,
  });

  var overallDuration = null;
  if (contains_scores) overallDuration = contains_scores.length;
  else if (not_contains_scores) overallDuration = not_contains_scores.length;
  else if (temporal_scores) overallDuration = temporal_scores.length;

  const handleCheckboxChange = (key) => {
    setVisibleCurves(prev => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = 1200;
    const height = 200;
    const padding = 40;
    const dotRadius = 4;

    svg.attr("width", width).attr("height", height);

    const xScale = d3.scaleLinear()
      .domain([0, overallDuration - 1])
      .range([padding, width - padding]);

    const yScale = d3.scaleLinear()
      .domain([0, 1])
      .range([height - padding, padding]);

    const line = d3.line()
      .x((d, i) => xScale(i))
      .y(d => yScale(d))
      .curve(d3.curveMonotoneX);

    // X axis
    svg.append("g")
      .attr("transform", `translate(0, ${height - padding})`)
      .call(d3.axisBottom(xScale).ticks(10));

    // Y axis
    svg.append("g")
      .attr("transform", `translate(${padding}, 0)`)
      .call(d3.axisLeft(yScale).ticks(5));

    // Ground truth spans
    gt_spans.forEach(span => {
      const yPosition = yScale(0);
      const x0 = xScale(span[0] * 30 / 16);
      const x1 = xScale(span[1] * 30 / 16);

      svg.append("line")
        .attr("x1", x0)
        .attr("x2", x1)
        .attr("y1", yPosition)
        .attr("y2", yPosition)
        .attr("stroke", "green")
        .attr("stroke-width", 2);

      svg.append("circle")
        .attr("cx", x0)
        .attr("cy", yPosition)
        .attr("r", dotRadius)
        .attr("fill", "green");

      svg.append("circle")
        .attr("cx", x1)
        .attr("cy", yPosition)
        .attr("r", dotRadius)
        .attr("fill", "green");
    });

    const curves = [
      { data: contains_scores, color: "blue", label: "Contains", key: "contains" },
      { data: not_contains_scores, color: "orange", label: "Not Contains", key: "not_contains" },
      { data: temporal_scores, color: "red", label: "Temporal", key: "temporal" },
      { data: merged_scores, color: "purple", label: "Merged", key: "merged" },
    ];

    curves.forEach(c => {
      if (!c.data) return;
      if (!visibleCurves[c.key]) return;

      svg.append("path")
        .datum(c.data)
        .attr("fill", "none")
        .attr("stroke", c.color)
        .attr("stroke-width", 2)
        .attr("d", line);
    });

    // Predicted exact time
    if (pred_time !== undefined) {
      const x0 = xScale(pred_time[0] * 30 / 16);
      const x1 = xScale(pred_time[1] * 30 / 16);
      const yPosition = yScale(0);

      svg.append("line")
        .attr("x1", x0)
        .attr("x2", x1)
        .attr("y1", yPosition)
        .attr("y2", yPosition)
        .attr("stroke", "black")
        .attr("stroke-width", 2);

      svg.append("circle")
        .attr("cx", x0)
        .attr("cy", yPosition)
        .attr("r", dotRadius)
        .attr("fill", "black");

      svg.append("circle")
        .attr("cx", x1)
        .attr("cy", yPosition)
        .attr("r", dotRadius)
        .attr("fill", "black");
    }

    // Current time
    svg.append("line")
      .attr("x1", xScale(currentTime * 30 / 16))
      .attr("x2", xScale(currentTime * 30 / 16))
      .attr("y1", padding)
      .attr("y2", height - padding)
      .attr("stroke", "black")
      .attr("stroke-width", 2);

    // Legend
    const legendData = curves.filter(c => c.data && visibleCurves[c.key]);

    const legend = svg.append("g")
      .attr("transform", `translate(${padding}, ${height - padding + 20})`);

    legendData.forEach((d, i) => {
      const g = legend.append("g")
        .attr("transform", `translate(${i * 120}, 0)`);

      g.append("rect")
        .attr("width", 15)
        .attr("height", 15)
        .attr("fill", d.color);

      g.append("text")
        .attr("x", 20)
        .attr("y", 12)
        .text(d.label)
        .style("font-size", "12px")
        .style("alignment-baseline", "middle");
    });

  }, [annotation, currentTime, visibleCurves]);

  return (
    <div>
      <div style={{ marginBottom: 10 }}>
        <label>
          <input type="checkbox" checked={visibleCurves.contains} onChange={() => handleCheckboxChange("contains")} />
          Contains
        </label>
        <label style={{ marginLeft: 10 }}>
          <input type="checkbox" checked={visibleCurves.not_contains} onChange={() => handleCheckboxChange("not_contains")} />
          Not Contains
        </label>
        <label style={{ marginLeft: 10 }}>
          <input type="checkbox" checked={visibleCurves.temporal} onChange={() => handleCheckboxChange("temporal")} />
          Temporal
        </label>
        <label style={{ marginLeft: 10 }}>
          <input type="checkbox" checked={visibleCurves.merged} onChange={() => handleCheckboxChange("merged")} />
          Merged
        </label>
      </div>
      <svg ref={svgRef}></svg>
    </div>
  );
};

export default SearchDomainVisualization;
