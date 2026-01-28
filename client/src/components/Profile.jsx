import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import Header from "./Header";
import Footer from "./Footer";



const STUDENT_PROFILE_MESSAGES = {
  STUDENT_PROFILE_FETCHED: "Student profile loaded successfully",
  STUDENT_NOT_FOUND: "Student profile not found",
  INVALID_STUDENT_ID: "Invalid student selected",
  UNAUTHORIZED: "Session expired. Please login again",
  SERVER_ERROR: "Something went wrong. Please try again"
};

function Profile() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);

  // 🔔 Toast state (same pattern everywhere)
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [showToast, setShowToast] = useState(false);

  const toastShown = useRef(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axios.get(
          `http://localhost:5000/admin/studProfile/${id}`,
          {
            withCredentials:true
          }
        );

        if (!res.data.success) {
          setToastMessage(
            STUDENT_PROFILE_MESSAGES[res.data.code] ||
            STUDENT_PROFILE_MESSAGES.SERVER_ERROR
          );
          setToastType("danger");
          setShowToast(true);
          return;
        }

        setDetails(res.data.detail);

        if (!toastShown.current) {
          setToastMessage(STUDENT_PROFILE_MESSAGES.STUDENT_PROFILE_FETCHED);
          setToastType("success");
          setShowToast(true);
          toastShown.current = true;
        }

      } catch (err) {
        const status = err.response?.status;
        const code = err.response?.data?.code;

        setToastMessage(
          STUDENT_PROFILE_MESSAGES[code] ||
          STUDENT_PROFILE_MESSAGES.SERVER_ERROR
        );
        setToastType("danger");
        setShowToast(true);

        if (status === 401) {
          setTimeout(() => navigate("/adminLogin"), 1200);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [id, navigate]);

  const handleDownload = (studentId) => {
    navigate(`/downloadExcel/${studentId}`);
  };

  return (
    <>
      <Header />

      <div className="container mt-4">
        {loading ? (
          <p className="text-center">Loading student profile...</p>
        ) : details ? (
          <div className="card shadow mb-4">
            <h1 className="text-primary text-center mb-4">
              Student Details
            </h1>

            <div className="row g-0">
              <div className="col-md-4 text-center">
                <img
                  src={`http://localhost:5000/${details.profileImage}`}
                  alt={details.name}
                  className="img-fluid rounded-circle mt-4 mb-3"
                  style={{ maxWidth: "150px" }}
                />
                <h5 className="fw-bold">{details.name}</h5>
              </div>

              <div className="col-md-8">
                <ul className="list-group list-group-flush">
                  <li className="list-group-item">
                    <strong>Department:</strong> {details.dept}
                  </li>
                  <li className="list-group-item">
                    <strong>Year:</strong> {details.year}
                  </li>
                  <li className="list-group-item">
                    <strong>Section:</strong> {details.sec}
                  </li>
                  <li className="list-group-item">
                    <strong>Email:</strong> {details.email}
                  </li>
                  <li className="list-group-item">
                    <strong>Roll No:</strong> {details.rollno}
                  </li>
                  <li className="list-group-item">
                    <strong>Room No:</strong> {details.roomno}
                  </li>
                  <li className="list-group-item">
                    <strong>Warden Name:</strong> {details.wardenname}
                  </li>
                  <li className="list-group-item">
                    <strong>Leaves Per Month:</strong> {details.monthlyLeave}
                  </li>
                  <li className="list-group-item">
                    <strong>Leave Taken:</strong> {details.takenPerMonth}
                  </li>
                  <li className="list-group-item">
                    <strong>Remaining Leaves:</strong>{" "}
                    {details.monthlyLeave - details.takenPerMonth}
                  </li>
                  <li className="list-group-item">
                    <button
                      className="btn btn-success"
                      onClick={() => handleDownload(details.id)}
                    >
                      Download Excel
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-center">No student details found.</p>
        )}
      </div>

      {/* 🔔 Toast (SAME everywhere) */}
      <div className="position-fixed top-0 end-0 p-3" style={{ zIndex: 9999 }}>
        <div
          className={`toast text-white bg-${toastType} ${
            showToast ? "show" : "hide"
          }`}
        >
          <div className="d-flex">
            <div className="toast-body">{toastMessage}</div>
            <button
              className="btn-close btn-close-white me-2 m-auto"
              onClick={() => setShowToast(false)}
            />
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}

export default Profile;
