import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import Header from './Header';
import Footer from './Footer';

// Map backend codes to user-friendly messages
const LEAVE_MESSAGES = {
  LEAVE_APPLIED: "Leave applied successfully",
  UNAUTHORIZED: "Unauthorized. Please log in again.",
  SERVER_ERROR: "Failed to apply leave. Please try again."
};

function AddLeave() {
  const [leavetype, setLeavetype] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [description, setDescription] = useState('');
  const [leaveDays, setLeaveDays] = useState(0);

  // Toast states
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success'); // success/danger
  const [showToast, setShowToast] = useState(false);

  const navigate = useNavigate();

  const calculateDays = (fromDate, toDate) => {
    const diffTime = new Date(toDate) - new Date(fromDate);
    return diffTime / (1000 * 3600 * 24) + 1;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!leavetype || !from || !to || !start || !end || !description) {
      setToastMessage("All fields are required.");
      setToastType("danger");
      setShowToast(true);
      return;
    }

    if (new Date(from) > new Date(to)) {
      setToastMessage('"From" date cannot be later than "To" date.');
      setToastType("danger");
      setShowToast(true);
      return;
    }

    const days = calculateDays(from, to);
    setLeaveDays(days);

    try {
      const response = await axios.post(
        'http://localhost:5000/student/addLeave',
        { leavetype, from, to, start, end, description, days },
        { withCredentials: true }
      );

      if (response.data.success) {
        setToastMessage(LEAVE_MESSAGES[response.data.code]);
        setToastType("success");
        setShowToast(true);

        setTimeout(() => navigate('/profile'), 1500); 
      }
    } catch (err) {
      const code = err.response?.data?.code;
      setToastMessage(LEAVE_MESSAGES[code] || "Failed to apply leave.");
      setToastType("danger");
      setShowToast(true);
    }
  };

  return (
    <>
      <Header />
      <div
        style={{ backgroundColor: '#f8f9fa', minHeight: '100vh' }}
        className="d-flex justify-content-center align-items-center"
      >
        <div className="card shadow p-4 w-100" style={{ maxWidth: '500px', borderRadius: '12px' }}>
          <h2 className="text-center text-primary mb-4">Apply for Leave</h2>
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label htmlFor="leavetype" className="form-label">Leave Type</label>
              <select
                id="leavetype"
                className="form-select"
                value={leavetype}
                onChange={(e) => setLeavetype(e.target.value)}
                required
              >
                <option value="">Select Leave Type</option>
                <option value="Casual Leave">Casual Leave</option>
                <option value="Sick Leave">Sick Leave</option>
                <option value="Outing">Outing</option>
              </select>
            </div>

            <div className="mb-3">
              <label htmlFor="from" className="form-label">From</label>
              <input
                type="date"
                id="from"
                className="form-control"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                required
              />
            </div>

            <div className="mb-3">
              <label htmlFor="to" className="form-label">To</label>
              <input
                type="date"
                id="to"
                className="form-control"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                required
              />
            </div>

            <div className="mb-3">
              <label htmlFor="start" className="form-label">Start Time</label>
              <input
                type="time"
                id="start"
                className="form-control"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                required
              />
            </div>

            <div className="mb-3">
              <label htmlFor="end" className="form-label">End Time</label>
              <input
                type="time"
                id="end"
                className="form-control"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                required
              />
            </div>

            <div className="mb-3">
              <label htmlFor="description" className="form-label">Description</label>
              <textarea
                id="description"
                className="form-control"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter reason for leave..."
                rows="4"
                required
              />
            </div>

            <button type="submit" className="btn btn-primary w-100">
              Submit
            </button>

            {leaveDays > 0 && (
              <div className="mt-3 text-center">
                <p><strong>Total Leave Days: {leaveDays}</strong></p>
              </div>
            )}
          </form>
        </div>
      </div>

      {/* Bootstrap Toast */}
      <div className="position-fixed top-0 end-0 p-3" style={{ zIndex: 9999 }}>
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
              aria-label="Close"
              onClick={() => setShowToast(false)}
            />
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}

export default AddLeave;
