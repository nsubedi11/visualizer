// src/AnnotationVisualization.js
import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';

const AnnotationVisualization = ({ annotation, currentTime }) => {

  /* EXAMPLE ANNOTATION:
  [
    {'vid': '28d06e8a-7450-4f32-80df-521caf3ee17e',
  'timestamps': [(0.3897913225981977, 3.125228677401802),
    (79.5112298239833, 82.7919701760167)],
  'true_duration': 480.0,
  'duration': 360.0,
  'query': 'adjusts the camera on his head with both hands',
  'annotation_uid': 'bbf7c139-2b53-44fd-a329-3a1a5d9291ad_28d06e8a-7450-4f32-80df-521caf3ee17e_0_0',
  'query_idx': 0,
  'num_narrations': 1,
  'num_total_narrations': -1,
  'narr_expansion_factor': [3.343595013272373, 4.010132808063539],
  'sampled_narrations': ['bbf7c139-2b53-44fd-a329-3a1a5d9291ad_28d06e8a-7450-4f32-80df-521caf3ee17e_0_0'],
  'masked_narrations': [],
  'sampled_rel_pos': [],
  'masked_rel_pos': [],
  'after_anchor': None,
  'after_timestamp': None,
 'before_anchor': '090c6bc0-49da-4d3b-b209-a1a60aeb0317_865cf5d7-660e-44fb-94eb-6e16e996ce46_0_159',
  'before_timestamp': [90.213,93.11]
 'modifier': 'all',
 'clip_span': [120.0, 480.0],
 }
    */
    const svgRef = useRef(null);

    useEffect(() => {
      const svg = d3.select(svgRef.current);
      svg.selectAll("*").remove();  // Clear previous content
    
      const width = 1200;
      const height = 100;
      const padding = 20;
      const dotRadius = 4;
    
      svg.attr('width', width).attr('height', height);
    
      const overallDuration = annotation.true_duration;
      const time_offset = annotation.is_negative ? 0 : annotation.clip_span[0];
    
      const xScale = d3.scaleLinear()
        .domain([0, overallDuration])
        .range([padding, width - padding]);
    
      const yScale = d3.scaleBand()
        .domain([0])
        .range([padding, height - padding])
        .padding(0.1);
    
      //const colors = d3.scaleOrdinal(d3.schemeCategory10.filter(color => color !== '#2ca02c'));  // Exclude green (#2ca02c)
    
      annotation.timestamps.forEach((time, i) => {
      // Clip duration line with circles at the ends (green)
      const clipStartX = xScale(time[0]+time_offset);
      const clipEndX = xScale(time[1]+time_offset);
      const yPosition = yScale(0)
    
      svg.append('line')
        .attr('x1', clipStartX)
        .attr('x2', clipEndX)
        .attr('y1', yPosition)
        .attr('y2', yPosition)
        .attr('stroke', 'green')
        .attr('stroke-width', 2);
    
      svg.append('circle')
        .attr('cx', clipStartX)
        .attr('cy', yPosition)
        .attr('r', dotRadius)
        .attr('fill', 'green');
    
      svg.append('circle')
        .attr('cx', clipEndX)
        .attr('cy', yPosition)
        .attr('r', dotRadius)
        .attr('fill', 'green');
      });

      // slice to remove first element
      annotation.context_action_spans.slice(1).forEach((time, i) => {
        // Clip duration line with circles at the ends (black)
        const clipStartX = xScale(time[0]+time_offset);
        const clipEndX = xScale(time[1]+time_offset);
        const yPosition = yScale(0)

        svg.append('line')
          .attr('x1', clipStartX)
          .attr('x2', clipEndX)
          .attr('y1', yPosition)
          .attr('y2', yPosition)
          .attr('stroke', 'black')
          .attr('stroke-width', 2);

        svg.append('circle')
          .attr('cx', clipStartX)
          .attr('cy', yPosition)
          .attr('r', dotRadius)
          .attr('fill', 'black');

        svg.append('circle')
          .attr('cx', clipEndX)
          .attr('cy', yPosition)
          .attr('r', dotRadius)
          .attr('fill', 'black');
      });


      // annotation.neg_timestamps.forEach((time, i) => {
      //   // Clip duration line with circles at the ends (black)
      //   const clipStartX = xScale(time[0]+time_offset);
      //   const clipEndX = xScale(time[1]+time_offset);
      //   const yPosition = yScale(0)

      //   svg.append('line')
      //     .attr('x1', clipStartX)
      //     .attr('x2', clipEndX)
      //     .attr('y1', yPosition)
      //     .attr('y2', yPosition)
      //     .attr('stroke', 'black')
      //     .attr('stroke-width', 2);

      //   svg.append('circle')
      //     .attr('cx', clipStartX)
      //     .attr('cy', yPosition)
      //     .attr('r', dotRadius)
      //     .attr('fill', 'black');

      //   svg.append('circle')
      //     .attr('cx', clipEndX)
      //     .attr('cy', yPosition)
      //     .attr('r', dotRadius)
      //     .attr('fill', 'black');
      // });

      if (annotation.before_timestamp) {
        const clipStartX = xScale(annotation.before_timestamp[0]+time_offset);
        const clipEndX = xScale(annotation.before_timestamp[1]+time_offset);
        const yPosition = yScale(0)
    
        svg.append('line')
          .attr('x1', clipStartX)
          .attr('x2', clipEndX)
          .attr('y1', yPosition)
          .attr('y2', yPosition)
          .attr('stroke', 'red')
          .attr('stroke-width', 2);
    
        svg.append('circle')
          .attr('cx', clipStartX)
          .attr('cy', yPosition)
          .attr('r', dotRadius)
          .attr('fill', 'red');
    
        svg.append('circle')
          .attr('cx', clipEndX)
          .attr('cy', yPosition)
          .attr('r', dotRadius)
          .attr('fill', 'red');
      }

      if (annotation.after_timestamp) {
        const clipStartX = xScale(annotation.after_timestamp[0] + time_offset);
        const clipEndX = xScale(annotation.after_timestamp[1] + time_offset);
        const yPosition = yScale(0)
    
        svg.append('line')
          .attr('x1', clipStartX)
          .attr('x2', clipEndX)
          .attr('y1', yPosition)
          .attr('y2', yPosition)
          .attr('stroke', 'blue')
          .attr('stroke-width', 2);
    
        svg.append('circle')
          .attr('cx', clipStartX)
          .attr('cy', yPosition)
          .attr('r', dotRadius)
          .attr('fill', 'blue');
    
        svg.append('circle')
          .attr('cx', clipEndX)
          .attr('cy', yPosition)
          .attr('r', dotRadius)
          .attr('fill', 'blue');
      }

      const pred_exact_time = annotation.pred_timestamp;
      if (pred_exact_time !== undefined) {
        const x0 = xScale(pred_exact_time[0] + time_offset);
        const x1 = xScale(pred_exact_time[1] + time_offset);
        const yPosition = yScale(0)
    
        svg.append('line')
          .attr('x1', x0)
          .attr('x2', x1)
          .attr('y1', yPosition + ((annotation.timestamps.length+1) * 10))  // Adjust for spacing
          .attr('y2', yPosition + ((annotation.timestamps.length+1) * 10))
          .attr('stroke', 'black')
          .attr('stroke-width', 2);
    
        svg.append('circle')
          .attr('cx', x0)
          .attr('cy', yPosition + ((annotation.timestamps.length+1) * 10))
          .attr('r', dotRadius)
          .attr('fill', 'black');
    
        svg.append('circle')
          .attr('cx', x1)
          .attr('cy', yPosition + ((annotation.timestamps.length+1) * 10))
          .attr('r', dotRadius)
          .attr('fill', 'black');
      }
      

      // vertical line at clip span
      const clipStartX = xScale(annotation.clip_span[0]);
      const clipEndX = xScale(annotation.clip_span[1]);

      svg.append('line')
        .attr('x1', clipStartX)
        .attr('x2', clipStartX)
        .attr('y1', padding)
        .attr('y2', height - padding)
        .attr('stroke', 'red')
        .attr('stroke-width', 2);

      svg.append('line')
        .attr('x1', clipEndX)
        .attr('x2', clipEndX)
        .attr('y1', padding)
        .attr('y2', height - padding)
        .attr('stroke', 'red')
        .attr('stroke-width', 2);
    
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

export default AnnotationVisualization;
