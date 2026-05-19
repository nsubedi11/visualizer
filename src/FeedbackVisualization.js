// src/AnnotationVisualization.js
import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';

const FeedbackVisualization = ({currentTime, duration, annotation}) => {
    const svgRef = useRef(null);

    useEffect(() => {
      const svg = d3.select(svgRef.current);
      svg.selectAll("*").remove();  // Clear previous content
    
      const width = 1200;
      const height = 100;
      const padding = 20;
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
      const label_colors = d3.scaleOrdinal(d3.schemeGreens[9]);
        const gt_yPosition = yScale(0)
        const gt_span = annotation.gt_span
        const gt_x0 = xScale(gt_span[0]);
        const gt_x1 = xScale(gt_span[1]);

        const wrong_span = annotation.wrong_span

        console.log(annotation)

        console.log("GT",gt_x0, gt_x1, gt_yPosition)


        svg.append('line')
            .attr('x1', gt_x0)
            .attr('x2', gt_x1)
            .attr('y1', gt_yPosition)
            .attr('y2', gt_yPosition)
            .attr('stroke', 'green')
            .attr('stroke-width', 2);

        svg.append('circle')
            .attr('cx', gt_x0)
            .attr('cy', gt_yPosition)
            .attr('r', dotRadius)
            .attr('fill', 'green');

        svg.append('circle')
            .attr('cx', gt_x1)
            .attr('cy', gt_yPosition)
            .attr('r', dotRadius)
            .attr('fill', 'green');
      // filter green
      const colors = d3.scaleOrdinal(["#1f77b4", "#ff7f0e", "#9467bd", "#8c564b", "#e377c2", "#7f7f7f", "#bcbd22", "#17becf", "#d62728", "#aec7e8"]);


      // Predicted times rectangles (different colors)
      const time = annotation.wrong_span
        const x0 = xScale(time[0]);
        const x1 = xScale(time[1]);
        const i = 0

        console.log("Pred",x0, x1, i)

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

export default FeedbackVisualization;
