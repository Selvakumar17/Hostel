import React, { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSignOutAlt,
  faUsers,
  faClock,
  faTimesCircle,
  faCheckCircle
} from "@fortawesome/free-solid-svg-icons";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import Header from "./Header";
import Footer from "./Footer";
import axios from "axios";
import { useNavigate } from "react-router-dom";

axios.defaults.withCredentials = true;

const DASHBOARD_MESSAGES = {
  PROFILE_FETCHED: "Profile loaded successfully",
  UNAUTHORIZED: "Session expired. Please login again",
  ADMIN_NOT_FOUND: "You are not authorized",
  SERVER_ERROR: "Something went wrong. Please try again"
};


const LOGOUT_MESSAGES = {
  LOGOUT_SUCCESS: "Logged out successfully",
  UNAUTHORIZED: "Session already expired",
  SERVER_ERROR: "Something went wrong. Please try again"
};


function DashBoard() {
  const [admin, setAdmin] = useState(null);
  const navigate = useNavigate();

  // 🔔 Toast state (same pattern)
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [showToast, setShowToast] = useState(false);

  // 🔹 Fetch admin profile
  const fetchProfile = async () => {
    try {
      const res = await axios.get(
        "http://localhost:5000/admin/profileDetail"
      );

      if (!res.data.success) {
        setToastMessage(
          DASHBOARD_MESSAGES[res.data.code] ||
          DASHBOARD_MESSAGES.SERVER_ERROR
        );
        setToastType("danger");
        setShowToast(true);
        return;
      }

      setAdmin(res.data.admin);

      setToastMessage(DASHBOARD_MESSAGES.PROFILE_FETCHED);
      setToastType("success");
      setShowToast(true);

    } catch (err) {
      const status = err.response?.status;
      const code = err.response?.data?.code;

      setToastMessage(
        DASHBOARD_MESSAGES[code] ||
        DASHBOARD_MESSAGES.SERVER_ERROR
      );
      setToastType("danger");
      setShowToast(true);

      if (status === 401) {
        setTimeout(() => navigate("/adminLogin"), 1200);
      }
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleLogout = async () => {
  try {
    const res = await axios.post("http://localhost:5000/admin/logout");

    if (res.data.success) {
      setToastMessage(LOGOUT_MESSAGES[res.data.code]);
      setToastType("success");
      setShowToast(true);

      setTimeout(() => navigate("/adminLogin"), 1000);
    }

  } catch (err) {
    const code = err.response?.data?.code;

    setToastMessage(
      LOGOUT_MESSAGES[code] || LOGOUT_MESSAGES.SERVER_ERROR
    );
    setToastType("danger");
    setShowToast(true);
  }
  };


  return (
    <>
      <Header />

      <div className="container py-5">
        {admin ? (
          <>
            <img
              src={`http://localhost:5000/${admin.profileImage}`}
              className="img-fluid mx-auto d-block rounded-circle shadow"
              alt="Profile"
              width={200}
              height={200}
            />
            <h1 className="text-center my-3">
              Welcome, {admin.username}
            </h1>
          </>
        ) : (
          <p className="text-center">Loading profile...</p>
        )}

        <h2 className="text-center mb-4">Dashboard Overview</h2>

        <div className="row g-4 justify-content-center">
          <div className="col-md-6 col-lg-3">
            <div className="card text-center shadow-sm">
              <div className="card-body">
                <FontAwesomeIcon icon={faUsers} className="text-primary fs-1 mb-3" />
                <h5>
                  <a href="/allStudents" className="text-decoration-none text-dark">
                    All Students
                  </a>
                </h5>
              </div>
            </div>
          </div>

          <div className="col-md-6 col-lg-3">
            <div className="card text-center shadow-sm">
              <div className="card-body">
                <FontAwesomeIcon icon={faUsers} className="text-success fs-1 mb-3" />
                <h5>
                  <a href="/addStudent" className="text-decoration-none text-dark">
                    Add Students
                  </a>
                </h5>
              </div>
            </div>
          </div>

          <div className="col-md-6 col-lg-3">
            <div className="card text-center shadow-sm">
              <div className="card-body">
                <FontAwesomeIcon icon={faSignOutAlt} className="text-primary fs-1 mb-3" />
                <h5>
                  <button
                    onClick={handleLogout}
                    className="btn btn-link text-dark text-decoration-none"
                  >
                    Log Out
                  </button>
                </h5>
              </div>
            </div>
          </div>
        </div>

        {/* Leave Section */}
        <h2 className="text-center mt-5 mb-4">Leave Details</h2>

        <div className="row g-4">
          {[
            { label: "Pending Leaves", icon: faClock, color: "warning", path: "/LeaveType/Pending" },
            { label: "Rejected Leaves", icon: faTimesCircle, color: "danger", path: "/LeaveType/Rejected" },
            { label: "Accepted Leaves", icon: faCheckCircle, color: "success", path: "/LeaveType/Accepted" }
          ].map((item) => (
            <div className="col-md-4" key={item.label}>
              <a href={item.path} className="text-decoration-none">
                <div className="card text-center shadow-sm">
                  <div className="card-body">
                    <FontAwesomeIcon
                      icon={item.icon}
                      className={`text-${item.color} fs-1 mb-3`}
                    />
                    <h5 className="text-dark">{item.label}</h5>
                  </div>
                </div>
              </a>
            </div>
          ))}
        </div>
      </div>

      {/* 🔔 Toast (same as AllStudents & AddStudent) */}
      <div className="position-fixed top-0 end-0 p-3" style={{ zIndex: 9999 }}>
        <div className={`toast text-white bg-${toastType} ${showToast ? "show" : "hide"}`}>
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

export default DashBoard;
