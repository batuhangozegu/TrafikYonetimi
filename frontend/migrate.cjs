const fs = require('fs');
const path = require('path');

function extractAndConvert(htmlPath, tsxPath) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  
  // Extract Babel script
  const scriptMatch = html.match(/<script type="text\/babel">([\s\S]*?)<\/script>/);
  if (!scriptMatch) {
    console.error("No babel script found in " + htmlPath);
    return;
  }
  
  let code = scriptMatch[1];
  
  // Remove ReactDOM.createRoot...
  code = code.replace(/ReactDOM\.createRoot\([^)]+\)\.render\([^)]+\);?/g, '');
  
  // Replace React imports
  code = code.replace(/const {([^}]+)} = React;/g, "import React, { $1 } from 'react';");
  
  // Add recharts imports if needed
  if (code.includes('Recharts')) {
    code = code.replace(/const {([^}]+)} = Recharts;/g, "import { $1 } from 'recharts';");
  }

  // Remove the tweaks panel stuff if not needed or comment out
  code = code.replace(/const { TweaksPanel, TweakSection, TweakToggle, TweakColor } = window;/g, 
    "// const { TweaksPanel, TweakSection, TweakToggle, TweakColor } = window;");
  
  // Convert tweaks to just useState
  code = code.replace(/const \[tweaks, setTweak\] = window\.useTweaks\([^)]+\);/g,
    "const tweaks = { darkMode: true, showUploadZone: true }; const setTweak = () => {};");
    
  code = code.replace(/<TweaksPanel>[\s\S]*?<\/TweaksPanel>/g, "");

  // Add default export if not present
  if (code.includes("function App() {")) {
     code = code.replace(/function App\(\) {/g, "export default function App() {");
  }

  // Replace class= with className= (just in case there are some left over, but usually React standalone uses className)
  // Already uses className usually.
  
  // Make sure we export default for PlateSearch, Dashboard, VideoDetail
  // Since we name them App in the html files, let's just export default function App() {
  
  // Prepend some missing imports if they use Lucide React instead of SVG icons? The standalone has Icon component defined inline.
  // Add ToastContainer imports if they use react-hot-toast? The standalone has a custom ToastContainer. We can keep it or use react-hot-toast. It's fine to keep the inline one for now.

  // Remove inline window.useTweaks TWEAK_DEFAULTS blocks which contain /*EDITMODE-BEGIN*/
  code = code.replace(/const TWEAK_DEFAULTS = \/\*EDITMODE-BEGIN\*\/[\s\S]*?\/\*EDITMODE-END\*\/;/g, "");

  fs.writeFileSync(tsxPath, code, 'utf8');
  console.log("Converted " + htmlPath + " to " + tsxPath);
}

extractAndConvert(path.join(__dirname, 'public/Traffic_Monitoring_Dashboard.html'), path.join(__dirname, 'src/pages/Dashboard/index.tsx'));
extractAndConvert(path.join(__dirname, 'public/Video_Detail.html'), path.join(__dirname, 'src/pages/VideoDetail/index.tsx'));
extractAndConvert(path.join(__dirname, 'public/Plate_Search.html'), path.join(__dirname, 'src/pages/PlateSearch/index.tsx'));

// Move and rename api.js
const apiJsPath = path.join(__dirname, 'api.js');
const apiTsPath = path.join(__dirname, 'src/utils/api.ts');
if (fs.existsSync(apiJsPath)) {
  fs.renameSync(apiJsPath, apiTsPath);
  console.log("Moved api.js to src/utils/api.ts");
}
