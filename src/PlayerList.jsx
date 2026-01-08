import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from './supabaseClient';

function PlayerList() {
    const [players, setPlayers] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        fetchPlayers();
    }, []);

    const fetchPlayers = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('registrations')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setPlayers(data || []);
        } catch (err) {
            console.error('Error fetching players:', err.message);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const filteredPlayers = players.filter(player =>
        player.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="player-list-page">
            <button className="back-button" onClick={() => navigate('/')}>← Home</button>
            <div className="page-header">
                <h1 className="page-title">Registered Players</h1>
                <p className="page-subtitle">Total Players: {players.length}</p>

                <div className="search-container">
                    <input
                        type="text"
                        placeholder="Search players by name..."
                        className="search-input"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    {searchTerm && (
                        <button className="clear-search" onClick={() => setSearchTerm('')}>×</button>
                    )}
                </div>
            </div>

            {loading ? (
                <div className="status-container">
                    <div className="loader"></div>
                    <p>Fetching players...</p>
                </div>
            ) : error ? (
                <div className="status-container error">
                    <p>⚠️ Error: {error}</p>
                    <button onClick={fetchPlayers} className="retry-btn">Retry</button>
                </div>
            ) : players.length === 0 ? (
                <div className="status-container">
                    <p>No players registered yet.</p>
                    <button onClick={() => navigate('/register')} className="nav-btn primary-btn" style={{ maxWidth: '200px', marginTop: '1rem' }}>
                        Register Now
                    </button>
                </div>
            ) : filteredPlayers.length === 0 ? (
                <div className="status-container">
                    <p>No players found matching "{searchTerm}"</p>
                    <button onClick={() => setSearchTerm('')} className="retry-btn">Clear Search</button>
                </div>
            ) : (
                <div className="player-grid">
                    {filteredPlayers.map((player) => (
                        <div key={player.id} className="player-card" style={{ position: 'relative' }}>
                            <div className={`status-indicator ${player.status || 'new'}`} />
                            <div className="card-photo-wrapper">
                                {player.photo_url ? (
                                    <img src={player.photo_url} alt={player.name} className="player-photo" />
                                ) : (
                                    <div className="photo-placeholder">🏏</div>
                                )}
                            </div>
                            <div className="card-info">
                                <h3 className="player-name">{player.name}</h3>
                                <div className="info-item">

                                    <span className="info-value">{player.skill}</span>
                                </div>
                                <div className="info-item">

                                    <a href={`tel:${player.phone_number}`} className="info-value phone-link">
                                        {player.phone_number}
                                    </a>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default PlayerList;
