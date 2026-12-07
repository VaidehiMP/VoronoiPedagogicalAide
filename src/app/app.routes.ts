import { Routes } from '@angular/router';
import { OverviewProjectComponent } from './overview-project/overview-project.component';
import { TutorialDemoComponent } from './tutorial-demo/tutorial-demo.component';
import { GrowTreesDemoComponent } from './grow-trees-demo/grow-trees-demo.component';
import { ResourcesComponent } from './resources/resources.component';
import { OverviewAlgoComponent } from './overview-algo/overview-algo.component';

export const routes: Routes = [
    { path: '', component: OverviewProjectComponent },
    { path: 'voronoi', component: OverviewAlgoComponent },
    { path: 'info', component: OverviewAlgoComponent },
    { path: 'algo', component: TutorialDemoComponent },
    { path: 'trees', component: GrowTreesDemoComponent},
    { path: 'sources', component: ResourcesComponent},
    { path: '**', redirectTo: '/' } // Redirects unmatched paths to the home route
];
