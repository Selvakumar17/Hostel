import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import Layout from "./Layout";



const LEAVE_MESSAGES = {
  LEAVES_FETCHED: "Student leave details loaded successfully",
  STUDENT_NOT_FOUND: "Student profile not found",
  INVALID_STUDENT_ID: "Invalid student selected",
  INVALID_LEAVE_ID: "Invalid leave selected",
  LEAVE_NOT_FOUND: "Leave record not found",
  UNAUTHORIZED: "Session expired. Please login again",
  SERVER_ERROR: "Something went wrong. Please try again",
  LEAVE_DELETED: "Leave deleted successfully"
};


function Leaves() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [leaves, setLeaves] = useState([]);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  // 🔔 Toast state (SAME STANDARD)
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [showToast, setShowToast] = useState(false);

  const toastShown = useRef(false);

  /* ---------------- FETCH LEAVES ---------------- */
  useEffect(() => {
    const fetchLeaves = async () => {
      try {
        const res = await axios.get(
          `http://localhost:5000/admin/studLeaves/${id}`,
          {
            withCredentials:true
          }
        );

        if (!res.data.success) {
          setToastMessage(
            LEAVE_MESSAGES[res.data.code] || LEAVE_MESSAGES.SERVER_ERROR
          );
          setToastType("danger");
          setShowToast(true);
          return;
        }

        setLeaves(res.data.leaves || []);
        setStudent(res.data.studentDetail);

        if (!toastShown.current) {
          setToastMessage(LEAVE_MESSAGES.LEAVES_FETCHED);
          setToastType("success");
          setShowToast(true);
          toastShown.current = true;
        }
      } catch (err) {
        const status = err.response?.status;
        const code = err.response?.data?.code;

        setToastMessage(
          LEAVE_MESSAGES[code] || LEAVE_MESSAGES.SERVER_ERROR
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

    fetchLeaves();
  }, [id, navigate]);

  /* ---------------- DELETE LEAVE ---------------- */
  const handleDelete = async (leaveId) => {
  if (!window.confirm("Are you sure you want to delete this leave?")) return;

  try {
    const res = await axios.delete(
      `http://localhost:5000/admin/deleteLeave/${leaveId}`,
      { withCredentials: true }
    );

    if (!res.data.success) {
      setToastMessage(
        LEAVE_MESSAGES[res.data.code] || LEAVE_MESSAGES.SERVER_ERROR
      );
      setToastType("danger");
      setShowToast(true);
      return;
    }

    // ✅ Update UI
    setLeaves((prev) => prev.filter((leave) => leave.id !== leaveId));

    // ✅ Success toast
    setToastMessage(LEAVE_MESSAGES.LEAVE_DELETED);
    setToastType("success");
    setShowToast(true);

  } catch (err) {
    const status = err.response?.status;
    const code = err.response?.data?.code;

    setToastMessage(
      LEAVE_MESSAGES[code] || LEAVE_MESSAGES.SERVER_ERROR
    );
    setToastType("danger");
    setShowToast(true);

    if (status === 401) {
      setTimeout(() => navigate("/adminLogin"), 1200);
    }
  }
};


  /* ---------------- DATE FORMAT ---------------- */
  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return isNaN(date)
      ? "-"
      : date.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric"
        });
  };

  return (
    <Layout>
      <div className="container mt-4">
        {loading ? (
          <p className="text-center text-primary fw-bold">Loading...</p>
        ) : (
          <>
            <h2 className="text-center mb-4 text-primary fw-bold">
              Student Leave Details
            </h2>

            {/* -------- STUDENT CARD -------- */}
            {student && (
              <div className="card mb-4 shadow-sm text-center">
                <div className="card-body">
                  {student.profileImage && (
                    <img
                      src={`http://localhost:5000/${student.profileImage}`}
                      alt={student.name}
                      className="img-fluid rounded-circle mb-3"
                      style={{ width: "100px", height: "100px" }}
                    />
                  )}
                  <h5 className="fw-bold">{student.name}</h5>
                  <p className="text-muted mb-1">
                    {student.dept} - {student.year} Year, {student.sec}
                  </p>
                  <p className="mb-0">
                    <strong>Email:</strong> {student.email || "-"}
                  </p>
                </div>
              </div>
            )}

            {/* -------- LEAVES TABLE -------- */}
            <div className="table-responsive shadow-sm">
              <table className="table table-striped table-hover text-center">
                <thead className="table-primary">
                  <tr>
                    <th>#</th>
                    <th>Type</th>
                    <th>Reason</th>
                    <th>From</th>
                    <th>To</th>
                    <th>Days</th>
                    <th>Status</th>
                    <th>Applied On</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {leaves.length > 0 ? (
                    leaves.map((leave, index) => (
                      <tr key={leave.id}>
                        <td>{index + 1}</td>
                        <td>{leave.leavetype || "-"}</td>
                        <td>{leave.description || "-"}</td>
                        <td>{formatDate(leave.start_date)}</td>
                        <td>{formatDate(leave.end_date)}</td>
                        <td>{leave.days || "-"}</td>
                        <td
                          className={
                            leave.status === "Approved"
                              ? "text-success fw-bold"
                              : leave.status === "Rejected"
                              ? "text-danger fw-bold"
                              : "text-warning fw-bold"
                          }
                        >
                          {leave.status}
                        </td>
                        <td>{formatDate(leave.appliedDate)}</td>
                        <td>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(leave.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="9" className="text-muted">
                        No leave records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* 🔔 Toast (STANDARD – SAME AS PROFILE) */}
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

export default Leaves;
