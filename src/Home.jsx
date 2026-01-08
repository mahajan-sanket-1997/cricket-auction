import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';

function Home() {
    const navigate = useNavigate();
    const [generic, setgeneric] = useState({
        "total_points": "",
        "total_players": "",
        "base_bid": "",
        "league_name": "",
        "description": "",
        "leagueimage": ""
    });

    const fetchSettings = async () => {
        try {
            const { data, error } = await supabase
                .from('generic')
                .select('*')
                .limit(1)
                .single();
            if (error) throw error;

            if (data) {
                console.log(data);
                setgeneric(data);
                console.log(generic);
            }
        } catch (err) {
            console.error('Error settings:', err.message);
        }
    };
    const [isAdmin, setIsAdmin] = useState(false);

    useEffect(() => {
        fetchSettings();
        checkAdminSession();
    }, []);

    const checkAdminSession = () => {
        const loggedIn = localStorage.getItem('isAdminLoggedIn') === 'true';
        setIsAdmin(loggedIn);
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        localStorage.removeItem('isAdminLoggedIn');
        setIsAdmin(false);
    };
    return (
        <div className="home-container">
            <div className="form-header" style={{ width: '100%', display: 'flex', justifyContent: 'flex-end', marginBottom: '-20px' }}>
                {isAdmin ? (
                    <span className="logout-link" onClick={handleLogout}>Admin Logout</span>
                ) : (
                    <button className="admin-badge" style={{ border: 'none', cursor: 'pointer' }} onClick={() => navigate('/login')}>
                        Admin Login
                    </button>
                )}
            </div>
            <div className="hero-section">
                <div className="logo-wrapper">
                    <img
                        src={generic.leagueimage}
                        alt="Tournament Logo"
                        className="hero-logo"

                    />
                </div>
                <h1 className="tournament-title">{generic.league_name}</h1>
                <p className="tournament-details">
                    {generic.description}
                </p>
            </div>

            <div className="nav-buttons">
                <button
                    className="nav-btn primary-btn"
                    onClick={() => navigate('/register')}
                >
                    Registration as Player
                </button>

                <button
                    className="nav-btn secondary-btn"
                    onClick={() => navigate('/dashboard')}
                >
                    Owner Dashboard
                </button>

                {isAdmin && (
                    <button
                        className="nav-btn primary-btn"
                        onClick={() => navigate('/auction')}
                    >
                        Go to Auction
                    </button>
                )}
                <button
                    className="nav-btn secondary-btn"
                    onClick={() => navigate('/players')}
                >
                    View All Players
                </button>
            </div>
        </div>
    );
}

export default Home;
