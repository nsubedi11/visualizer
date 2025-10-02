// src/AnnotationVisualization.js
import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';

const PredictionSaliencyVisualization = ({annotation}) => {
    const svgRef = useRef(null);

    // if annotation.pred_timestamp exists then annotation.pred_timestamp else pred_exact_time
    const saliency_labels = annotation.saliency_labels
    const pred_saliency = annotation.pred_saliency;

    console.log("saliency_labels", saliency_labels);
    console.log("saliency_pred", pred_saliency);

    useEffect(() => {
      const svg = d3.select(svgRef.current);
      svg.selectAll("*").remove();  // Clear previous content
    
      const width = 1200;
      const height = 120;
      const padding = 30;

      svg.attr('width', width).attr('height', height);

      const overallDuration = saliency_labels.length;

      const xScale = d3.scaleLinear()
        .domain([0, overallDuration - 1])
        .range([padding, width - padding]);

      const yScale = d3.scaleLinear()
        .domain([0, 1])  // Since probabilities range from 0 to 1
        .range([height - padding, padding]);  // Invert y-axis (0 at bottom)

      const lineLabel = d3.line()
        .x((d, i) => xScale(i))
        .y(d => yScale(d))
        .curve(d3.curveMonotoneX);  // Optional: smooth curve

      const linePred = d3.line()
        .x((d, i) => xScale(i))
        .y(d => yScale(d))
        .curve(d3.curveMonotoneX);

        // Add X axis
  svg.append("g")
    .attr("transform", `translate(0, ${height - padding})`)
    .call(d3.axisBottom(xScale).ticks(10));

  // Y-axis
  svg.append("g")
    .attr("transform", `translate(${padding}, 0)`)
    .call(d3.axisLeft(yScale).ticks(5));

      // Draw ground truth line
      svg.append("path")
        .datum(saliency_labels)
        .attr("fill", "none")
        .attr("stroke", "green")
        .attr("stroke-width", 2)
        .attr("d", lineLabel);

      // Draw prediction line
      svg.append("path")
        .datum(pred_saliency)
        .attr("fill", "none")
        .attr("stroke", "orange")
        .attr("stroke-width", 2)
        .attr("d", linePred);
    
    }, [annotation, pred_saliency, saliency_labels]);
    
    return <svg ref={svgRef}></svg>;
  }

export default PredictionSaliencyVisualization;
