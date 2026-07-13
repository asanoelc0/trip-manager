import { APP_INITIALIZER, NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BrowserModule } from '@angular/platform-browser';
import { RouteReuseStrategy } from '@angular/router';

import { IonicModule, IonicRouteStrategy } from '@ionic/angular';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { DbService } from './core/services/db.service';
import { TripStoreService } from './core/services/trip-store.service';

function initApp(db: DbService, tripStore: TripStoreService): () => Promise<void> {
  return async () => {
    await db.ready();
    await tripStore.init();
  };
}

@NgModule({
  declarations: [AppComponent],
  imports: [BrowserModule, FormsModule, IonicModule.forRoot(), AppRoutingModule],
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    { provide: APP_INITIALIZER, useFactory: initApp, deps: [DbService, TripStoreService], multi: true },
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
