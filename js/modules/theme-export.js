// Export theme functions for global use
import { setTheme as setThemeInternal } from './theme.js?v=20261202.7';

window.setTheme = setThemeInternal;
