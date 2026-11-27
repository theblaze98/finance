import { IonApp, IonRouterOutlet } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { Redirect, Route } from 'react-router-dom';
import { GlobalToast } from '@/components/GlobalToast';
import { useTheme } from '@/hooks/useTheme';
import { TabsLayout } from '@/layouts/TabsLayout';

export default function App() {
  useTheme();

  return (
    <IonApp>
      <IonReactRouter>
        <IonRouterOutlet>
          <Route path="/app" component={TabsLayout} />
          <Redirect exact from="/" to="/app/dashboard" />
        </IonRouterOutlet>
      </IonReactRouter>
      <GlobalToast />
    </IonApp>
  );
}
