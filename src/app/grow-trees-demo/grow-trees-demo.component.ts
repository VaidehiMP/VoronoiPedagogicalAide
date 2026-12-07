import { Component, ElementRef, HostListener, ViewChild } from '@angular/core';
import { Site } from 'voronoijs';
import { BaseChartDirective } from 'ng2-charts';
import { Chart, ChartData, registerables } from 'chart.js';
import { NgFor, NgIf } from '@angular/common';
import * as d3 from 'd3';
import simplify from 'simplify-js';

Chart.register(...registerables); 

@Component({
  selector: 'app-grow-trees-demo',
  standalone: true,
  imports: [BaseChartDirective, NgFor, NgIf],
  templateUrl: './grow-trees-demo.component.html',
  styleUrl: './grow-trees-demo.component.css'
})
export class GrowTreesDemoComponent {
  // holds reactive chart information
  @ViewChild('chartContainer') containerElement!: ElementRef;
  @ViewChild('chart') chartElement!: BaseChartDirective;
  @ViewChild('chart', { read: ElementRef }) canvasElement!: ElementRef<HTMLCanvasElement>;
  // holds the input coordinate of tree being removed
  @ViewChild('coord', { static: false }) coord!: ElementRef<HTMLInputElement>;

  // holds dots and lines on chart
  public scatterData: ChartData = {
    datasets: [
      {
        type: 'scatter',
        label: 'trees',
        data: [],
        showLine: false,
        backgroundColor: 'red',
        pointRadius: 6
      }
    ]
  };

  // specifies what chart can be like (like whether you can see the axes)
  public chartOptions: any = {
    responsive: false,
    maintainAspectRatio: false,
    animation: false, 
    layout: {
      padding: 0
    },
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        enabled: false
      }
    },
    elements: {
      line: {
        showLine: true,
        tension: 0
      }
    },
    scales: {
      x: {
        type: 'linear',
        display: false,
        min: 0,
        max: 750,
        reverse: false,
        offset: false,
        border: { display: false },
      },
      y: {
        type: 'linear',
        display: false,
        min: 0,
        max: 450,
        reverse: true,
        offset: false,
        border: { display: false },
      }
    }
  };

  // holds whether wrong tree coordinate has been given and error needs to be shown
  public showRemoveError = false;
  // holds list of all the places the trees are
  public trees = new Array<Site>;
  // holds the number of trees
  public numTrees = 0;
  // holds whether the Voronoi diagram has been made
  public diagramMade = false;
  // holds the location of each seed by region
  public dictLoc = new Map();
  // tracks the Voronoi diagram by point ids
  private diagram: Array<Array<number>> = new Array<Array<number>>(450);

  /**
   * Initializes diagram when page opened
   */
  ngOnInit(){
    // creates 2d array with size of demo plane
    for (let y = 0; y < 450; y++) {
      this.diagram[y] = new Array<number>(750).fill(0);
    }
  }

  /**
   * Updates the data of chart to add a point
   */  
  @HostListener('click', ['$event'])
  public putPoint(event: MouseEvent){
    const target = event.target as HTMLElement;
    // only adds point if click on plane
    if (target.tagName === 'BUTTON') {
      return;
    }
    const canvas = this.canvasElement?.nativeElement;
    if (!canvas || !canvas.contains(target)){
      return;
    }
    let id = this.numTrees;
    let x = event.offsetX;
    let y = event.offsetY;
    this.trees.push({id, x, y});
    this.numTrees += 1;
    this.dictLoc.set(id, {x: x, y: y});
    // add point to list of points
    this.scatterData = {
      datasets: [
        {
          ...this.scatterData.datasets[0],
          data: [...(this.scatterData.datasets[0].data || []), { x: x, y: y }]
        }
      ]
    };
    // show the point on the chart
    this.chartElement?.chart?.update();
    // say the diagram has not yet been made
    this.diagramMade = false;
  }

  /**
   * Checks if a box is in a region and recursively splits box until one is found that is in one region.
   * 
   * @param startX        the left bound x
   * @param endX          the right bound x
   * @param startY        the upper bound y
   * @param endY          the lower bound y
   */  
  private divideAndConquer(startX: number, endX: number, startY: number, endY: number){
    // if the box is one pixel
    if(startX==endX && startY==endY){
      // find the closest seed point to that pixel and record the pixel as part of that seed point's region
      let closestPoint = null;
      let closestPointDist = 10000000;
      for(const [id, point] of this.dictLoc.entries()){
        // const p = this.dict.get(point);
        const dist = Math.sqrt(((point.x-startX)**2)+((point.y-startY)**2));
        if(dist<closestPointDist){
          closestPoint = id;
          closestPointDist = dist;
        }
      }
      this.diagram[startY][startX] = closestPoint;
      return;
    }
    // holds the values of which seed point is closest to each corner and the distance between them
    let closestLeftUp = null;
    let closestLeftUpDist = 10000000;
    let closestRightUp = null;
    let closestRightUpDist = 10000000;
    let closestLeftDown = null;
    let closestLeftDownDist = 10000000;
    let closestRightDown = null;
    let closestRightDownDist = 10000000;
    // for every seed point
    for(const [id, point] of this.dictLoc.entries()){
      // calculate the shortest distance between each corner and seed points
      const distLeftUp = Math.sqrt(((point.x-startX)**2)+((point.y-startY)**2));
      if(distLeftUp<closestLeftUpDist){
        closestLeftUp = id;
        closestLeftUpDist = distLeftUp;
      }
      const distLeftDown = Math.sqrt(((point.x-startX)**2)+((point.y-endY)**2));
      if(distLeftDown<closestLeftDownDist){
        closestLeftDown = id;
        closestLeftDownDist = distLeftDown;
      }
      const distRightUp = Math.sqrt(((point.x-endX)**2)+((point.y-startY)**2));
      if(distRightUp<closestRightUpDist){
        closestRightUp = id;
        closestRightUpDist = distRightUp;
      }
      const distRightDown = Math.sqrt(((point.x-endX)**2)+((point.y-endY)**2));
      if(distRightDown<closestRightDownDist){
        closestRightDown = id;
        closestRightDownDist = distRightDown;
      }
    }
    // check if all corners have the same x and y values for their closest seed point
    const xSame = closestLeftUp==closestLeftDown && closestLeftUp==closestRightUp && closestLeftUp==closestRightDown;
    const ySame = closestLeftUp==closestLeftDown && closestLeftUp==closestRightUp && closestLeftUp==closestRightDown;
    // if all corners do have the same x and y values for their closest seed point
    if(xSame && ySame){
      // mark the entire region represented by the box as part of the closest seed point's region
      for(let i=startY; i<=endY; i++){
        this.diagram[i].fill(closestLeftDown, startX, endX+1);
      }
    }
    // else if all corners do not have the same x and y values for their closest seed point
    else{
      // split the box into four and recursively run this method on all four boxes
      const halfX = Math.floor((endX-startX)/2)+startX;
      const halfY = Math.floor((endY-startY)/2)+startY;
      this.divideAndConquer(startX, halfX, startY, halfY);
      if(halfX!=endX){
        this.divideAndConquer(halfX+1, endX, startY, halfY);
      }
      if(halfY!=endY){
        this.divideAndConquer(startX, halfX, halfY+1, endY);
      }
      if(halfX!=endX && halfY!=endY){
        this.divideAndConquer(halfX+1, endX, halfY+1, endY);
      }
    }
  }

  /**
   * Animates the growing of trees after Voronoi diagram regions are calculated
   */  
  public growTrees() {
    const canvas = this.canvasElement?.nativeElement;
    if (!canvas) {
      return;
    }
    
    const chart = canvas.getContext('2d');
    const width = canvas.width ?? 750;
    const height = canvas.height ?? 450;
    
    // get chart info which can be updated
    const chartInfo = chart!.getImageData(0, 0, width, height);
    const chartData = chartInfo.data;
        
    // keeps track of pixel neighbours that have been found and need parsing
    const queue: Array<number> = [];
    let index = 0;
    // tracks whether a pixel has already been visited
    const visited = new Uint8Array(width * height); 

    const numTrees = this.scatterData.datasets[0].data.length;
    
    // for each tree
    for (let i=0; i<numTrees; i++) {
      // get the tree location and mark it as visited
      let tree = this.scatterData.datasets[0].data[i] as { x: number; y: number };
      const px = (tree.x / 750) * width;
      const py = (tree.y / 450) * height;

      const key = Math.round(py) * width + Math.round(px);
      queue.push(key);
      visited[key] = 1;
    }

    // animation
    const step = () => {
      // for five hundred pixels in four directions
      for (let i = 0; i < 500 && index < queue.length; i++) {
        // get the index of the current pixel that can be used in a 1d representation of the chart
        const current: number = queue[index];
        const x = current % width;
        const y = Math.floor(current / width);
        
        const idx = (y * width + x) * 4;

        // if the pixel isn't white (on the line), color it green
        if(chartData![idx]!=255){
          chartData![idx] = 6;
          chartData![idx + 1] = 99;
          chartData![idx + 2] = 14;
          chartData![idx + 3] = 150; 
        }
        
        // get the four neighbors (cardinal directions)
        const neighbors = [
            { x: x + 1, y: y, direction: 'right' },
            { x: x - 1, y: y, direction: 'left' },
            { x: x, y: y + 1, direction: 'down' },
            { x: x, y: y - 1, direction: 'up' }
        ];
        
        // add all four neighbors to the queue for parsing
        for (const n of neighbors) {
            if (n.x >= 0 && n.x < width && n.y >= 0 && n.y < height) {
                const nKey = n.y * width + n.x;
                
                // if the pixel that is the neighbor has already been visited, don't add it to the queue
                if (visited[nKey] === 0) {
                  visited[nKey] = 1;
                  const nIdx = nKey * 4;

                  // if pixel is on the line, don't add it to the queue
                  const onLine = chartData[nIdx] > 240 && chartData[nIdx+1] > 240 && chartData[nIdx+2] > 240 && chartData[nIdx+3] === 255;


                  if (!onLine) {
                    queue.push(nKey);
                  }
                }
            }
        }
        
        index+=1;
      }
      
      // update the chart data
      chart?.putImageData(chartInfo, 0, 0);

      // if there are still neighbouring pixels, continue with the animation
      if (index < queue.length) {
        requestAnimationFrame(step);        // continue
      }
      // else if all the neighbouring pixels have been visited, stop the animation
      else{
        this.chartElement?.chart?.update();
        this.diagramMade = true;
      }
    };

    requestAnimationFrame(step);
  }

  /**
   * Get the edges of the Voronoi diagram from the regions calculated
   * 
   * @returns         a list of lines that are the edges of the Voronoi diagram
   */  
  private getLines(){
    // get all the seed point ids
    const ids = Array.from(this.dictLoc.keys());
    // form the regions of the Voronoi diagram
    for(let i=0; i<750; i+=25){
      for(let j=0; j<450; j+=25){
        this.divideAndConquer(i, i+24, j, j+24);
      }
    }
    // add lines for the border
    let lines = [[[0,0],[0,450]], [[0,0], [750,0]], [[750,0], [750,450]], [[0,450], [750,450]]];
    // for all the seed points
    for(const id of ids){
      // get all points in the chart that are in the current seed point's region
      const mask = this.diagram.map(row =>
        row.map(val => (val === id ? 1 : -1))
      );
      // get the outline of the region of the current seed point
      const c = d3.contours()
        .size([750, 450])
        .thresholds([0])
        .smooth(false);
      const contours = c(mask.flat());
      const numContours = contours.length;
      // go through all the lines gotten and simplify them
      // to remove unnecessary points/lines
      for(let l=0; l<numContours; l++){
        const polygon = contours[l];
        for(const coord of polygon.coordinates){
          const coords = coord[0];
          const numCoords = coords.length-1;
          if(numCoords>=2){
            const points = coords.map(([x, y]) => ({ x, y }));
            const linesSimple = simplify(points);
            const numL = linesSimple.length-1;
            // put all the cleaned lines into the lines list
            for(let i=0; i<numL; i++){
              lines.push([[linesSimple[i].x, linesSimple[i].y],[linesSimple[i+1].x, linesSimple[i+1].y]])
            }
          }
        }
      }
    }

    return lines;

  }

  /**
   * Makes a Voronoi diagram and draws the canopy growing
   */  
  public makeVoronoiDiagram(){
    // get the diagram edges
    const lines = this.getLines();
    let numEdges = lines.length;
    // get a copy of the dataset
    let newDataset = [this.scatterData.datasets[0]];
    // add a line for all the edges
    for(let i=0; i<numEdges; i++){
      let edge = lines[i];
      newDataset.push(
        {
          type: 'scatter',
          label: 'Line' + i,
          data: [{x: edge[0][0], y: edge[0][1]}, {x: edge[1][0], y: edge[1][1]}],
          borderColor: 'white',
          showLine: true,
          pointRadius: 0,
          borderWidth: 6, 
          order: 0
        }
      );
    }
    // set the datatset value to the copy value that has the edges
    this.scatterData = {
      datasets: newDataset
    };
    // show the animation of tree growth
    this.chartElement?.chart?.update();
    requestAnimationFrame(() => this.growTrees());
  }

  /**
   * Remove a tree and show the new canopy growth
   */  
  public removeTree(){
    // get the current trees and find if the tree to cut is actually a valid coordinate
    let trees = this.scatterData.datasets[0].data;
    const numTrees = trees.length;
    const treeFallen = this.coord.nativeElement.value.split(',');
    let indexTree = -1;
    for(let i=0; i<numTrees; i++){
      const t = trees[i] as {x:number, y:number};
      if(t.x===parseInt(treeFallen[0]) && t.y===parseInt(treeFallen[1])){
        indexTree = i;
        break;
      }
    }
    // if it is a valid coordinate
    if(indexTree!=-1){
      // don't show an error
      this.showRemoveError = false;

      const canvas = this.canvasElement?.nativeElement;
      if (!canvas) {
        return;
      }
      
      const chart = canvas.getContext('2d');
      const width = canvas.width ?? 750;
      const height = canvas.height ?? 450;
      
      // get chart info which can be updated
      const chartInfo = chart!.getImageData(0, 0, width, height)
      const chartData = chartInfo.data;
      
      // keeps track of pixel neighbours that have been found and need parsing
      const queue: Array<number> = [];
      let index = 0;
      // tracks whether a pixel has already been visited
      const visited = new Uint8Array(width * height); 

      const tree = this.coord.nativeElement.value.split(',');
      const px = (parseInt(tree[0]) / 750) * width;
      const py = (parseInt(tree[1]) / 450) * height;

      // get the tree location and mark it as visited
      const key = Math.round(py) * width + Math.round(px);
      queue.push(key);
      visited[key] = 1;

      // animation
      const step = () => {
        // for five hundred pixels in four directions
        for (let i = 0; i < 500 && index < queue.length; i++) {
          // get the index of the current pixel that can be used in a 1d representation of the chart
          const current: number = queue[index];
          const x = current % width;
          const y = Math.floor(current / width);
          
          const idx = (y * width + x) * 4;

         
          // if the pixel isn't white (on the line), color it brown
          chartData![idx]     = 105;
          chartData![idx + 1] = 89;
          chartData![idx + 2] = 58;
          chartData![idx + 3] = 255;
          
          // get the four neighbors (cardinal directions)
          const neighbors = [
              { x: x + 1, y: y, direction: 'right' },
              { x: x - 1, y: y, direction: 'left' },
              { x: x, y: y + 1, direction: 'down' },
              { x: x, y: y - 1, direction: 'up' }
          ];
          
          // add all four neighbors to the queue for parsing
          for (const n of neighbors) {
              if (n.x >= 0 && n.x < width && n.y >= 0 && n.y < height) {
                  const nKey = n.y * width + n.x;
                  
                  // if the pixel that is the neighbor has already been visited, don't add it to the queue
                  if (visited[nKey] === 0) {
                    visited[nKey] = 1;
                    const nIdx = nKey * 4;

                    // if pixel is on the line, don't add it to the queue
                    const onLine = chartData[nIdx] > 240 && chartData[nIdx+1] > 240 && chartData[nIdx+2] > 240 && chartData[nIdx+3] === 255;


                    if (!onLine) {
                      queue.push(nKey);
                    }
                  }
              }
          }
          
          index+=1;
        }
        
        // update the chart data
        chart?.putImageData(chartInfo, 0, 0);

        // if there are still neighbouring pixels, continue with the animation
        if (index < queue.length) {
          requestAnimationFrame(step);        // continue
        }
        // else if all the neighbouring pixels have been visited, stop the animation and remake the Voronoi diagram
        else{
          // remove the tree from the dataset
          const id = this.trees[indexTree].id
          trees.splice(indexTree, 1);
          this.scatterData = {
            datasets: [
              {
                ...this.scatterData.datasets[0],
                data: trees
              }
            ]
          };
          this.trees.splice(indexTree, 1);
          this.dictLoc.delete(id);
          this.chartElement?.chart?.update();
          // find new diagram and regrow trees
          this.makeVoronoiDiagram();
        }
      };

      requestAnimationFrame(step);
    }
    else{
      // show error if not valid tree coordinate
      this.showRemoveError = true;
    }
  }

  /**
   * Resets the chart so that the user has a new plane to do the demo with
   */ 
  public reset(){
    // add a bounding box around the whole chart
    this.scatterData.datasets.push(
      {
        type: 'line',
        label: 'box',
        data: [{x: 0, y: 0}, {x: 750, y: 0}, {x: 750,   y: 450}, {x: 0, y: 450}, {x: 0, y: 0} ],
        borderColor: 'black',
        backgroundColor: 'white',
        showLine: true,
        pointRadius: 0,
        borderWidth: 2, 
        fill: 'shape',
        order: 0
      },
    );
    // remove the bounding box
    this.scatterData = { datasets: this.scatterData.datasets.filter(d => d.label !== 'box') };
    // remove all the points and lines which leaves new datatset
    this.scatterData = { datasets: [
        {
          type: 'scatter',
          label: 'trees',
          data: [],
          showLine: false,
          backgroundColor: 'red',
          pointRadius: 6
        }
      ]
    };
    // show the change on the chart
    this.chartElement?.chart?.update();
    // wipe all the variables clean
    this.dictLoc = new Map();
    this.diagramMade = false;
    this.trees = new Array<Site>;
  }
}
