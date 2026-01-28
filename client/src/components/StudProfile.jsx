import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import Header from "./Header";
import Footer from "./Footer";


const MESSAGES = {
  UNAUTHORIZED: "Unauthorized access. Please log in again.",
  FETCH_ERROR: "Failed to fetch student profile. Please try again.",
  LOGOUT_SUCCESS: "Logged out successfully",
  LOGOUT_ERROR: "Logout failed. Please try again."
};

function StudProfile() {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState("");
  const [showToast, setShowToast] = useState(false);
  const [toastType, setToastType] = useState("success"); 
  const navigate = useNavigate();


  useEffect(() => {
    const fetchStudent = async () => {
      try {
        const response = await axios.get(
          "http://localhost:5000/student/studprofile",
          { withCredentials: true }
        );

        setStudent(response.data.student);
      } catch (err) {
        const code =
          err.response?.status === 401 ? "UNAUTHORIZED" : "FETCH_ERROR";
        setToastMessage(MESSAGES[code]);
        setToastType("danger");
        setShowToast(true);

        if (err.response?.status === 401) {
          setTimeout(() => navigate("/StudLogin"), 1500);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchStudent();
  }, [navigate]);

  
  const handleLogout = async () => {
    try {
      const response = await axios.post(
        "http://localhost:5000/student/logout",
        {},
        { withCredentials: true }
      );

      if (response.data.success) {
        setToastMessage(MESSAGES.LOGOUT_SUCCESS);
        setToastType("success");
        setShowToast(true);

        setTimeout(() => navigate("/StudLogin"), 1000);
      }
    } catch (err) {
      setToastMessage(MESSAGES.LOGOUT_ERROR);
      setToastType("danger");
      setShowToast(true);
    }
  };

  return (
    <>
      <Header />

      <div className="container mt-4">
        <h1 className="text-center mb-4 text-primary">Student Details</h1>

        <div className="card shadow mb-4">
          {loading && <div className="text-center py-4">Loading...</div>}

          {student && (
            <div className="row g-0">
              <div className="col-md-4 text-center">
                <img
                  src={
                    student.profileImage
                      ? `http://localhost:5000/${student.profileImage}`
                      : "/default.jpg"
                  }
                  alt="profile"
                  className="img-fluid rounded-circle mt-5 mb-3"
                  style={{ maxWidth: "150px" }}
                />
                <h5 className="fw-bold">{student.name}</h5>
              </div>

              <div className="col-md-8">
                <ul className="list-group list-group-flush">
                  <li className="list-group-item"><strong>Dept:</strong> {student.dept}</li>
                  <li className="list-group-item">
                    <strong>Year:</strong> {student.year} | <strong>Sec:</strong> {student.sec}
                  </li>
                  <li className="list-group-item"><strong>Email:</strong> {student.email}</li>
                  <li className="list-group-item"><strong>Roll No:</strong> {student.rollno}</li>
                  <li className="list-group-item"><strong>Room:</strong> {student.roomno}</li>
                  <li className="list-group-item"><strong>Warden:</strong> {student.wardenname}</li>
                  <li className="list-group-item"><strong>Leaves Per Month:</strong> {student.monthlyLeave}</li>
                  <li className="list-group-item"><strong>Leave Taken:</strong> {student.takenPerMonth}</li>
                  <li className="list-group-item">
                    <strong>Remaining Leaves:</strong> {student.monthlyLeave - student.takenPerMonth}
                  </li>

                  <li className="list-group-item text-center">
                    <Link className="btn btn-primary mx-2" to="/addLeave">Add Leave</Link>
                    <button className="btn btn-danger mx-2" onClick={handleLogout}>
                      Log Out
                    </button>
                    <Link className="btn btn-primary mx-2" to={`/Myleave/${student.id}`}>
                      My Leaves
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>

      
      <div className="position-fixed top-0 end-0 p-3" style={{ zIndex: 9999 }}>
        <div
          className={`toast align-items-center text-white bg-${toastType} border-0 ${showToast ? "show" : "hide"}`}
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
            ></button>
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}

export default StudProfile;
