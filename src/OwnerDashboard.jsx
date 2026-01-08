import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from './supabaseClient';

function OwnerDashboard() {
    const [owners, setOwners] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isAdmin, setIsAdmin] = useState(false);
    const navigate = useNavigate();

    const [showModal, setShowModal] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        owner_name: '',
        team_name: '',
        phone_number: '',
    });
    const [photo, setPhoto] = useState(null);
    const [photoPreview, setPhotoPreview] = useState(null);

    const [expandedOwners, setExpandedOwners] = useState(new Set());
    const [settings, setSettings] = useState({
        total_points: 1000,
        total_players: 15,
        base_bid: 20
    });

    useEffect(() => {
        fetchInitialData();
        checkAdminSession();
    }, []);

    const checkAdminSession = () => {
        const loggedIn = localStorage.getItem('isAdminLoggedIn') === 'true';
        setIsAdmin(loggedIn);
    };

    const fetchInitialData = async () => {
        await fetchSettings();
        await fetchOwners();
    };

    const fetchSettings = async () => {
        try {
            const { data, error } = await supabase
                .from('generic')
                .select('*')
                .limit(1)
                .single();
            if (error) throw error;

            if (data) setSettings(data);
        } catch (err) {
            console.error('Error settings:', err.message);
        }
    };

    const toggleOwner = (ownerId) => {
        setExpandedOwners(prev => {
            const next = new Set(prev);
            if (next.has(ownerId)) {
                next.delete(ownerId);
            } else {
                next.add(ownerId);
            }
            return next;
        });
    };

    const fetchOwners = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('owners')
                .select('*')
                .order('team_name', { ascending: true });

            if (error) throw error;
            setOwners(data || []);
        } catch (err) {
            console.error('Error fetching owners:', err.message);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handlePhotoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setPhoto(file);
            setPhotoPreview(URL.createObjectURL(file));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setSubmitting(true);
            let photoUrl = null;

            if (photo) {
                const fileExt = photo.name.split('.').pop();
                const fileName = `${Math.random()}.${fileExt}`;
                const { error: uploadError } = await supabase.storage
                    .from('photos')
                    .upload(fileName, photo);

                if (uploadError) throw uploadError;

                const { data: publicUrlData } = supabase.storage
                    .from('photos')
                    .getPublicUrl(fileName);
                photoUrl = publicUrlData.publicUrl;
            }

            const { error: insertError } = await supabase
                .from('owners')
                .insert([{
                    ...formData,
                    photo_url: photoUrl
                }]);

            if (insertError) throw insertError;

            // Success cleanup
            setShowModal(false);
            setFormData({ owner_name: '', team_name: '', phone_number: '' });
            setPhoto(null);
            setPhotoPreview(null);
            fetchOwners(); // Refresh list

        } catch (err) {
            alert('Error adding owner: ' + err.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="player-list-page">
            <button className="back-button" onClick={() => navigate('/')}>← Home</button>

            <div className="page-header">
                <div className="header-actions">
                    <button className="refresh-btn" onClick={fetchInitialData} title="Refresh Data">↻ Refresh</button>
                    {isAdmin && (
                        <button className="add-owner-btn" onClick={() => setShowModal(true)}>+ Add Owner</button>
                    )}
                </div>
                <h1 className="page-title">Owner Dashboard</h1>
                <p className="page-subtitle">Total Teams: {owners.length}</p>
            </div>

            {/* Modal Form */}
            {showModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <button className="close-modal" onClick={() => setShowModal(false)}>&times;</button>
                        <div className="player-list-page" style={{ padding: '30px', maxWidth: '450px', background: 'transparent', boxShadow: 'none', border: 'none' }}>
                            <h2 className="form-title" style={{ fontSize: '24px', marginBottom: '20px' }}>Add New Owner</h2>

                            <form onSubmit={handleSubmit}>
                                <div className="photo-upload-container">
                                    <label className="photo-preview-wrapper">
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handlePhotoChange}
                                            style={{ display: 'none' }}
                                        />
                                        {photoPreview ? (
                                            <img src={photoPreview} alt="Preview" />
                                        ) : (
                                            <div className="photo-placeholder">👤</div>
                                        )}
                                    </label>
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Owner Name</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        required
                                        value={formData.owner_name}
                                        onChange={(e) => setFormData({ ...formData, owner_name: e.target.value })}
                                        placeholder="Enter owner name"
                                    />
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Team Name</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        required
                                        value={formData.team_name}
                                        onChange={(e) => setFormData({ ...formData, team_name: e.target.value })}
                                        placeholder="Enter team name"
                                    />
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Phone Number</label>
                                    <input
                                        type="tel"
                                        className="form-input"
                                        required
                                        value={formData.phone_number}
                                        onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                                        placeholder="Enter phone number"
                                    />
                                </div>

                                <button type="submit" className="submit-button" disabled={submitting}>
                                    {submitting ? 'Registering...' : 'Add Owner'}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {loading ? (
                <div className="status-container">
                    <div className="loader"></div>
                    <p>Fetching team data...</p>
                </div>
            ) : error ? (
                <div className="status-container error">
                    <p>⚠️ Error: {error}</p>
                    <div className="error-hint" style={{ fontSize: '12px', opacity: 0.7, marginBottom: '1rem' }}>
                        Hint: Make sure the 'owners' table exists in your Supabase database.
                    </div>
                    <button onClick={fetchOwners} className="retry-btn">Retry</button>
                </div>
            ) : owners.length === 0 ? (
                <div className="status-container">
                    <p>No owners found. Add some data to the 'owners' table in Supabase.</p>
                </div>
            ) : (
                <div className="owner-grid">
                    {owners.map((owner) => (
                        <div key={owner.id} className="owner-card">
                            {/* Calculation Logic */}
                            {(() => {
                                const bought = owner.team?.length || 0;
                                const remainPlayers = settings.total_players - bought;
                                const pointsUsed = owner.team?.reduce((sum, p) => sum + (parseInt(p.points) || 0), 0) || 0;
                                const pointsRemain = settings.total_points - pointsUsed;
                                // Max Bid Formula: Points Remaining - (Players Remaining - 1) * Min Bid
                                const maxBid = remainPlayers > 0
                                    ? pointsRemain - (remainPlayers - 1) * settings.base_bid
                                    : 0;

                                return (
                                    <>
                                        <div className="owner-card-header">
                                            <div className="owner-photo-wrapper">
                                                {owner.photo_url ? (
                                                    <img src={owner.photo_url} alt={owner.owner_name} className="owner-photo" />
                                                ) : (
                                                    <div className="photo-placeholder">👤</div>
                                                )}
                                            </div>
                                            <div className="owner-basic-info">
                                                <h2 className="team-name">{owner.team_name}</h2>
                                                <p className="owner-name">Owner: {owner.owner_name}</p>
                                            </div>
                                        </div>

                                        <div className="owner-stats-grid">
                                            <div className="stat-item">
                                                <span className="stat-label">Bought</span>
                                                <span className="stat-value highlight">{bought}</span>
                                            </div>
                                            <div className="stat-item">
                                                <span className="stat-label">Remain</span>
                                                <span className="stat-value">{remainPlayers}</span>
                                            </div>
                                            <div className="stat-item">
                                                <span className="stat-label">Points</span>
                                                <span className="stat-value highlight">{pointsRemain}</span>
                                            </div>
                                            <div className="stat-item">
                                                <span className="stat-label">Max Bid</span>
                                                <span className="stat-value">{maxBid}</span>
                                            </div>
                                        </div>
                                    </>
                                );
                            })()}

                            <button
                                className="team-toggle-btn"
                                onClick={() => toggleOwner(owner.id)}
                            >
                                {expandedOwners.has(owner.id) ? '▲ Hide Team' : '▼ View Team'} ({owner.team?.length || 0} Players)
                            </button>

                            {expandedOwners.has(owner.id) && (
                                <div className="team-list">
                                    {owner.team && owner.team.length > 0 ? (
                                        owner.team.map((player, index) => (
                                            <div key={index} className="team-player-row">
                                                {player.photo_url ? (
                                                    <img src={player.photo_url} alt={player.name} className="team-player-photo-small" />
                                                ) : (
                                                    <div className="team-player-photo-small" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.1)', fontSize: '14px' }}>👤</div>
                                                )}
                                                <div className="team-player-info-small">
                                                    <span className="team-player-name-small">{player.name}</span>
                                                    <span className="team-player-points-small">{player.points} pts</span>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="no-players-text">No players purchased yet.</div>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default OwnerDashboard;
