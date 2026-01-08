import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './Home';
import RegistrationForm from './RegistrationForm';
import PlayerList from './PlayerList';
import OwnerDashboard from './OwnerDashboard';
import Auction from './Auction';
import Login from './Login';
import './App.css';

function App() {
  return (
    <Router>
      <div className="app-main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/register" element={<RegistrationForm />} />
          <Route path="/players" element={<PlayerList />} />
          <Route path="/dashboard" element={<OwnerDashboard />} />
          <Route path="/auction" element={<Auction />} />
          <Route path="/login" element={<Login />} />
          {/* Add more routes here as needed */}
        </Routes>
      </div>
    </Router>
  );
}

export default App;
