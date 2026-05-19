// src/AnnotationVisualization.js
import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';

const FeedbackCollectorVisualization = ({ currentTime, duration, annotation }) => {
  const svgRef = useRef(null);
  const containerRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 180 }); // lowered height

  const gt_spans = annotation.gt_spans;
  const pred_exact_time = annotation.pred_exact_time;
  const clip_span = annotation.clip_span;

  // === Watch container size ===
  useEffect(() => {
    const observer = new ResizeObserver((entries) => {
      const { width } = entries[0].contentRect;
      const height = width * 0.15; // shorter height ratio (was 0.22)
      setDimensions({ width, height });
    });
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // === Draw Visualization ===
  useEffect(() => {
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove(); // clear

    const { width, height } = dimensions;
    const padding = 50;

    svg.attr('viewBox', `0 0 ${width} ${height}`).attr('preserveAspectRatio', 'xMidYMid meet');

    const xScale = d3.scaleLinear()
      .domain([0, duration])
      .range([padding, width - padding]);

    const yBase = height - 80; // center bands
    const rectHeight = 30;

    // === Ground Truth (Green Rectangle) ===
    gt_spans.forEach((span) => {
      const x0 = xScale(span[0]);
      const x1 = xScale(span[1]);
      svg.append('rect')
        .attr('x', x0)
        .attr('y', yBase - rectHeight - 6)
        .attr('width', x1 - x0)
        .attr('height', rectHeight)
        .attr('fill', 'green')
        .attr('opacity', 1);
    });

    // === Predicted Span (Blue Rectangle) ===
    if (pred_exact_time) {
      const x0 = xScale(pred_exact_time[0]);
      const x1 = xScale(pred_exact_time[1]);
      svg.append('rect')
        .attr('x', x0)
        .attr('y', yBase - rectHeight - 6)
        .attr('width', x1 - x0)
        .attr('height', rectHeight)
        .attr('fill', 'blue')
        .attr('opacity', 1);
    }

    // === Clip Boundaries (Red) ===
    if (clip_span) {
      const x0 = xScale(clip_span[0]);
      const x1 = xScale(clip_span[1]);
      svg.append('line')
        .attr('x1', x0)
        .attr('x2', x0)
        .attr('y1', padding)
        .attr('y2', height - padding - 10)
        .attr('stroke', 'red')
        .attr('stroke-width', 2);
      svg.append('line')
        .attr('x1', x1)
        .attr('x2', x1)
        .attr('y1', padding)
        .attr('y2', height - padding - 10)
        .attr('stroke', 'red')
        .attr('stroke-width', 2);
    }

    // === Current Time (Dashed Lines) ===
const [gtVidTime, predVidTime] = currentTime;

// Top: above rectangles; Bottom: just above x-axis
const dashedTop = 10;                     // small padding from top
const dashedBottom = height - padding - 10; // stop at x-axis

svg.append('line')
  .attr('x1', xScale(gtVidTime))
  .attr('x2', xScale(gtVidTime))
  .attr('y1', dashedTop)
  .attr('y2', dashedBottom)
  .attr('stroke', 'green')
  .attr('stroke-width', 2)
  .attr('stroke-dasharray', '5 3');

svg.append('line')
  .attr('x1', xScale(predVidTime))
  .attr('x2', xScale(predVidTime))
  .attr('y1', dashedTop)
  .attr('y2', dashedBottom)
  .attr('stroke', 'blue')
  .attr('stroke-width', 2)
  .attr('stroke-dasharray', '5 3');

    // === X-Axis ===
    const formatTime = (d) => {
      const m = Math.floor(d / 60);
      const s = Math.floor(d % 60);
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };
    const xAxis = d3.axisBottom(xScale).ticks(Math.max(5, width / 100)).tickFormat(formatTime);
    svg.append('g')
      .attr('transform', `translate(0,${height - padding - 10})`)
      .call(xAxis);

    // === Axis Label ===
    svg.append('text')
      .attr('x', width - padding)
      .attr('y', height - 20)
      .attr('text-anchor', 'end')
      .attr('font-size', 13)
      .text('Time (MM:SS)');

    // === Legend ===
    const legendData = [
      { color: 'green', label: 'Correct Clip', dash: false },
      { color: 'blue', label: 'Predicted Clip', dash: false },
      { color: 'green', label: 'Correct Clip Player Time', dash: true },
      { color: 'blue', label: 'Predicted Clip Player Time', dash: true },
    ];

    const legend = svg.append('g')
      .attr('transform', `translate(${padding}, ${height - 5})`);

    let totalX = 0;
    legendData.forEach((item) => {
      const xPos = totalX;
      const yPos = -20;
      totalX += 60+ item.label.length * 5.5; // spacing

      const line = legend.append('line')
        .attr('x1', xPos)
        .attr('x2', xPos + 30)
        .attr('y1', yPos)
        .attr('y2', yPos)
        .attr('stroke', item.color)
        .attr('stroke-width', 3);
      if (item.dash) line.attr('stroke-dasharray', '6 3');

      legend.append('text')
        .attr('x', xPos + 40)
        .attr('y', yPos)
        .attr('font-size', 12)
        .attr('alignment-baseline', 'middle')
        .text(item.label);
    });

  }, [annotation, currentTime, duration, dimensions]);

  return (
    <div ref={containerRef} style={{ width: '100%', height: 'auto' }}>
      <svg ref={svgRef} style={{ width: '100%', height: '100%' }} />
    </div>
  );
};

export default FeedbackCollectorVisualization;
