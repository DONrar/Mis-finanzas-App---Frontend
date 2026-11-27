import { Component } from '@angular/core';
import {
  IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel,
} from '@ionic/angular/standalone';

@Component({
  selector: 'app-tabs',
  standalone: true,
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel],
  template: `
    <ion-tabs>
      <ion-tab-bar slot="bottom" class="glass-tabs">
        <ion-tab-button tab="dashboard" href="/dashboard">
          <ion-icon name="stats-chart-outline"></ion-icon>
          <ion-label>Resumen</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="prestamos" href="/prestamos">
          <ion-icon name="cash-outline"></ion-icon>
          <ion-label>Préstamos</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="finanzas" href="/finanzas">
          <ion-icon name="wallet-outline"></ion-icon>
          <ion-label>Finanzas</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="compras" href="/compras">
          <ion-icon name="card-outline"></ion-icon>
          <ion-label>Tarjetas</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="negocio" href="/negocio">
          <ion-icon name="storefront-outline"></ion-icon>
          <ion-label>Negocio</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="clientes" href="/clientes">
          <ion-icon name="people-outline"></ion-icon>
          <ion-label>Clientes</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  `,
})
export class TabsPage {}
