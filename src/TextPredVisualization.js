import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';

const TextPredVisualization = ({ currentTime, spanStart, spanEnd, clipDur, gtStart, gtEnd, isNlq }) => {
  const svgRef       = useRef(null);
  const containerRef = useRef(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(entries => {
      setWidth(entries[0].contentRect.width);
    });
    ro.observe(el);
    setWidth(el.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (width === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const showGt = isNlq && gtStart != null && gtEnd != null;
    const height = showGt ? 110 : 80;
    const padding = 20;
    const dotRadius = 4;

    svg.attr('width', width).attr('height', height);

    const duration = clipDur > 0 ? clipDur : Math.max((spanEnd || 0) + 10, 60);

    const xScale = d3.scaleLinear()
      .domain([0, duration])
      .range([padding, width - padding]);

    const yPred = showGt ? height / 2 - 18 : height / 2 - 6;
    const yGt   = height / 2 + 10;

    const drawSpan = (start, end, y, color, label) => {
      svg.append('line')
        .attr('x1', xScale(start))
        .attr('x2', xScale(end))
        .attr('y1', y)
        .attr('y2', y)
        .attr('stroke', color)
        .attr('stroke-width', 3);

      svg.append('circle')
        .attr('cx', xScale(start))
        .attr('cy', y)
        .attr('r', dotRadius)
        .attr('fill', color);

      svg.append('circle')
        .attr('cx', xScale(end))
        .attr('cy', y)
        .attr('r', dotRadius)
        .attr('fill', color);

      svg.append('text')
        .attr('x', xScale((start + end) / 2))
        .attr('y', y - 7)
        .attr('text-anchor', 'middle')
        .attr('font-size', '11px')
        .attr('fill', color)
        .text(`${label}: ${start.toFixed(1)}s – ${end.toFixed(1)}s`);
    };

    // Predicted span (blue)
    if (spanStart != null && spanEnd != null) {
      drawSpan(spanStart, spanEnd, yPred, '#2c7bb6', isNlq ? 'Pred' : '');
    }

    // GT span row (NLQ only, green)
    if (showGt) {
      drawSpan(gtStart, gtEnd, yGt, '#28a745', 'GT');
    }

    // Current time indicator
    svg.append('line')
      .attr('x1', xScale(currentTime))
      .attr('x2', xScale(currentTime))
      .attr('y1', padding)
      .attr('y2', height - padding)
      .attr('stroke', 'black')
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', '4,2');

    // X-axis
    svg.append('g')
      .attr('transform', `translate(0,${height - padding})`)
      .call(d3.axisBottom(xScale).ticks(10));

  }, [width, currentTime, spanStart, spanEnd, clipDur, gtStart, gtEnd, isNlq]);

  return (
    <div ref={containerRef} style={{ width: '100%' }}>
      <svg ref={svgRef}></svg>
    </div>
  );
};

export default TextPredVisualization;
