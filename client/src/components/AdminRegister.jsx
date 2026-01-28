import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import Header from './Header';
import Footer from './Footer';

const REGISTER_MESSAGES = {
  REGISTER_SUCCESS: "Admin registered successfully",
  EMAIL_EXISTS: "Email already exists",
  USERNAME_EXISTS: "Username already exists",
  SERVER_ERROR: "Something went wrong. Please try again"
};

function AdminRegister() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [profileImage, setProfileImage] = useState(null);
  const [loading, setLoading] = useState(false);

  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');
  const [showToast, setShowToast] = useState(false);

  const navigate = useNavigate();

  const handleFileChange = (e) => {
    setProfileImage(e.target.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setShowToast(false);
    setLoading(true);

    const formData = new FormData();
    formData.append('username', username);
    formData.append('email', email);
    formData.append('password', password);

    if (profileImage) {
      formData.append('profileImage', profileImage);
    }

    try {
      const response = await axios.post(
        'http://localhost:5000/admin/Register',
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );

      if (response.data.success) {
        setToastMessage(REGISTER_MESSAGES[response.data.code]);
        setToastType('success');
        setShowToast(true);

        // redirect after success
        setTimeout(() => navigate('/adminLogin'), 1200);
      }

    } catch (err) {
      const code = err.response?.data?.code;
      setToastMessage(
        REGISTER_MESSAGES[code] || "Registration failed. Please try again."
      );
      setToastType('danger');
      setShowToast(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Header />

      <div
        style={{ backgroundColor: '#f8f9fa', minHeight: '100vh' }}
        className="d-flex justify-content-center align-items-center"
      >
        <div
          className="card shadow p-4 w-100"
          style={{ maxWidth: '400px', borderRadius: '12px' }}
        >
          <h2 className="text-center text-primary mb-4">Admin Registration</h2>

          <form onSubmit={handleSubmit} encType="multipart/form-data">
            <div className="mb-3">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>


            <div className="mb-3">
              <label className="form-label">Username</label>
              <input
                type="text"
                className="form-control"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>


            <div className="mb-3">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="mb-3">
              <label className="form-label">Profile Image</label>
              <input
                type="file"
                className="form-control"
                accept="image/*"
                onChange={handleFileChange}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary w-100"
              disabled={loading}
            >
              {loading ? 'Registering...' : 'Register'}
            </button>
          </form>
        </div>
      </div>

      {/* 🔔 Toast */}
      <div className="position-fixed top-0 end-0 p-3" style={{ zIndex: 9999 }}>
        <div
          className={`toast align-items-center text-white bg-${toastType} border-0 ${
            showToast ? 'show' : 'hide'
          }`}
          role="alert"
        >
          <div className="d-flex">
            <div className="toast-body">{toastMessage}</div>
            <button
              type="button"
              className="btn-close btn-close-white me-2 m-auto"
              onClick={() => setShowToast(false)}
            ></button>
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}

export default AdminRegister;
