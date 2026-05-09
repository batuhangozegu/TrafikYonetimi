const fs = require('fs');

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
  code = code.replace(/const {([^}]+)} = React;/g, "import { $1 } from 'react';");
  
  // Add recharts imports if needed
  if (code.includes('Recharts')) {
    code = code.replace(/const {([^}]+)} = Recharts;/g, "import { $1 } from 'recharts';");
  }

  // Remove the tweaks panel stuff if not needed or comment out
  code = code.replace(/const { TweaksPanel, TweakSection, TweakToggle, TweakColor } = window;/g, 
    "// const { TweaksPanel, TweakSection, TweakToggle, TweakColor } = window;");
  
  // Add default export if not present
  if (code.includes("function App() {")) {
     code = code.replace(/function App\(\) {/g, "export default function App() {");
  }

  fs.writeFileSync(tsxPath, code, 'utf8');
  console.log("Converted " + htmlPath + " to " + tsxPath);
}

extractAndConvert('public/Traffic_Monitoring_Dashboard.html', 'src/pages/Dashboard/index.tsx');
extractAndConvert('public/Video_Detail.html', 'src/pages/VideoDetail/index.tsx');
extractAndConvert('public/Plate_Search.html', 'src/pages/PlateSearch/index.tsx');

// Move and rename api.js
if (fs.existsSync('api.js')) {
  fs.renameSync('api.js', 'src/utils/api.ts');
  console.log("Moved api.js to src/utils/api.ts");
}
