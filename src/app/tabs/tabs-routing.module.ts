import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TabsPage } from './tabs.page';

const routes: Routes = [
  {
    path: 'tabs',
    component: TabsPage,
    children: [
      {
        path: 'timeline',
        loadChildren: () => import('../schedule/timeline/timeline.module').then((m) => m.TimelinePageModule),
      },
      {
        path: 'details',
        loadChildren: () => import('../schedule/details/details.module').then((m) => m.DetailsPageModule),
      },
      {
        path: 'other',
        loadChildren: () => import('../other/other.module').then((m) => m.OtherPageModule),
      },
      {
        path: '',
        redirectTo: '/tabs/timeline',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: '',
    redirectTo: '/tabs/timeline',
    pathMatch: 'full',
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
})
export class TabsPageRoutingModule {}
