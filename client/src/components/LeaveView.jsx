import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import Layout from "./Layout";
import "bootstrap/dist/css/bootstrap.min.css";

axios.defaults.withCredentials = true;

const LEAVE_VIEW_MESSAGES = {
  LEAVE_DETAILS_FETCHED: "Leave details loaded successfully",
  LEAVE_ACCEPTED: "Leave approved successfully",
  LEAVE_REJECTED: "Leave rejected successfully",
  LEAVE_NOT_FOUND: "Leave record not found",
  STUDENT_NOT_FOUND: "Student not found",
  UNAUTHORIZED: "Session expired. Please login again",
  SERVER_ERROR: "Something went wrong. Please try again"
};

function LeaveView() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  // 🔔 Toast
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [showToast, setShowToast] = useState(false);

  const toastShown = useRef(false);

  // 🔹 Fetch leave details
  const fetchLeaveDetails = async () => {
    try {
      const res = await axios.get(
        `http://localhost:5000/admin/LeaveUpdate/${id}`
      );
      
      console.log(res.data.result)

      if (!res.data.success) {
        setToastMessage(
          LEAVE_VIEW_MESSAGES[res.data.code] ||
          LEAVE_VIEW_MESSAGES.SERVER_ERROR
        );
        setToastType("danger");
        setShowToast(true);
        return;
      }

      setResult(res.data.result);

      if (!toastShown.current) {
        setToastMessage(
          LEAVE_VIEW_MESSAGES[res.data.code] ||
          LEAVE_VIEW_MESSAGES.LEAVE_DETAILS_FETCHED
        );
        setToastType("success");
        setShowToast(true);
        toastShown.current = true;
      }

    } catch (err) {
      const status = err.response?.status;
      const code = err.response?.data?.code;

      setToastMessage(
        LEAVE_VIEW_MESSAGES[code] ||
        LEAVE_VIEW_MESSAGES.SERVER_ERROR
      );
      setToastType("danger");
      setShowToast(true);

      if (status === 401) {
        setTimeout(() => navigate("/adminLogin"), 1200);
      }
    }
  };

  useEffect(() => {
    fetchLeaveDetails();
  }, [id]);

  // 🔹 Accept leave
  const handleAccept = async (leaveId) => {
    setLoading(true);
    try {
      const res = await axios.put(
        `http://localhost:5000/admin/AcceptLeave/${leaveId}`
      );

      if (!res.data.success) {
        setToastMessage(
          LEAVE_VIEW_MESSAGES[res.data.code] ||
          LEAVE_VIEW_MESSAGES.SERVER_ERROR
        );
        setToastType("danger");
        setShowToast(true);
        return;
      }

      setToastMessage(LEAVE_VIEW_MESSAGES.LEAVE_ACCEPTED);
      setToastType("success");
      setShowToast(true);

      fetchLeaveDetails();

    } catch {
      setToastMessage(LEAVE_VIEW_MESSAGES.SERVER_ERROR);
      setToastType("danger");
      setShowToast(true);
    } finally {
      setLoading(false);
    }
  };

  // 🔹 Reject leave
  const handleReject = async (leaveId) => {
    setLoading(true);
    try {
      const res = await axios.put(
        `http://localhost:5000/admin/RejectLeave/${leaveId}`
      );

      if (!res.data.success) {
        setToastMessage(
          LEAVE_VIEW_MESSAGES[res.data.code] ||
          LEAVE_VIEW_MESSAGES.SERVER_ERROR
        );
        setToastType("danger");
        setShowToast(true);
        return;
      }

      setToastMessage(LEAVE_VIEW_MESSAGES.LEAVE_REJECTED);
      setToastType("success");
      setShowToast(true);

      fetchLeaveDetails();

    } catch {
      setToastMessage(LEAVE_VIEW_MESSAGES.SERVER_ERROR);
      setToastType("danger");
      setShowToast(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="container mt-4">

        {result ? (
          <div className="card shadow-lg mb-4">
            <div className="row g-0">

              {/* 👤 Student Profile */}
              <div className="col-md-4 text-center p-4 border-end">
                <img
                  src={`http://localhost:5000/${result.profileImage}`}
                  alt="Student"
                  className="img-fluid rounded-circle mb-3"
                  style={{ maxWidth: "160px" }}
                />
                <h5 className="fw-bold">{result.name}</h5>
                <p className="text-muted mb-1">{result.rollno}</p>
                <p className="text-muted">{result.email}</p>
              </div>

              {/* 📄 Details */}
              <div className="col-md-8">
                <ul className="list-group list-group-flush">

                  {/* Student Info */}
                  <li className="list-group-item">
                    <strong>Department:</strong> {result.dept}
                  </li>
                  <li className="list-group-item">
                    <strong>Year / Section:</strong> {result.year} / {result.section}
                  </li>
                  <li className="list-group-item">
                    <strong>Mobile:</strong> {result.mobile}
                  </li>
                  <li className="list-group-item">
                    <strong>Parent Mobile:</strong> {result.parentsMobile}
                  </li>
                  <li className="list-group-item">
                    <strong>Room No:</strong> {result.roomNo}
                  </li>
                  <li className="list-group-item">
                    <strong>Warden:</strong> {result.wardenName}
                  </li>

                  {/* Leave Info */}
                  <li className="list-group-item">
                    <strong>Leave Type:</strong>{" "}
                    {result.leaveDetails.leaveType}
                  </li>
                  <li className="list-group-item">
                    <strong>From:</strong>{" "}
                    {new Date(result.leaveDetails.from).toLocaleDateString()}
                  </li>
                  <li className="list-group-item">
                    <strong>To:</strong>{" "}
                    {new Date(result.leaveDetails.to).toLocaleDateString()}
                  </li>
                  <li className="list-group-item">
                    <strong>Applied Date:</strong>{" "}
                    {new Date(result.leaveDetails.appliedDate).toLocaleDateString()}
                  </li>
                  <li className="list-group-item">
                    <strong>No. of Days:</strong> {result.leaveDetails.days}
                  </li>
                  <li className="list-group-item">
                    <strong>Description:</strong>{" "}
                    {result.leaveDetails.description}
                  </li>

                  <li className="list-group-item">
                    <strong>Status:</strong>{" "}
                    <span
                      className={`fw-bold ${
                        result.leaveDetails.status === "Accepted"
                          ? "text-success"
                          : result.leaveDetails.status === "Rejected"
                          ? "text-danger"
                          : "text-warning"
                      }`}
                    >
                      {result.leaveDetails.status}
                    </span>
                  </li>

                  {/* Actions */}
                  {result.leaveDetails.status === "Pending" && (
                    <li className="list-group-item text-center">
                      <button
                        className="btn btn-success me-3"
                        disabled={loading}
                        onClick={() =>
                          handleAccept(result.leaveDetails.leaveId)
                        }
                      >
                        Accept
                      </button>
                      <button
                        className="btn btn-danger"
                        disabled={loading}
                        onClick={() =>
                          handleReject(result.leaveDetails.leaveId)
                        }
                      >
                        Reject
                      </button>
                    </li>
                  )}

                </ul>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-center">Loading leave details...</p>
        )}
      </div>

      {/* 🔔 Toast */}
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

    </Layout>
  );
}

export default LeaveView;
