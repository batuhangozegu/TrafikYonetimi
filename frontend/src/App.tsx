import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ErrorBoundary } from './ErrorBoundary';
import Dashboard from './pages/Dashboard';
import VideoDetail from './pages/VideoDetail';

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/video/:videoId" element={<VideoDetail />} />
        </Routes>
      </Router>
    </ErrorBoundary>
  );
}

export default App;