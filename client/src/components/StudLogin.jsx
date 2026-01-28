import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import Header from './Header';
import Footer from './Footer';


const LOGIN_MESSAGES = {
  LOGIN_SUCCESS: "You have logged in successfully",
  INVALID_CREDENTIALS: "Invalid email or password",
  SERVER_ERROR: "Something went wrong. Please try again"
};

function StudLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [showToast, setShowToast] = useState(false);
  const [toastType, setToastType] = useState('success'); 
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setShowToast(false);
    setLoading(true);

    try {
      const response = await axios.post(
        'http://localhost:5000/student/login',
        { email, password },
        { withCredentials: true }
      );

      if (response.data.success) {
        setToastMessage(LOGIN_MESSAGES[response.data.code]);
        setToastType('success');
        setShowToast(true);

    
        setTimeout(() => navigate('/profile'), 1000);
      }
    } catch (err) {
      const code = err.response?.data?.code;
      setToastMessage(LOGIN_MESSAGES[code] || "Login failed. Please try again.");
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
          <h2 className="text-center text-primary mb-4">Student Login</h2>
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label htmlFor="email" className="form-label">Email</label>
              <input
                type="email"
                id="email"
                className="form-control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
              />
            </div>
            <div className="mb-3">
              <label htmlFor="password" className="form-label">Password</label>
              <input
                type="password"
                id="password"
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary w-100"
              disabled={loading}
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>
        </div>
      </div>

      
      <div
        className="position-fixed top-0 end-0 p-3"
        style={{ zIndex: 9999 }}
      >
        <div
          className={`toast align-items-center text-white bg-${toastType} border-0 ${showToast ? 'show' : 'hide'}`}
          role="alert"
          aria-live="assertive"
          aria-atomic="true"
        >
          <div className="d-flex">
            <div className="toast-body">{toastMessage}</div>
            <button
              type="button"
              className="btn-close btn-close-white me-2 m-auto"
              data-bs-dismiss="toast"
              aria-label="Close"
              onClick={() => setShowToast(false)}
            ></button>
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}

export default StudLogin;
