import { Component } from '@angular/core';
import { RouterOutlet, Routes } from '@angular/router';
import { TutorialDemoComponent } from './tutorial-demo/tutorial-demo.component';
import { GrowTreesDemoComponent } from './grow-trees-demo/grow-trees-demo.component';
import { OverviewProjectComponent } from './overview-project/overview-project.component';
import { NavbarComponent } from './navbar/navbar.component';
import { ResourcesComponent } from './resources/resources.component';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, NavbarComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
}
