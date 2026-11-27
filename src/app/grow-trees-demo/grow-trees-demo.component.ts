import { Component, Directive, ElementRef, HostListener, ViewChild } from '@angular/core';
import { Voronoi, BoundingBox, Site, Diagram } from 'voronoijs';
import { BaseChartDirective } from 'ng2-charts';
import { Chart, ChartConfiguration, ChartData, ChartType, Point, registerables } from 'chart.js';
import { NgFor, NgIf } from '@angular/common';
import * as d3 from 'd3';

Chart.register(...registerables); 

@Component({
  selector: 'app-grow-trees-demo',
  standalone: true,
  imports: [BaseChartDirective, NgFor, NgIf],
  templateUrl: './grow-trees-demo.component.html',
  styleUrl: './grow-trees-demo.component.css'
})
export class GrowTreesDemoComponent {
  @ViewChild('chartContainer') containerElement!: ElementRef;
  @ViewChild('chart') chartElement!: BaseChartDirective;
  @ViewChild('chart', { read: ElementRef }) canvasElement!: ElementRef<HTMLCanvasElement>;
  @ViewChild('coord', { static: false }) coord!: ElementRef<HTMLInputElement>;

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

  public showRemoveError = false;

  public trees = new Array<Site>;
  public numTrees = 0;
  public diagramMade = false;

  private diagram: Array<Array<number>> = new Array<Array<number>>(450);

  ngOnInit(){
    for (let y = 0; y < 450; y++) {
      this.diagram[y] = new Array<number>(750).fill(0);
    }
  }

  public dictLoc = new Map();
  
  @HostListener('click', ['$event'])
  public putPoint(event: MouseEvent){
    const target = event.target as HTMLElement;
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
    this.scatterData = {
      datasets: [
        {
          ...this.scatterData.datasets[0],
          data: [...(this.scatterData.datasets[0].data || []), { x: x, y: y }]
        }
      ]
    };
    this.chartElement?.chart?.update();
    this.diagramMade = false;
  }

   private lineNum = 0;
  private regionNum = 0;
  private divideAndConquerTwo(pointIds: any, startX: number, endX: number, startY: number, endY: number, delay: boolean){
    if(startX==endX && startY==endY){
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
      // t
      this.diagram[startY][startX] = closestPoint;
      return;
    }
    let closestLeftUp = null;
    let closestLeftUpDist = 10000000;
    let closestRightUp = null;
    let closestRightUpDist = 10000000;
    let closestLeftDown = null;
    let closestLeftDownDist = 10000000;
    let closestRightDown = null;
    let closestRightDownDist = 10000000;
    for(const [id, point] of this.dictLoc.entries()){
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
    const xSame = closestLeftUp==closestLeftDown && closestLeftUp==closestRightUp && closestLeftUp==closestRightDown;
    const ySame = closestLeftUp==closestLeftDown && closestLeftUp==closestRightUp && closestLeftUp==closestRightDown;
    if(xSame && ySame){
      for(let i=startY; i<=endY; i++){
        this.diagram[i].fill(closestLeftDown, startX, endX+1);
      }
    }
    else{
      // console.log(this.scatterData.datasets);
      const halfX = Math.floor((endX-startX)/2)+startX;
      const halfY = Math.floor((endY-startY)/2)+startY;
      this.divideAndConquerTwo(pointIds, startX, halfX, startY, halfY, delay);
      if(halfX!=endX){
        this.divideAndConquerTwo(pointIds, halfX+1, endX, startY, halfY, delay);
      }
      if(halfY!=endY){
        this.divideAndConquerTwo(pointIds, startX, halfX, halfY+1, endY, delay);
      }
      if(halfX!=endX && halfY!=endY){
        this.divideAndConquerTwo(pointIds, halfX+1, endX, halfY+1, endY, delay);
      }
    }
  }

  public growTrees() {
    const canvas = this.canvasElement?.nativeElement;
    if (!canvas) {
      // requestAnimationFrame(() => this.growTrees());
      return;
    }
    
    const chart = canvas.getContext('2d');
    // const chart = this.chartElement?.chart?.canvas.getContext('2d');
    const width = canvas.width ?? 750;
    const height = canvas.height ?? 450;
    
    const chartInfo = chart!.getImageData(0, 0, width, height);
    const chartData = chartInfo.data;
        
    const queue: Array<number> = [];
    let index = 0;
    const visited = new Uint8Array(width * height); 

    const numTrees = this.scatterData.datasets[0].data.length;
    
    for (let i=0; i<numTrees; i++) {
      let tree = this.scatterData.datasets[0].data[i] as { x: number; y: number };
      const px = (tree.x / 750) * width;
      const py = (tree.y / 450) * height;   // flip for reverse: true

      const key = Math.round(py) * width + Math.round(px);
      queue.push(key);
      visited[key] = 1;
    }

    const step = () => {
      for (let i = 0; i < 500 && index < queue.length; i++) {
        const current: number = queue[index];
        const x = current % width;
        const y = Math.floor(current / width);
        
        const idx = (y * width + x) * 4;
//139, 69, 19,
        if(chartData![idx]!=255){
          chartData![idx] = 6;
          chartData![idx + 1] = 99;
          chartData![idx + 2] = 14;
          chartData![idx + 3] = 150; 
        }
        
        const neighbors = [
            { x: x + 1, y: y, direction: 'right' },
            { x: x - 1, y: y, direction: 'left' },
            { x: x, y: y + 1, direction: 'down' },
            { x: x, y: y - 1, direction: 'up' }
        ];
        
        for (const n of neighbors) {
            if (n.x >= 0 && n.x < width && n.y >= 0 && n.y < height) {
                const nKey = n.y * width + n.x;
                
                if (visited[nKey] === 0) {
                  visited[nKey] = 1;
                  const nIdx = nKey * 4;
                  let fiveFrom = n.direction === 'right' ? (nIdx + 5 * 4) : n.direction === 'left' ? (nIdx - 5 * 4) : n.direction === 'down' ? (nIdx + 5 * width * 4) :n.direction === 'up' ? (nIdx - 5 * width * 4) : nIdx;

                  const onLine = chartData[nIdx] > 240 && chartData[nIdx+1] > 240 && chartData[nIdx+2] > 240 && chartData[nIdx+3] === 255;


                  if (!onLine) {
                    queue.push(nKey);
                  }
                }
            }
        }
        
        index+=1;

        // console.log(queue.length)
      }
      
      chart?.putImageData(chartInfo, 0, 0);

      if (index < queue.length) {
        requestAnimationFrame(step);        // continue
      }
      else{
        this.chartElement?.chart?.update();
        this.diagramMade = true;
      }
    };

    requestAnimationFrame(step);
  }

  private getLines(){
    const ids = Array.from(this.dictLoc.keys());
    // console.log(ids);
    for(let i=0; i<750; i+=25){
      for(let j=0; j<450; j+=25){
        this.divideAndConquerTwo(ids, i, i+24, j, j+24, false);
      }
    }
    // console.log(this.diagram);
    const contours = d3.contours()
    .size([750, 450])
    .thresholds(ids)
    .smooth(false);
    const polygons = contours(this.diagram.flat());
    // console.log(polygons);

    let lines = [];
    const numPolygons = polygons.length;
    for(let l=0; l<numPolygons; l++){
      const coords = polygons[l].coordinates[0][0];
      const numCoords = coords.length-1;
      let pointLeft = coords[0];
      let pointCenter = coords[1];
      let pointRight = coords[2];
      for(let i=1; i<numCoords; i++){
        const determinant = ((pointCenter[0]*pointLeft[1])-(pointCenter[1]*pointLeft[0])) - (pointRight[0] * (pointLeft[1]-pointCenter[1])) + (pointRight[1] * (pointLeft[0]-pointCenter[0]));
        if(determinant!=0){
          lines.push([pointLeft, pointCenter]);
          pointLeft = pointCenter;
          pointCenter = coords[i+2];
          // console.log(determinant);
          pointRight = coords[i+3];
        }
        else{
          pointCenter = coords[i+1];
          pointRight = coords[i+2];
        }
      }
    }
    // console.log('kebd');
    // console.log(lines);
    return lines;

  }

  public makeVoronoiDiagram(){
    console.log(this.dictLoc);
    console.log(this.scatterData);
    console.log(this.trees);
    const lines = this.getLines();
    let numEdges = lines.length;
    let newDataset = [this.scatterData.datasets[0]];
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
    // this.scatterData.datasets = newDataset;
    this.scatterData = {
      datasets: newDataset
    };

    this.chartElement?.chart?.update();
    requestAnimationFrame(() => this.growTrees());
    // this.diagramMade = true;
    // console.log(this.diagramMade);
  }

  public removeTree(){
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
    if(indexTree!=-1){
      this.showRemoveError = false;

      const canvas = this.canvasElement?.nativeElement;
      if (!canvas) {
        // requestAnimationFrame(() => this.growTrees());
        return;
      }
      
      const chart = canvas.getContext('2d');
      // const chart = this.chartElement?.chart?.canvas.getContext('2d');
      const width = canvas.width ?? 750;
      const height = canvas.height ?? 450;
      
      const chartInfo = chart!.getImageData(0, 0, width, height)
      const chartData = chartInfo.data;
          
      const queue: Array<number> = [];
      let index = 0;
      const visited = new Uint8Array(width * height); 

      // console.log(this.coord.nativeElement.value);
      const tree = this.coord.nativeElement.value.split(',');
      const px = (parseInt(tree[0]) / 750) * width;
      const py = (parseInt(tree[1]) / 450) * height;   // flip for reverse: true

      const key = Math.round(py) * width + Math.round(px);
      queue.push(key);
      visited[key] = 1;

      const step = () => {
        for (let i = 0; i < 500 && index < queue.length; i++) {
          const current: number = queue[index];
          const x = current % width;
          const y = Math.floor(current / width);
          
          const idx = (y * width + x) * 4;

          // const foliagePixels = [[6, 99, 14, 255], [120, 191, 129, 255], [35, 94, 51, 255], [14, 105, 38, 255]]
          // let pixelColor = foliagePixels[Math.floor(Math.random() * 4)]

          chartData![idx]     = 105;
          chartData![idx + 1] = 89;
          chartData![idx + 2] = 58;
          chartData![idx + 3] = 255;
          
          const neighbors = [
              { x: x + 1, y: y, direction: 'right' },
              { x: x - 1, y: y, direction: 'left' },
              { x: x, y: y + 1, direction: 'down' },
              { x: x, y: y - 1, direction: 'up' }
          ];
          
          for (const n of neighbors) {
              if (n.x >= 0 && n.x < width && n.y >= 0 && n.y < height) {
                  const nKey = n.y * width + n.x;
                  
                  if (visited[nKey] === 0) {
                    visited[nKey] = 1;
                    const nIdx = nKey * 4;
                    let fiveFrom = n.direction === 'right' ? (nIdx + 5 * 4) : n.direction === 'left' ? (nIdx - 5 * 4) : n.direction === 'down' ? (nIdx + 5 * width * 4) :n.direction === 'up' ? (nIdx - 5 * width * 4) : nIdx;

                    // console.log(chartData[fiveFrom], chartData[fiveFrom+1], chartData[fiveFrom+2], chartData[fiveFrom+3]);
                    // let onLine = !(chartData[nIdx]===0 && chartData[nIdx+1]===0 && chartData[nIdx+2]===0);
                    // let onLine = !(chartData[fiveFrom+3]===0);
                    // const onLine = chartData[nIdx+1] ===0 && chartData[nIdx] ===0 && chartData[nIdx+2] ===0 && chartData[nIdx+3]===255;
                    const onLine = chartData[nIdx] > 240 && chartData[nIdx+1] > 240 && chartData[nIdx+2] > 240 && chartData[nIdx+3] === 255;


                    if (!onLine) {
                      queue.push(nKey);
                    }
                  }
              }
          }
          
          index+=1;

          // console.log(queue.length)
        }
        
        chart?.putImageData(chartInfo, 0, 0);

        if (index < queue.length) {
          requestAnimationFrame(step);        // continue
        }
        else{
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
          this.makeVoronoiDiagram();
        }
      };

      requestAnimationFrame(step);
    }
    else{
      this.showRemoveError = true;
    }
  }

  public reset(){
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
    this.scatterData = { datasets: this.scatterData.datasets.filter(d => d.label !== 'box') };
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
    this.chartElement?.chart?.update();
    this.dictLoc = new Map();
    this.diagramMade = false;
    // console.log(this.scatterData);
  }
}
