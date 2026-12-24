import './style.css';
import { comingSoonScreen } from './screens/coming-soon';
import { createScreenManager } from './screens/screen-manager';
import { titleScreen } from './screens/title';

export type ScreenName = 'title' | 'comingSoon';

createScreenManager<ScreenName>(document.querySelector('#app')!, {
  title: titleScreen,
  comingSoon: comingSoonScreen,
}).go('title');
