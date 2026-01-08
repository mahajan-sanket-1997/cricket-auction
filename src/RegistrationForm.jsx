import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from './supabaseClient';

function RegistrationForm() {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        name: '',
        photo: null,
        skill: '',
        phoneNumber: ''
    });

    const [photoPreview, setPhotoPreview] = useState(null);
    const [submitted, setSubmitted] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));

        if (errors[name]) {
            setErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const handlePhotoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (!file.type.startsWith('image/')) {
                setErrors(prev => ({
                    ...prev,
                    photo: 'Please select a valid image file'
                }));
                return;
            }
            if (file.size > 2 * 1024 * 1024) {
                setErrors(prev => ({
                    ...prev,
                    photo: 'Image size should be less than 2MB'
                }));
                return;
            }
            setFormData(prev => ({
                ...prev,
                photo: file
            }));
            const reader = new FileReader();
            reader.onloadend = () => {
                setPhotoPreview(reader.result);
            };
            reader.readAsDataURL(file);
            if (errors.photo) {
                setErrors(prev => ({
                    ...prev,
                    photo: ''
                }));
            }
        }
    };

    const validateForm = () => {
        const newErrors = {};
        if (!formData.name.trim()) {
            newErrors.name = 'Name is required';
        } else if (formData.name.trim().length < 2) {
            newErrors.name = 'Name must be at least 2 characters';
        }
        if (!formData.photo) {
            newErrors.photo = 'Photo is required';
        }
        if (!formData.skill.trim()) {
            newErrors.skill = 'Skills are required';
        }
        if (!formData.phoneNumber.trim()) {
            newErrors.phoneNumber = 'Phone number is required';
        } else if (!/^\d{10}$/.test(formData.phoneNumber.replace(/[-\s]/g, ''))) {
            newErrors.phoneNumber = 'Please enter a valid 10-digit phone number';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (validateForm()) {
            setLoading(true);
            setErrors({});
            try {
                const file = formData.photo;
                const fileExt = file.name.split('.').pop();
                const fileName = `${Math.random()}.${fileExt}`;
                const filePath = `${fileName}`;

                let { error: uploadError } = await supabase.storage
                    .from('photos')
                    .upload(filePath, file);

                if (uploadError) throw uploadError;

                const { data: { publicUrl } } = supabase.storage
                    .from('photos')
                    .getPublicUrl(filePath);

                const { error: insertError } = await supabase
                    .from('registrations')
                    .insert([
                        {
                            name: formData.name,
                            skill: formData.skill,
                            phone_number: formData.phoneNumber,
                            photo_url: publicUrl,
                            status: "new"
                        }
                    ]);

                if (insertError) throw insertError;

                setSubmitted(true);
                setTimeout(() => {
                    setFormData({
                        name: '',
                        photo: null,
                        skill: '',
                        phoneNumber: ''
                    });
                    setPhotoPreview(null);
                    setSubmitted(false);
                    setLoading(false);
                    navigate('/');
                }, 2000);
            } catch (error) {
                console.error('Error sharing registration:', error.message);
                setErrors({ submit: error.message || 'Failed to submit registration.' });
                setLoading(false);
            }
        }
    };

    return (
        <div className="player-list-page">
            <button className="back-button" onClick={() => navigate('/')}>← Home</button>
            <h1 className="form-title">Player<br />Registration</h1>

            <form onSubmit={handleSubmit}>
                <div className="photo-upload-container">
                    <label htmlFor="photo" className="photo-preview-wrapper">
                        {photoPreview ? (
                            <img src={photoPreview} alt="Profile preview" />
                        ) : (
                            <div className="photo-placeholder">+Upload Image</div>
                        )}
                        <input
                            type="file"
                            id="photo"
                            name="photo"
                            accept="image/*"
                            onChange={handlePhotoChange}
                            style={{ display: 'none' }}
                        />
                    </label>
                </div>
                {errors.photo && <div className="error-message" style={{ textAlign: 'center' }}>{errors.photo}</div>}

                <div className="form-group">
                    <label htmlFor="name" className="form-label">Full Name</label>
                    <input
                        type="text"
                        id="name"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        className="form-input"
                        placeholder="Enter your name"
                    />
                    {errors.name && <div className="error-message">{errors.name}</div>}
                </div>

                <div className="form-group">
                    <label htmlFor="skill" className="form-label">Skills</label>
                    <input
                        type="text"
                        id="skill"
                        name="skill"
                        value={formData.skill}
                        onChange={handleInputChange}
                        className="form-input"
                        placeholder="e.g. Batting, Bowling"
                    />
                    {errors.skill && <div className="error-message">{errors.skill}</div>}
                </div>

                <div className="form-group">
                    <label htmlFor="phoneNumber" className="form-label">Mobile Number</label>
                    <input
                        type="tel"
                        id="phoneNumber"
                        name="phoneNumber"
                        value={formData.phoneNumber}
                        onChange={handleInputChange}
                        className="form-input"
                        placeholder="Enter mobile number"
                    />
                    {errors.phoneNumber && <div className="error-message">{errors.phoneNumber}</div>}
                </div>

                <button type="submit" className="submit-button" disabled={loading}>
                    {loading ? 'Processing...' : 'Register Player'}
                </button>
            </form>

            {errors.submit && (
                <div className="error-message" style={{ marginTop: 'var(--spacing-md)', textAlign: 'center' }}>
                    ⚠️ {errors.submit}
                </div>
            )}

            {submitted && (
                <div className="success-message">
                    ✓ Player registered successfully!
                </div>
            )}
        </div>
    );
}

export default RegistrationForm;
