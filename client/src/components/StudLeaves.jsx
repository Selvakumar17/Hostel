import React, { useState, useEffect } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import Layout from "./Layout";


const LEAVE_MESSAGES = {
  SUCCESS: "Student leave details fetched successfully",
  UNAUTHORIZED: "Unauthorized access. Please log in again.",
  FORBIDDEN: "You are not allowed to view this student's leave details",
  NOT_FOUND: "Student or leave details not found",
  SERVER_ERROR: "Failed to fetch data. Please try again"
};

function StudLeaves() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [leaves, setLeaves] = useState([]);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

 
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success"); 
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    const fetchLeaves = async () => {
      try {
        const response = await axios.get(
          `http://localhost:5000/student/studLeaves/${id}`,
          { withCredentials: true }
        );

        const data = response.data;
        if (data.success) {
          setLeaves(data.leaves || []);
          setStudent(data.studentDetail || {});
          setToastMessage(LEAVE_MESSAGES.SUCCESS);
          setToastType("success");
        } else {
          setToastMessage(LEAVE_MESSAGES[data.code] || LEAVE_MESSAGES.SERVER_ERROR);
          setToastType("danger");

          if (data.code === "UNAUTHORIZED") navigate("/StudLogin");
        }
      } catch (err) {
        console.error("Error fetching leaves:", err);
        const code = err.response?.data?.code;
        setToastMessage(LEAVE_MESSAGES[code] || LEAVE_MESSAGES.SERVER_ERROR);
        setToastType("danger");

        if (err.response?.status === 401) navigate("/StudLogin");
      } finally {
        setLoading(false);
        setShowToast(true);
      }
    };

    fetchLeaves();
  }, [id, navigate]);

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return isNaN(date)
      ? "-"
      : date.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });
  };

  if (loading)
    return <div className="text-center mt-5 fw-bold text-primary">Loading...</div>;

  return (
    <Layout>
      <div className="container mt-4">
        <h2 className="text-center mb-4 text-primary fw-bold">
          Student Leave Details
        </h2>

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
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="text-muted">
                    No leave records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        
        <div className="position-fixed top-0 end-0 p-3" style={{ zIndex: 9999 }}>
          <div
            className={`toast align-items-center text-white bg-${toastType} border-0 ${
              showToast ? "show" : "hide"
            }`}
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
      </div>
    </Layout>
  );
}

export default StudLeaves;
