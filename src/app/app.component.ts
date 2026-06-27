import { Component } from '@angular/core';
import { IonApp } from '@ionic/angular/standalone';
import { Capacitor } from '@capacitor/core';
import { CommonModule } from '@angular/common';

import { WebPage } from './pages/web/web.page';
import { MobilePage } from './pages/mobile/mobile.page';

@Component({
  selector: 'app-root',
  standalone:true,
  imports:[
    IonApp,
    CommonModule,
    WebPage,
    MobilePage
  ],
  template:`

  <ion-app>

    <app-mobile *ngIf="esMovil"></app-mobile>

    <app-web *ngIf="!esMovil"></app-web>

  </ion-app>

  `
})
export class AppComponent{

  esMovil=Capacitor.isNativePlatform();

}