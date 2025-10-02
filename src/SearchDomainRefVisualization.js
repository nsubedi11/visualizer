// src/AnnotationVisualization.js
import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';

const SearchDomainRefVisualization = ({currentTime, duration, annotation}) => {
    const svgRef = useRef(null);
    const preds = annotation.ref_preds;
    const clip_span = annotation.clip_span
    

    useEffect(() => {
      const svg = d3.select(svgRef.current);
      svg.selectAll("*").remove();  // Clear previous content
    
      const width = 1200;
      const height = 160;
      const padding = 40;
      const dotRadius = 4;
    
      svg.attr('width', width).attr('height', height);
    
      const overallDuration = duration;
    
      const xScale = d3.scaleLinear()
        .domain([0, overallDuration])
        .range([padding, width - padding]);
    
      const yScale = d3.scaleBand()
        .domain([0])
        .range([padding, height - padding])
        .padding(0.1);
    
      // schemeGreens colors for labels 
      // filter green
      const colors = d3.scaleOrdinal(["#1f77b4", "#ff7f0e", "#9467bd", "#8c564b", "#e377c2", "#7f7f7f", "#bcbd22", "#17becf", "#d62728", "#aec7e8"]);


      // Predicted times rectangles (different colors)
      preds.forEach((time, i) => {
        const x0 = xScale(time[0]);
        const x1 = xScale(time[1]);

        const yPosition = yScale(0)
    
        svg.append('line')
          .attr('x1', x0)
          .attr('x2', x1)
          .attr('y1', yPosition + ((i+1) * 10))  // Adjust for spacing
          .attr('y2', yPosition + ((i+1) * 10))
          .attr('stroke', colors(i))
          .attr('stroke-width', 2);
    
        svg.append('circle')
          .attr('cx', x0)
          .attr('cy', yPosition + ((i+1) * 10))
          .attr('r', dotRadius)
          .attr('fill', colors(i));
    
        svg.append('circle')
          .attr('cx', x1)
          .attr('cy', yPosition + ((i+1) * 10))
          .attr('r', dotRadius)
          .attr('fill', colors(i));
      });

    
      // Add current time indicator (black)
      svg.append('line')
        .attr('x1', xScale(currentTime))
        .attr('x2', xScale(currentTime))
        .attr('y1', padding)
        .attr('y2', height - padding)
        .attr('stroke', 'black')
        .attr('stroke-width', 2);
    
      // Add x-axis
      const xAxis = d3.axisBottom(xScale).ticks(10);
      svg.append("g")
        .attr("transform", `translate(0,${height - padding})`)
        .call(xAxis);
    
    }, [annotation, currentTime, duration]);
    
    return <svg ref={svgRef}></svg>;
  }

export default SearchDomainRefVisualization;
