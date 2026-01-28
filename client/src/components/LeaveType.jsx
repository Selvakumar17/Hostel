import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import Layout from "./Layout";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";

axios.defaults.withCredentials = true;

const LEAVE_TYPE_MESSAGES = {
  LEAVE_TYPE_FETCHED: "Leave details loaded successfully",
  NO_LEAVES_FOUND: "No leaves found for selected type",
  NO_STUDENTS_FOUND: "No students assigned to you",
  ADMIN_NOT_FOUND: "You are not authorized",
  UNAUTHORIZED: "Session expired. Please login again",
  SERVER_ERROR: "Something went wrong. Please try again"
};


function LeaveType() {
  const navigate = useNavigate();
  const { type } = useParams();

  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);

  // 🔔 Toast state (SAME PATTERN)
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [showToast, setShowToast] = useState(false);

  const toastShown = useRef(false);

  const handleView = (id) => {
    navigate(`/LeaveView/${id}`);
  };

  // 🔹 Fetch leaves
  const fetchLeaves = async () => {
    try {
      setLoading(true);

      const res = await axios.get(
        "http://localhost:5000/admin/LeaveType",
        {
          headers: { type }
        }
      );

      if (!res.data.success) {
        setToastMessage(
          LEAVE_TYPE_MESSAGES[res.data.code] ||
          LEAVE_TYPE_MESSAGES.SERVER_ERROR
        );
        setToastType("danger");
        setShowToast(true);
        setLeaves([]);
        return;
      }

      setLeaves(res.data.filteredLeaves || []);

      if (!toastShown.current) {
        setToastMessage(
          LEAVE_TYPE_MESSAGES[res.data.code] ||
          LEAVE_TYPE_MESSAGES.LEAVE_TYPE_FETCHED
        );
        setToastType("success");
        setShowToast(true);
        toastShown.current = true;
      }

    } catch (err) {
      const status = err.response?.status;
      const code = err.response?.data?.code;

      setToastMessage(
        LEAVE_TYPE_MESSAGES[code] ||
        LEAVE_TYPE_MESSAGES.SERVER_ERROR
      );
      setToastType("danger");
      setShowToast(true);

      if (status === 401) {
        setTimeout(() => navigate("/adminLogin"), 1200);
      }

      setLeaves([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, [type]);

  const formatDate = (date) => {
    if (!date) return "-";
    const d = new Date(date);
    return isNaN(d)
      ? "-"
      : d.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric"
        });
  };

  return (
    <Layout>
      <div className="container mt-5">
        <h2 className="text-center text-primary fw-bold mb-4">
          {type
            ? `${type.charAt(0).toUpperCase() + type.slice(1)} Leaves`
            : "Leave Details"}
        </h2>

        {loading ? (
          <div className="text-center my-5">
            <div className="spinner-border text-primary" />
            <p className="mt-2 fw-bold text-primary">
              Loading leave details...
            </p>
          </div>
        ) : leaves.length > 0 ? (
          <div className="table-responsive shadow-sm rounded">
            <table className="table table-striped table-hover text-center">
              <thead className="table-primary">
                <tr>
                  <th>#</th>
                  <th>Student</th>
                  <th>Roll No</th>
                  <th>Type</th>
                  <th>From</th>
                  <th>To</th>
                  <th>Days</th>
                  <th>Applied On</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {leaves.map((leave, index) => (
                  <tr key={leave.leaveId}>
                    <td>{index + 1}</td>
                    <td className="text-start">
                      <div className="d-flex align-items-center justify-content-center">
                        {leave.profileImage && (
                          <img
                            src={`http://localhost:5000/${leave.profileImage}`}
                            alt="Profile"
                            className="rounded-circle me-2"
                            style={{
                              width: "40px",
                              height: "40px",
                              objectFit: "cover"
                            }}
                          />
                        )}
                        <span>{leave.name}</span>
                      </div>
                    </td>
                    <td>{leave.rollno}</td>
                    <td>{leave.leaveType}</td>
                    <td>{formatDate(leave.leaveFrom)}</td>
                    <td>{formatDate(leave.leaveTo)}</td>
                    <td>{leave.leaveDays}</td>
                    <td>{formatDate(leave.appliedDate)}</td>
                    <td
                      className={
                        leave.leaveStatus === "Approved"
                          ? "text-success fw-bold"
                          : leave.leaveStatus === "Rejected"
                          ? "text-danger fw-bold"
                          : "text-warning fw-bold"
                      }
                    >
                      {leave.leaveStatus}
                    </td>
                    <td>
                      <button
                        onClick={() => handleView(leave.leaveId)}
                        className="btn btn-info btn-sm"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-center text-muted fw-bold">
            No leave records found.
          </p>
        )}
      </div>

      {/* 🔔 Toast (SAME STRUCTURE) */}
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

export default LeaveType;
