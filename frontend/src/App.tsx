import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import VideoDetail from './pages/VideoDetail';
import PlateSearch from './pages/PlateSearch';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/video/:videoId" element={<VideoDetail />} />
        <Route path="/search" element={<PlateSearch />} />
      </Routes>
    </Router>
  );
}

export default App;