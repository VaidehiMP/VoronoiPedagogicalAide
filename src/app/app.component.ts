import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TutorialDemoComponent } from './tutorial-demo/tutorial-demo.component';
import { GrowTreesDemoComponent } from './grow-trees-demo/grow-trees-demo.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, TutorialDemoComponent, GrowTreesDemoComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  title = 'aide';
}
