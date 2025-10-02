// src/ClusterVisualization.js
import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';

const ClusterVisualization = ({ annotation, currentTime, clusterIdx }) => {

  /* EXAMPLE ANNOTATION:
  
 }
    */
    const svgRef = useRef(null);

    let timestamps = annotation.timestamps;
    if (clusterIdx !== null) {
      timestamps = annotation.clusters[clusterIdx].map((narration_idx) => annotation.timestamps[narration_idx]);
    }

    useEffect(() => {
      const svg = d3.select(svgRef.current);
      svg.selectAll("*").remove();  // Clear previous content
    
      const width = 1200;
      const height = 100;
      const padding = 20;
      const dotRadius = 4;
    
      svg.attr('width', width).attr('height', height);
    
      const overallDuration = annotation.duration;
    
      const xScale = d3.scaleLinear()
        .domain([0, overallDuration])
        .range([padding, width - padding]);
    
      const yScale = d3.scaleBand()
        .domain([0])
        .range([padding, height - padding])
        .padding(0.1);
    
      const colors = d3.scaleOrdinal(d3.schemeCategory10.filter(color => color !== '#2ca02c'));  // Exclude green (#2ca02c)
      

      let color = 'green';
      if (clusterIdx !== null) {
        color = colors(clusterIdx);
      }
      timestamps.forEach((time, i) => {
      // Clip duration line with circles at the ends (green)
      const clipStartX = xScale(time[0]);
      const clipEndX = xScale(time[1]);
      const yPosition = yScale(0)
    
      svg.append('line')
        .attr('x1', clipStartX)
        .attr('x2', clipEndX)
        .attr('y1', yPosition)
        .attr('y2', yPosition)
        .attr('stroke', color)
        .attr('stroke-width', 2);
    
      svg.append('circle')
        .attr('cx', clipStartX)
        .attr('cy', yPosition)
        .attr('r', dotRadius)
        .attr('fill', color);
    
      svg.append('circle')
        .attr('cx', clipEndX)
        .attr('cy', yPosition)
        .attr('r', dotRadius)
        .attr('fill', color);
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
    
    }, [annotation, currentTime]);
    
    return <svg ref={svgRef}></svg>;
  }

export default ClusterVisualization;
