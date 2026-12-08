import { ChangeDetectorRef, Component, ElementRef, HostListener, ViewChild } from '@angular/core';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData } from 'chart.js';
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

  // holds reactive chart
  @ViewChild(BaseChartDirective) chartElement!: BaseChartDirective;
  @ViewChild('chart', { read: ElementRef }) canvasElement!: ElementRef<HTMLCanvasElement>;

  // holds the text to right of demo
  public tutorialText = "";
  // holds whether can make diagram
  public startTutorial = true;
  // holds whether the automatic animation is done
  public halfDone = false;
  // holds whether you can skip to end of animation
  public finishSteps = false;
  // holds whether you can click Finish button
  public allowFinish = false;
  // holds whether can Reset
  public stepsDone = false;
  // holds the number of points on the plane
  public numSeedPoints = 0;
  // holds the locations of points
  public dictLoc = new Map();
  // holds region colors of points
  public dictColor = new Map();
  // holds current line number
  private lineNum = 0;
  // holds current region number
  private regionNum = 0;
  // holds whether the Voronoi diagram is fully made
  public diagramNotMade = false;

  // holds dots and lines on chart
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

  // tracks the Voronoi diagram by point ids
  private diagram: Array<Array<number>> = new Array<Array<number>>(450);

  /**
   * Initializes diagram and text on page
   */
  ngOnInit(){
    // creates 2d array with size of demo plane when page opened
    for (let y = 0; y < 450; y++) {
      this.diagram[y] = new Array<number>(750).fill(0);
    }
    this.tutorialText = "Add a number of points to the the plane on the left. \n\nWarning: As more and more points are added, the time needed will increase. Start with no more than 5 points to get a feel of how long it will take.";
  }

  /**
   * Updates the data of chart to add a point
   */  
  @HostListener('click', ['$event'])
  public putPoint(event: MouseEvent) {
    const target = event.target as HTMLElement;
    // only adds point if click on plane
    if (target.tagName === 'BUTTON') {
      return;
    }
    const canvas = this.canvasElement?.nativeElement;
    if (!canvas || !canvas.contains(target)) {
      return;
    }
    let id = this.numSeedPoints;
    let x = event.offsetX;
    let y = event.offsetY;
    this.numSeedPoints += 1;
    // add point to list of points
    this.scatterData = {
      datasets: [
        {
          ...this.scatterData.datasets[0],
          data: [...(this.scatterData.datasets[0].data || []), { x: x, y: y }]
        }
      ]
    };
    // put location in a dictionary
    this.dictLoc.set(id, {x: x, y: y});
    // give that point a region color
    this.dictColor.set(id, {r: Math.floor(Math.random() * 254), g: Math.floor(Math.random() * 254), b: Math.floor(Math.random() * 254)});
    this.chartElement?.chart?.update();
  }

  /**
   * Pauses everything for specified time
   * 
   * @param time         number of miliseconds to delay by
   */  
  private delay(time: number) {
    return new Promise(resolve => {
      const id =  setTimeout(resolve, time);
    });
  }
  
  /**
   * Checks if a box is in a region and recursively splits box until one is found that is in one region.
   * 
   * @param startX        the left bound x
   * @param endX          the right bound x
   * @param startY        the upper bound y
   * @param endY          the lower bound y
   * @param delayLen      the number of seconds to start animation delay at
   */  
  private async divideAndConquerAnimate(startX: number, endX: number, startY: number, endY: number, delayLen: number){
    // if the box side length is less than or equal to 20, don't show the animation
    const haveDelay = ((endX-startX)>20 && (endY-startY)>20);
    // if shoudl delay and Finish button not pressed,
    if(haveDelay && !this.finishSteps){
      // show a new box to the chart representing the current region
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
      // add a new box to the chart representing the current region but don't show it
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
    // increase the number of regions
    this.regionNum += 1;
    // if the region is one pixel, find the closest seed point and record the pixel's region
    if(startX==endX && startY==endY){
      let closestPoint = null;
      let closestPointDist = 10000000;
      for(const [id, point] of this.dictLoc.entries()){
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
      // if should animate and Finish button has not been pressed
      if(haveDelay && !this.finishSteps){
        // draw lines between four corners and the seed point distance being measured to
        let newDataset = [...this.scatterData.datasets];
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
        // once the delay is over in the animation, remove the four lines
        this.scatterData = { datasets: this.scatterData.datasets.filter(d => d.label !== 'Line'+this.lineNum) };
        this.scatterData = { datasets: this.scatterData.datasets.filter(d => d.label !== 'Line'+(this.lineNum+1)) };
        this.scatterData = { datasets: this.scatterData.datasets.filter(d => d.label !== 'Line'+(this.lineNum+2)) };
        this.scatterData = { datasets: this.scatterData.datasets.filter(d => d.label !== 'Line'+(this.lineNum+3)) };
        this.chartElement.chart!.update();
        this.lineNum += 4;
      }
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
      // color the box to the seed point region's colour and show it 
      const index = this.scatterData.datasets.findIndex(d => d.label === 'Region'+(this.regionNum-1));
      const color = this.dictColor.get(closestLeftUp);
      const colorStr = `rgba(${color.r}, ${color.g}, ${color.b}, 0.8)`;
      this.scatterData.datasets[index] = { ...this.scatterData.datasets[index], backgroundColor: colorStr, borderColor: colorStr };
      if(haveDelay && this.finishSteps){
        this.chartElement.chart!.update();
      }
    }
    // else if all corners do not have the same x and y values for their closest seed point
    else{
      // remove the box from the dataset and show it if should be animation and Finish button not pressed
      this.scatterData = { datasets: this.scatterData.datasets.filter(d => d.label !== 'Region'+(this.regionNum-1)) };
      if(haveDelay && this.finishSteps){
        this.chartElement.chart!.update();
      }
      // split the box into four and recursively run this method on all four boxes
      const halfX = Math.floor((endX-startX)/2)+startX;
      const halfY = Math.floor((endY-startY)/2)+startY;
      await this.divideAndConquerAnimate(startX, halfX, startY, halfY, delayLen/2);
      if(halfX!=endX){
        await this.divideAndConquerAnimate(halfX+1, endX, startY, halfY, delayLen/2);
      }
      if(halfY!=endY){
        await this.divideAndConquerAnimate(startX, halfX, halfY+1, endY, delayLen/2);
      }
      if(halfX!=endX && halfY!=endY){
        await this.divideAndConquerAnimate(halfX+1, endX, halfY+1, endY, delayLen/2);
      }
    }
  }

  /**
   * Checks if a box is in a region and recursively splits box until one is found that is in one region.
   * 
   * @param startX        the left bound x
   * @param endX          the right bound x
   * @param startY        the upper bound y
   * @param endY          the lower bound y
   */  
  private divideAndConquerSimple(startX: number, endX: number, startY: number, endY: number){
    // add the box represented by the four parameter bounds to the dataset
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
    // increase the number of regions now present
    this.regionNum += 1;
    // if the box is one pixel
    if(startX==endX && startY==endY){
      // find the closest seed point to that pixel and record the pixel as part of that seed point's region
      let closestPoint = null;
      let closestPointDist = 10000000;
      for(const [id, point] of this.dictLoc.entries()){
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
      // color the box to the seed point region's colour
      const index = this.scatterData.datasets.findIndex(d => d.label === 'Region'+(this.regionNum-1));
      const color = this.dictColor.get(closestLeftUp);
      const colorStr = `rgba(${color.r}, ${color.g}, ${color.b}, 0.8)`;
      this.scatterData.datasets[index] = { ...this.scatterData.datasets[index], backgroundColor: colorStr, borderColor: colorStr };
    }
    // else if all corners do not have the same x and y values for their closest seed point
    else{
      // remove the box from the dataset
      this.scatterData = { datasets: this.scatterData.datasets.filter(d => d.label !== 'Region'+(this.regionNum-1)) };
      // split the box into four and recursively run this method on all four boxes
      const halfX = Math.floor((endX-startX)/2)+startX;
      const halfY = Math.floor((endY-startY)/2)+startY;
      this.divideAndConquerSimple(startX, halfX, startY, halfY);
      if(halfX!=endX){
        this.divideAndConquerSimple(halfX+1, endX, startY, halfY);
      }
      if(halfY!=endY){
        this.divideAndConquerSimple(startX, halfX, halfY+1, endY);
      }
      if(halfX!=endX && halfY!=endY){
        this.divideAndConquerSimple(halfX+1, endX, halfY+1, endY);
      }
    }
  }

  /**
   * Gets the regions of the Voronoi diagrams animated and shows the unanimated if the Finish button pressed
   * before the animation completes
   */  
  public async calcVoronoiEdgesTutorial() {
    // updates the text to the right of the demo chart
    this.tutorialText = "The algorithm first divides the plane into 50x50 pixel blocks.\n\nFor each block, the distance is measured between each of the four corners and each point. We record which point each corner is closest to. If all the points are closest to the same seed point, they are recorded to belong to that point's region. The area is shaded to that region's color.\nIf all four corners are not closest to one point, the block is split into four blocks of the same size and the divide and the calculation is done again on them. This splitting continues until either all of the block's corners are closest to one point or we have reached a singular pixel, and we then record its region by which point it is closest to. You can see whether a box was split by the borders of each box.\n\nBecause boxes too small (less than 20x20 pixels) are not visible to us, the corner-to-points animation for them is not shown and there can be a slight delay. Do not be alarmed.\n\nThe demo will stop showing the animation around the halfway point of the plane. You can click the 'Finish' button below at any time before the animation stops or once it stops to see the fully-partitioned Voronoi diagram. The diagram may take a few seconds to load after you hit 'Finish'.\n\nDo not add new points at this stage.";
    // turn off disabling of the Finish button
    this.allowFinish = true;
    //10 x 10 best option but slow
    // for the almost first half of the chart, animate the Voronoi diagram creation
    for(let i=0; i<350; i+=50){
      for(let j=0; j<450; j+=50){
        await this.divideAndConquerAnimate(i, i+49, j, j+49, 500);
      }
    }
    // disable the Make button
    this.startTutorial = false;
    // says animation is over
    this.halfDone = true;
    // finishes the second half if button was pressed before animation ended
    if(this.finishSteps){
      this.calcVoronoiEdgesRest();
    }
  }

  /**
   * Completes the calculations for the Voronoi diagram when Finish button is pressed.
   * Skips over the animation if still running.
   */  
  public finishDemo(){
    // disables Finish button
    this.allowFinish = false;
    // says we can skip all animation and calculate rest of chart
    this.finishSteps = true;
    // if the first half is already animated, just calculate the second half.
    if(this.halfDone){
      this.calcVoronoiEdgesRest();
    }
  }

  /**
   * Gets the regions of the Voronoi diagrams in the second half where there is no animation calculated
   */  
  public calcVoronoiEdgesRest() {
    //10 x 10 best option
    // says diagram is not made yet
    this.diagramNotMade = true;
    this.ref.detectChanges();
    // goes through second half of chart and calculates regions
    for(let i=350; i<750; i+=50){
      for(let j=0; j<450; j+=50){
        this.divideAndConquerSimple(i, i+49, j, j+49);
      }
    }
    // updates the text on the right
    this.tutorialText = "The Voronoi diagram is complete! \n\nClick the 'Reset' button to try the demo again. It may take a few seconds.\n\nDo not add points at this stage."
    // says diagram is made and updates the chart to see the regions
    this.diagramNotMade = false;
    this.chartElement.chart!.update('none');
    // says finishing the chart is done
    this.finishSteps = false;
    // enables Reset button
    this.stepsDone = true;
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
        data: [{x: 0, y: 0}, {x: 750, y: 0}, {x: 750, y: 450}, {x: 0, y: 450}, {x: 0, y: 0} ],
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
          backgroundColor: '#000000',
          pointRadius: 6
        }
      ]
    };
    // show the change on the chart
    this.chartElement.chart!.update('none');
    // updates the text on the right of the demo
    this.tutorialText = "Add a number of points to the the plane on the left. \n\nWarning: As more and more points are added, the time needed will increase. Start with no more than 5 points to get a feel of how long it will take.";
    // wipe all the variables clean
    this.dictLoc = new Map();
    this.dictColor = new Map();
    this.startTutorial = true;
    this.allowFinish = false;
    this.halfDone = false;
    this.stepsDone = false;
  }
}
