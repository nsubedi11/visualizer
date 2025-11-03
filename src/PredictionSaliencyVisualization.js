// src/AnnotationVisualization.js
import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';

const PredictionSaliencyVisualization = ({ annotation, currentTime }) => {
  const svgRef = useRef(null);

  const { contains_scores, not_contains_scores, temporal_scores, pred_saliency, saliency_labels, } = annotation;
  const pred_saliency_02 = annotation['pred_saliency_0.2'];
  const pred_saliency_05 = annotation['pred_saliency_0.5'];
  const pred_saliency_07 = annotation['pred_saliency_0.7'];

  const [visibleCurves, setVisibleCurves] = useState({
    contains: false,
    not_contains: false,
    temporal: false,
    saliency: true,
    saliency_labels: true,
    pred_saliency_02: false,
    pred_saliency_05: false,
    pred_saliency_07: false,
  });

  var overallDuration = null;
  if (contains_scores) overallDuration = contains_scores.length;
  else if (not_contains_scores) overallDuration = not_contains_scores.length;
  else if (temporal_scores) overallDuration = temporal_scores.length;
  else if (pred_saliency) overallDuration = pred_saliency.length;
  else if (saliency_labels) overallDuration = saliency_labels.length;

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

    const curves = [
      { data: contains_scores, color: "blue", label: "Contains", key: "contains" },
      { data: not_contains_scores, color: "orange", label: "Not Contains", key: "not_contains" },
      { data: temporal_scores, color: "red", label: "Temporal", key: "temporal" },
      { data: pred_saliency, color: "purple", label: "Prediction", key: "saliency" },
      { data: saliency_labels, color: "green", label: "Ground Truth", key: "saliency_labels" },
      { data: pred_saliency_02, color: "pink", label: "Prediction 0.2", key: "pred_saliency_02" },
      { data: pred_saliency_05, color: "brown", label: "Prediction 0.5", key: "pred_saliency_05" },
      { data: pred_saliency_07, color: "gray", label: "Prediction 0.7", key: "pred_saliency_07" },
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
          <input type="checkbox" checked={visibleCurves.saliency} onChange={() => handleCheckboxChange("saliency")} />
          Prediction
        </label>
        <label style={{ marginLeft: 10 }}>
          <input type="checkbox" checked={visibleCurves.saliency_labels} onChange={() => handleCheckboxChange("saliency_labels")} />
          Ground Truth
        </label>
        <label style={{ marginLeft: 10 }}>
          <input type="checkbox" checked={visibleCurves.pred_saliency_02} onChange={() => handleCheckboxChange("pred_saliency_02")} />
          Prediction @ 0.2
        </label>
        <label style={{ marginLeft: 10 }}>
          <input type="checkbox" checked={visibleCurves.pred_saliency_05} onChange={() => handleCheckboxChange("pred_saliency_05")} />
          Prediction @ 0.5
        </label>
        <label style={{ marginLeft: 10 }}>
          <input type="checkbox" checked={visibleCurves.pred_saliency_07} onChange={() => handleCheckboxChange("pred_saliency_07")} />
          Prediction @ 0.7
        </label>
      </div>
      <svg ref={svgRef}></svg>
    </div>
  );
};

export default PredictionSaliencyVisualization;
