import { ChangeDetectorRef, Component, ElementRef, HostListener, ViewChild } from '@angular/core';
import { BaseChartDirective } from 'ng2-charts';
import { Chart, ChartConfiguration, ChartData, ChartType, Point, registerables } from 'chart.js';
import { BoundingBox, Diagram, Site, Voronoi } from 'voronoijs';
import { NgIf } from '@angular/common';


@Component({
  selector: 'app-tutorial-demo',
  standalone: true,
  imports: [BaseChartDirective, NgIf],
  templateUrl: './tutorial-demo.component.html',
  styleUrl: './tutorial-demo.component.css'
})
export class TutorialDemoComponent {
  constructor(
    private ref: ChangeDetectorRef,
  ) {}

  @ViewChild(BaseChartDirective) chartElement!: BaseChartDirective;
  @ViewChild('chart', { read: ElementRef }) canvasElement!: ElementRef<HTMLCanvasElement>;

  public tutorialText = "geihlrnkd";
  public startTutorial = true;
  public finishSteps = false;
  public stepsDone = false;

  public scatterData: ChartData = {
    datasets: [
      {
        type: 'scatter',
        label: 'trees',
        data: [],
        showLine: false,
        backgroundColor: '#000000',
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

  private diagram: Array<Array<number>> = new Array<Array<number>>(450);

  ngOnInit(){
    for (let y = 0; y < 450; y++) {
      this.diagram[y] = new Array<number>(750).fill(0);
    }
    this.tutorialText = "Add a number of points to the the plane on the left. \n\nNote: Add no more than 5 points and ensure there is some space between them to prevent the site from crashing.";
  }

  public trees = new Array<Site>;
  public numTrees = 0;
  public dictLoc = new Map();
  public dictColor = new Map();

  @HostListener('click', ['$event'])
  public putPoint(event: MouseEvent) {
    const target = event.target as HTMLElement;
    if (target.tagName === 'BUTTON') {
      return;
    }
    const canvas = this.canvasElement?.nativeElement;
    if (!canvas || !canvas.contains(target)) {
      return;
    }
    let id = this.numTrees;
    let x = event.offsetX;
    let y = event.offsetY;
    this.numTrees += 1;
    this.trees.push({id, x, y});
    this.scatterData = {
      datasets: [
        {
          ...this.scatterData.datasets[0],
          data: [...(this.scatterData.datasets[0].data || []), { x: x, y: y }]
        }
      ]
    };
    this.dictLoc.set(id, {x: x, y: y});
    this.dictColor.set(id, {r: Math.floor(Math.random() * 254), g: Math.floor(Math.random() * 254), b: Math.floor(Math.random() * 254)});
    this.chartElement?.chart?.update();
  }

  private delay(ms: number) {
    return new Promise(resolve => {
    const id =  setTimeout(resolve, ms);
  });
  }
  

  private lineNum = 0;
  private regionNum = 0;
  private async divideAndConquer(pointIds: any, startX: number, endX: number, startY: number, endY: number, delay: boolean, delayLen: number){
    const haveDelay = ((endX-startX)>20 && (endY-startY)>20) && delay;
    if(haveDelay){
      let newDataset = [...this.scatterData.datasets];
      newDataset.push(
        {
          type: 'line',
          label: 'Region'+this.regionNum,
          data: [{x: startX, y: startY}, {x: endX,   y: startY}, {x: endX,   y: endY}, {x: startX, y: endY}, {x: startX, y: startY} ],
          borderColor: 'black',
          backgroundColor: 'white',
          showLine: true,
          pointRadius: 0,
          borderWidth: 2, 
          fill: 'shape',
          order: 0
        },
      );
      this.scatterData = { 
        datasets: newDataset 
      };
      this.chartElement.chart!.data.datasets = newDataset;
      this.chartElement.chart!.update();
    }
    else{
      let newDataset = [...this.scatterData.datasets];
      newDataset.push(
        {
          type: 'line',
          label: 'Region'+this.regionNum,
          data: [{x: startX, y: startY}, {x: endX,   y: startY}, {x: endX,   y: endY}, {x: startX, y: endY}, {x: startX, y: startY} ],
          borderColor: 'white',
          backgroundColor: 'white',
          showLine: true,
          pointRadius: 0,
          borderWidth: 2, 
          fill: 'shape',
          order: 0
        },
      );
      this.scatterData = { 
        datasets: newDataset 
      };
    }
    this.regionNum += 1;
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
      if(haveDelay){
        let newDataset = [...this.scatterData.datasets];
        // let newDataset = [this.scatterData.datasets[0]];
        newDataset.push(
          {
            type: 'line',
            label: 'Line'+this.lineNum ,
            data: [{x: startX, y: startY}, {x: point.x, y: point.y}],
            borderColor: 'blue',
            showLine: true,
            pointRadius: 0,
            borderWidth: 2, 
            order: 0
          },
          {
            type: 'line',
            label: 'Line'+(this.lineNum+1),
            data: [{x: startX, y: endY}, {x: point.x, y: point.y}],
            borderColor: 'blue',
            showLine: true,
            pointRadius: 0,
            borderWidth: 2, 
            order: 0
          },
          {
            type: 'line',
            label: 'Line'+(this.lineNum+2),
            data: [{x: endX, y: endY}, {x: point.x, y: point.y}],
            borderColor: 'blue',
            showLine: true,
            pointRadius: 0,
            borderWidth: 2, 
            order: 0
          },
          {
            type: 'line',
            label: 'Line'+(this.lineNum+3),
            data: [{x: endX, y: startY}, {x: point.x, y: point.y}],
            borderColor: 'blue',
            showLine: true,
            pointRadius: 0,
            borderWidth: 2, 
            order: 0
          }
        );
        this.scatterData = { 
          datasets: newDataset 
        };
        this.chartElement.chart!.data.datasets = newDataset;
        this.chartElement.chart!.update();
        await this.delay(delayLen);
        this.scatterData = { datasets: this.scatterData.datasets.filter(d => d.label !== 'Line'+this.lineNum) };
        this.scatterData = { datasets: this.scatterData.datasets.filter(d => d.label !== 'Line'+(this.lineNum+1)) };
        this.scatterData = { datasets: this.scatterData.datasets.filter(d => d.label !== 'Line'+(this.lineNum+2)) };
        this.scatterData = { datasets: this.scatterData.datasets.filter(d => d.label !== 'Line'+(this.lineNum+3)) };
        this.chartElement.chart!.update();
        this.lineNum += 4;
      }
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
      const index = this.scatterData.datasets.findIndex(d => d.label === 'Region'+(this.regionNum-1));
      const color = this.dictColor.get(closestLeftUp);
      const colorStr = `rgba(${color.r}, ${color.g}, ${color.b}, 0.8)`;
      this.scatterData.datasets[index] = { ...this.scatterData.datasets[index], backgroundColor: colorStr, borderColor: colorStr };
      if(haveDelay){
        this.chartElement.chart!.update();
      }
    }
    else{
      this.scatterData = { datasets: this.scatterData.datasets.filter(d => d.label !== 'Region'+(this.regionNum-1)) };
      if(haveDelay){
        this.chartElement.chart!.update();
      }
      const halfX = Math.floor((endX-startX)/2)+startX;
      const halfY = Math.floor((endY-startY)/2)+startY;
      await this.divideAndConquer(pointIds, startX, halfX, startY, halfY, delay, delayLen/2);
      if(halfX!=endX){
        await this.divideAndConquer(pointIds, halfX+1, endX, startY, halfY, delay, delayLen/2);
      }
      if(halfY!=endY){
        await this.divideAndConquer(pointIds, startX, halfX, halfY+1, endY, delay, delayLen/2);
      }
      if(halfX!=endX && halfY!=endY){
        await this.divideAndConquer(pointIds, halfX+1, endX, halfY+1, endY, delay, delayLen/2);
      }
    }
  }

  private divideAndConquerTwo(pointIds: any, startX: number, endX: number, startY: number, endY: number, delay: boolean){
    let newDataset = [...this.scatterData.datasets];
    newDataset.push(
      {
        type: 'line',
        label: 'Region'+this.regionNum,
        data: [{x: startX, y: startY}, {x: endX,   y: startY}, {x: endX,   y: endY}, {x: startX, y: endY}, {x: startX, y: startY} ],
        borderColor: 'white',
        backgroundColor: 'white',
        showLine: true,
        pointRadius: 0,
        borderWidth: 2, 
        fill: 'shape',
        order: 0
      },
    );
    this.scatterData = { 
      datasets: newDataset 
    };
    this.regionNum += 1;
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
      const index = this.scatterData.datasets.findIndex(d => d.label === 'Region'+(this.regionNum-1));
      const color = this.dictColor.get(closestLeftUp);
      const colorStr = `rgba(${color.r}, ${color.g}, ${color.b}, 0.8)`;
      this.scatterData.datasets[index] = { ...this.scatterData.datasets[index], backgroundColor: colorStr, borderColor: colorStr };
    }
    else{
      this.scatterData = { datasets: this.scatterData.datasets.filter(d => d.label !== 'Region'+(this.regionNum-1)) };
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

  public async calcVoronoiEdgesTutorial() {
    this.tutorialText = "The algorithm first divides the plane into 50x50 blocks (smaller blocks would ensure precision but the block size has been increased for better visibility).\n\nFor each block, the distance is measured between each of the four corners and each point. We record which point each corner is closest to. If all the points are closest to the same same, they are recorded to belong to that point's region. The area is shaded to that region's color.\nIf all four corners are not closest to one point, the block is split into four blocks of the same size and the divide and the calculation is done again on them. This splitting continues until either all of the block's corners are closest to one point or we have reached a singular pixel and record its region by which point it is closest to. You can see whether a box was split by the borders.\n\nBecause boxes too small (less than 20x20 pixels) are not visible to us, the corner-to-points animation for them is not shown and there can be a slight delay up to 5 seconds. Do not be alarmed.\n\nThe demo will stop showing the animation around the halfway point of the plane. You can then click the 'Finish' button below to see the fully-partitioned Voronoi diagram.";
    const ids = this.dictLoc.keys();
    //10 x 10 best option
    for(let i=0; i<350; i+=50){
      for(let j=0; j<450; j+=50){
        await this.divideAndConquer(ids, i, i+49, j, j+49, true, 500);
      }
    }
    this.startTutorial = false;
    this.finishSteps = true;
    console.log(this.diagram);
    console.log(this.scatterData.datasets);
  }

  public diagramNotMade = false;

  public calcVoronoiEdgesRest() {
    this.tutorialText = "As you can see in the diagram, ...\n\nClick the 'Reset' button to try the demo again."
    const ids = this.dictLoc.keys();
    //10 x 10 best option
    console.log("yes");
    this.diagramNotMade = true;
    this.ref.detectChanges();
    for(let i=350; i<750; i+=50){
      for(let j=0; j<450; j+=50){
        this.divideAndConquerTwo(ids, i, i+49, j, j+49, false);
      }
    }
    this.diagramNotMade = false;
    this.chartElement.chart!.update('none');
    this.finishSteps = false;
    this.stepsDone = true;
    console.log(this.diagram);
    console.log(this.scatterData.datasets);
  }

  public reset(){
    this.tutorialText = "Add a number of points to the the plane on the left. \n\nNote: Add no more than 5 points and ensure there is some space between them to prevent the site from crashing.";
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
          backgroundColor: '#000000',
          pointRadius: 6
        }
      ]
    };
    this.chartElement.chart!.update('none');
    this.dictLoc = new Map();
    this.dictColor = new Map();
    this.startTutorial = true;
    this.stepsDone = false;
    console.log(this.scatterData);
  }
}
