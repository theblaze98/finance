import { IonIcon, IonLabel, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs } from '@ionic/react';
import { Redirect, Route } from 'react-router-dom';
import {
  barChartOutline,
  homeOutline,
  listOutline,
  settingsOutline,
  walletOutline,
} from 'ionicons/icons';
import { DashboardPage } from '@/pages/DashboardPage';
import { StatisticsPage } from '@/pages/StatisticsPage';
import { TransactionsPage } from '@/pages/TransactionsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { WalletsPage } from '@/pages/WalletsPage';

export function TabsLayout() {
  return (
    <IonTabs>
      <IonRouterOutlet>
        <Redirect exact from="/app" to="/app/dashboard" />
        <Route exact path="/app/dashboard" component={DashboardPage} />
        <Route exact path="/app/movimientos" component={TransactionsPage} />
        <Route exact path="/app/carteras" component={WalletsPage} />
        <Route exact path="/app/estadisticas" component={StatisticsPage} />
        <Route exact path="/app/ajustes" component={SettingsPage} />
        <Redirect exact from="/" to="/app/dashboard" />
      </IonRouterOutlet>
      <IonTabBar slot="bottom">
        <IonTabButton tab="dashboard" href="/app/dashboard">
          <IonIcon icon={homeOutline} />
          <IonLabel>Inicio</IonLabel>
        </IonTabButton>
        <IonTabButton tab="movimientos" href="/app/movimientos">
          <IonIcon icon={listOutline} />
          <IonLabel>Movimientos</IonLabel>
        </IonTabButton>
        <IonTabButton tab="carteras" href="/app/carteras">
          <IonIcon icon={walletOutline} />
          <IonLabel>Carteras</IonLabel>
        </IonTabButton>
        <IonTabButton tab="estadisticas" href="/app/estadisticas">
          <IonIcon icon={barChartOutline} />
          <IonLabel>Estadísticas</IonLabel>
        </IonTabButton>
        <IonTabButton tab="ajustes" href="/app/ajustes">
          <IonIcon icon={settingsOutline} />
          <IonLabel>Ajustes</IonLabel>
        </IonTabButton>
      </IonTabBar>
    </IonTabs>
  );
}
