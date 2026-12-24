import './style.css';
import './battle.css';
import { battleScreen } from './screens/battle';
import { createScreenManager } from './screens/screen-manager';
import { teamSelectScreen } from './screens/team-select';
import { titleScreen } from './screens/title';

export type ScreenName = 'title' | 'teamSelect' | 'battle';

createScreenManager<ScreenName>(document.querySelector('#app')!, {
  title: titleScreen,
  teamSelect: teamSelectScreen,
  battle: battleScreen,
}).go('title');
