import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from './supabaseClient';

function Auction() {
    const [availablePlayers, setAvailablePlayers] = useState([]);
    const [owners, setOwners] = useState([]);
    const [currentPlayer, setCurrentPlayer] = useState(null);
    const [selectedOwnerId, setSelectedOwnerId] = useState('');
    const [points, setPoints] = useState(0);
    const [loading, setLoading] = useState(true);
    const [transacting, setTransacting] = useState(false);
    const [unsoldPlayersCount, setUnsoldPlayersCount] = useState(0);
    const navigate = useNavigate();

    useEffect(() => {
        fetchInitialData();
    }, []);

    const fetchInitialData = async () => {
        try {
            setLoading(true);
            // Fetch available players
            const { data: players, error: playerError } = await supabase
                .from('registrations')
                .select('*')
                .eq('status', 'new');

            if (playerError) throw playerError;
            setAvailablePlayers(players || []);

            // Check for unsold players
            const { count, error: unsoldError } = await supabase
                .from('registrations')
                .select('*', { count: 'exact', head: true })
                .eq('status', 'unsold');

            if (unsoldError) throw unsoldError;
            setUnsoldPlayersCount(count || 0);

            // Fetch owners
            const { data: ownerData, error: ownerError } = await supabase
                .from('owners')
                .select('*')
                .order('team_name', { ascending: true });

            if (ownerError) throw ownerError;
            setOwners(ownerData || []);

        } catch (err) {
            console.error('Error fetching data:', err.message);
        } finally {
            setLoading(false);
        }
    };

    const resetUnsoldPlayers = async () => {
        try {
            setTransacting(true);
            const { error } = await supabase
                .from('registrations')
                .update({ status: 'new' })
                .eq('status', 'unsold');

            if (error) throw error;

            alert('All unsold players are now available for auction again!');
            await fetchInitialData();
        } catch (err) {
            alert('Error resetting players: ' + err.message);
        } finally {
            setTransacting(false);
        }
    };

    const pickRandomPlayer = () => {
        if (availablePlayers.length === 0) {
            alert('No available players left!');
            return;
        }
        const randomIndex = Math.floor(Math.random() * availablePlayers.length);
        setCurrentPlayer(availablePlayers[randomIndex]);
        setSelectedOwnerId('');
        setPoints(0);
    };

    const handleSold = async () => {
        if (!currentPlayer || !selectedOwnerId || points <= 0) {
            alert('Please select an owner and enter valid points.');
            return;
        }

        try {
            setTransacting(true);

            // 1. Update player status
            const { error: playerUpdateError } = await supabase
                .from('registrations')
                .update({ status: 'sold' })
                .eq('id', currentPlayer.id);

            if (playerUpdateError) throw playerUpdateError;

            // 2. Add player to owner's team
            const selectedOwner = owners.find(o => o.id === selectedOwnerId);
            const currentTeam = selectedOwner.team || [];
            const updatedTeam = [...currentTeam, {
                player_id: currentPlayer.id,
                name: currentPlayer.name,
                points: points,
                photo_url: currentPlayer.photo_url
            }];

            const { error: ownerUpdateError } = await supabase
                .from('owners')
                .update({ team: updatedTeam })
                .eq('id', selectedOwnerId);

            if (ownerUpdateError) throw ownerUpdateError;

            // Success
            alert('Player sold successfully!');
            setAvailablePlayers(prev => prev.filter(p => p.id !== currentPlayer.id));
            setCurrentPlayer(null);
            fetchInitialData(); // Refresh owners for updated team data

        } catch (err) {
            alert('Transaction failed: ' + err.message);
        } finally {
            setTransacting(false);
        }
    };

    const handleUnsold = async () => {
        if (!currentPlayer) return;

        try {
            setTransacting(true);
            const { error: playerStatusError } = await supabase
                .from('registrations')
                .update({ status: "unsold" })
                .eq('id', currentPlayer.id);

            if (playerStatusError) throw playerStatusError;

            alert('Player marked as unsold.');
            setAvailablePlayers(prev => prev.filter(p => p.id !== currentPlayer.id));
            setCurrentPlayer(null);
            fetchInitialData();

        } catch (err) {
            alert('Error updating status: ' + err.message);
        } finally {
            setTransacting(false);
        }
    };

    return (
        <div className="player-list-page">
            <button className="back-button" onClick={() => navigate('/')}>← Home</button>

            <div className="page-header">
                <h1 className="page-title">Auction Arena</h1>
                <p className="page-subtitle">Available Players: {availablePlayers.length}</p>
            </div>

            {loading ? (
                <div className="status-container">
                    <div className="loader"></div>
                    <p>Preparing the arena...</p>
                </div>
            ) : !currentPlayer ? (
                <div className="status-container">
                    {availablePlayers.length > 0 ? (
                        <>
                            <h2>Ready to pick a player?</h2>
                            <button className="submit-button" onClick={pickRandomPlayer} style={{ maxWidth: '200px' }}>
                                Pick Random Player
                            </button>
                        </>
                    ) : (
                        <>
                            <h2>No players available for auction!</h2>
                            {unsoldPlayersCount > 0 && (
                                <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                                    <p>{unsoldPlayersCount} players are currently marked as UNSOLD.</p>
                                    <button
                                        className="submit-button"
                                        onClick={resetUnsoldPlayers}
                                        disabled={transacting}
                                        style={{ maxWidth: '250px', background: 'var(--accent-gradient)' }}
                                    >
                                        {transacting ? 'Resetting...' : 'Reset Unsold Players'}
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            ) : (
                <div className="auction-container" style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '2rem' }}>

                    <div className="player-card" style={{ maxWidth: '400px', width: '100%', padding: '2rem' }}>
                        <div className="card-photo-wrapper" style={{ width: '150px', height: '150px' }}>
                            {currentPlayer.photo_url ? (
                                <img src={currentPlayer.photo_url} alt={currentPlayer.name} className="player-photo" />
                            ) : (
                                <div className="photo-placeholder" style={{ fontSize: '60px' }}>👤</div>
                            )}
                        </div>
                        <div className="card-info" style={{ marginTop: '1rem' }}>
                            <h2 className="player-name" style={{ fontSize: '28px' }}>{currentPlayer.name}</h2>
                            <div className="info-item">
                                <span className="info-label">Main Skill</span>
                                <span className="info-value" style={{ fontSize: '18px' }}>{currentPlayer.skill}</span>
                            </div>
                        </div>
                    </div>

                    <div className="auction-controls player-list-page" style={{ maxWidth: '500px', padding: '2rem', gap: '1.5rem' }}>
                        <div className="form-group" style={{ textLeft: 'left' }}>
                            <label className="form-label">Select Owner</label>
                            <select
                                className="form-input"
                                value={selectedOwnerId}
                                onChange={(e) => setSelectedOwnerId(e.target.value)}
                            >
                                <option value="">-- Choose Owner --</option>
                                {owners.map(owner => (
                                    <option key={owner.id} value={owner.id}>
                                        {owner.team_name} ({owner.owner_name})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Sale Points</label>
                            <input
                                type="text"
                                className="form-input"
                                value={points}
                                onChange={(e) => setPoints(parseInt(e.target.value) || 0)}
                                placeholder="Enter points"
                            />
                        </div>

                        <div className="action-buttons" style={{ display: 'flex', gap: '1rem', width: '100%' }}>
                            <button
                                className="submit-button"
                                onClick={handleSold}
                                disabled={transacting}
                                style={{ flex: 1, background: '#00ff88', color: '#1e1e4a' }}
                            >
                                {transacting ? 'Processing...' : 'SOLD'}
                            </button>
                            <button
                                className="submit-button"
                                onClick={handleUnsold}
                                disabled={transacting}
                                style={{ flex: 1, background: '#ff4444' }}
                            >
                                UNSOLD
                            </button>
                        </div>

                        <button
                            className="nav-btn secondary-btn"
                            onClick={() => setCurrentPlayer(null)}
                            style={{ marginTop: '1rem' }}
                        >
                            Skip / Cancel
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Auction;
