import {createRoot} from 'react-dom/client';
import '@fontsource/hanken-grotesk/400.css';
import '@fontsource/hanken-grotesk/600.css';
import '@fontsource/hanken-grotesk/800.css';
import '@fontsource/cascadia-code/400.css';
import './styles.css';
import App from './App.jsx';

// No <StrictMode>: the Three.js scene is started once and owns its DOM nodes.
createRoot(document.getElementById('root')).render(<App/>);
