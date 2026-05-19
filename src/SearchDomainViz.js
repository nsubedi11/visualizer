// src/AnnotationViz.js
import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';

const SearchDomainViz = ({ annotation, currentTime }) => {
  const svgRef = useRef(null);

  const {
    contains_scores,
    not_contains_scores,
    temporal_scores,
    pred_saliency,
    saliency_labels,
  } = annotation;

  const [visibleCurves, setVisibleCurves] = useState({
    contains: true,
    not_contains: true,
    temporal: true,
    saliency: true,
    saliency_labels: true,
  });

  let overallDuration = null;
  if (contains_scores) overallDuration = contains_scores.length;
  else if (not_contains_scores) overallDuration = not_contains_scores.length;
  else if (temporal_scores) overallDuration = temporal_scores.length;
  else if (pred_saliency) overallDuration = pred_saliency.length;
  else if (saliency_labels) overallDuration = saliency_labels.length;

  const handleCheckboxChange = (key) => {
    setVisibleCurves((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 1200;
    const height = 250;
    const padding = 60;

    svg.attr('width', width).attr('height', height);

    // Convert feature index to seconds
    const totalSeconds = (overallDuration * 16) / 30;

    const xScale = d3.scaleLinear()
      .domain([0, totalSeconds]) // seconds domain
      .range([padding, width - padding]);

    const yScale = d3.scaleLinear()
      .domain([0, 1])
      .range([height - padding, padding]);

    const line = d3.line()
      .x((d, i) => xScale((i * 16) / 30)) // convert index to seconds
      .y((d) => yScale(d))
      .curve(d3.curveMonotoneX);

    // Format seconds as M:SS
    const formatTime = (seconds) => {
      const m = Math.floor(seconds / 60);
      const s = Math.floor(seconds % 60);
      return `${m}:${s.toString().padStart(2, '0')}`;
    };

    // X axis
    svg.append('g')
      .attr('transform', `translate(0, ${height - padding})`)
      .call(
        d3.axisBottom(xScale)
          .ticks(10)
          .tickFormat(formatTime)
      )
      .selectAll('text')
      .style('font-size', '14px')
      .style('font-weight', '500');

    svg.append('text')
      .attr('text-anchor', 'middle')
      .attr('x', width / 2)
      .attr('y', height - 10)
      .style('font-size', '16px')
      .style('font-weight', '600')
      .text('Time (minutes:seconds)');

    // Y axis
    svg.append('g')
      .attr('transform', `translate(${padding}, 0)`)
      .call(d3.axisLeft(yScale).ticks(5))
      .selectAll('text')
      .style('font-size', '14px')
      .style('font-weight', '500');

    svg.append('text')
      .attr('text-anchor', 'middle')
      .attr('transform', `rotate(-90)`)
      .attr('x', -height / 2)
      .attr('y', 20)
      .style('font-size', '16px')
      .style('font-weight', '600')
      .text('Score');

    const curves = [
      { data: contains_scores, color: 'blue', label: 'Labels', key: 'contains' },
      { data: not_contains_scores, color: 'orange', label: 'Labels', key: 'not_contains' },
      { data: temporal_scores, color: 'red', label: 'Labels', key: 'temporal' },
      { data: pred_saliency, color: 'purple', label: 'Prediction', key: 'saliency' },
      { data: saliency_labels, color: 'green', label: 'Ground Truth', key: 'saliency_labels' },
    ];

    curves.forEach((c) => {
      if (!c.data || !visibleCurves[c.key]) return;
      svg.append('path')
        .datum(c.data)
        .attr('fill', 'none')
        .attr('stroke', c.color)
        .attr('stroke-width', 2)
        .attr('d', line);
    });

    // Current time line
    const currentTimeSec = currentTime;
    svg.append('line')
      .attr('x1', xScale(currentTimeSec))
      .attr('x2', xScale(currentTimeSec))
      .attr('y1', padding)
      .attr('y2', height - padding)
      .attr('stroke', 'black')
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', '4 2');

    // Legend
    const legendData = curves.filter((c) => c.data && visibleCurves[c.key]);
    const legend = svg.append('g')
      .attr('transform', `translate(${padding}, ${height - padding + 25})`);

    legendData.forEach((d, i) => {
      const g = legend.append('g')
        .attr('transform', `translate(${i * 130}, 0)`);

      g.append('rect')
        .attr('width', 15)
        .attr('height', 15)
        .attr('fill', d.color);

      g.append('text')
        .attr('x', 22)
        .attr('y', 12)
        .text(d.label)
        .style('font-size', '13px')
        .style('alignment-baseline', 'middle');
    });
  }, [annotation, currentTime, visibleCurves]);

  return (
    <div>
      <div style={{ marginBottom: 10 }}>
        <label style={{ marginRight: 10 }}>
          <input
            type="checkbox"
            checked={visibleCurves.contains}
            onChange={() => handleCheckboxChange('contains')}
          />
          Labels (Contains)
        </label>
        <label style={{ marginRight: 10 }}>
          <input
            type="checkbox"
            checked={visibleCurves.not_contains}
            onChange={() => handleCheckboxChange('not_contains')}
          />
          Labels (Not Contains)
        </label>
        <label style={{ marginRight: 10 }}>
          <input
            type="checkbox"
            checked={visibleCurves.temporal}
            onChange={() => handleCheckboxChange('temporal')}
          />
          Labels (Temporal)
        </label>
        <label style={{ marginRight: 10 }}>
          <input
            type="checkbox"
            checked={visibleCurves.saliency}
            onChange={() => handleCheckboxChange('saliency')}
          />
          Prediction
        </label>
        <label style={{ marginRight: 10 }}>
          <input
            type="checkbox"
            checked={visibleCurves.saliency_labels}
            onChange={() => handleCheckboxChange('saliency_labels')}
          />
          Ground Truth
        </label>
      </div>
      <svg ref={svgRef}></svg>
    </div>
  );
};

export default SearchDomainViz;
