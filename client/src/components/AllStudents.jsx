import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import Layout from "./Layout";

axios.defaults.withCredentials = true;

const ALL_STUDENT_MESSAGES = {
  FETCH_SUCCESS: "Students loaded successfully",
  UNAUTHORIZED: "Session expired. Please login again",
  ADMIN_NOT_FOUND: "You are not authorized",
  STUDENT_DELETED: "Student deleted successfully",
  SERVER_ERROR: "Something went wrong. Please try again"
};

function AllStudents() {
  const [students, setStudents] = useState([]);
  const navigate = useNavigate();

  // 🔔 Toast state (same as AddStudent)
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [showToast, setShowToast] = useState(false);

  const toastShown = useRef(false); // prevent repeat success toast

  // 🔹 Fetch all students
  const fetchStudents = async () => {
    try {
      const res = await axios.get(
        "http://localhost:5000/admin/allstudents"
      );

      if (!res.data.success) {
        setToastMessage(
          ALL_STUDENT_MESSAGES[res.data.code] ||
          ALL_STUDENT_MESSAGES.SERVER_ERROR
        );
        setToastType("danger");
        setShowToast(true);
        return;
      }

      setStudents(res.data.students || []);

      if (!toastShown.current) {
        setToastMessage(ALL_STUDENT_MESSAGES.FETCH_SUCCESS);
        setToastType("success");
        setShowToast(true);
        toastShown.current = true;
      }

    } catch (err) {
      const status = err.response?.status;
      const code = err.response?.data?.code;

      setToastMessage(
        ALL_STUDENT_MESSAGES[code] ||
        ALL_STUDENT_MESSAGES.SERVER_ERROR
      );
      setToastType("danger");
      setShowToast(true);

      if (status === 401) {
        setTimeout(() => navigate("/adminLogin"), 1200);
      }
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  // 🔹 Delete student
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this student?")) return;

    try {
      const res = await axios.delete(
        `http://localhost:5000/admin/deleteStudent/${id}`
      );

      if (!res.data.success) {
        setToastMessage(ALL_STUDENT_MESSAGES.SERVER_ERROR);
        setToastType("danger");
        setShowToast(true);
        return;
      }

      setStudents((prev) => prev.filter((s) => s.id !== id));

      setToastMessage(ALL_STUDENT_MESSAGES.STUDENT_DELETED);
      setToastType("success");
      setShowToast(true);

    } catch (err) {
      setToastMessage(ALL_STUDENT_MESSAGES.SERVER_ERROR);
      setToastType("danger");
      setShowToast(true);
    }
  };

  return (
    <Layout>
      <div className="container my-5">
        <h1 className="text-center mb-4">All Students</h1>

        <Link className="btn btn-primary mb-3" to="/downloadExcel">
          Generate Excel
        </Link>

        {students.length === 0 ? (
          <p className="text-center">No students found.</p>
        ) : (
          <div className="table-responsive">
            <table className="table table-bordered table-hover text-center align-middle">
              <thead className="table-dark">
                <tr>
                  <th>Image</th>
                  <th>Name</th>
                  <th>Department</th>
                  <th>Room No</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student.id}>
                    <td>
                      <img
                        src={`http://localhost:5000/${student.profileImage}`}
                        alt={student.name}
                        className="img-fluid rounded"
                        style={{ maxWidth: "100px", height: "100px" }}
                      />
                    </td>
                    <td>{student.name}</td>
                    <td>{student.dept}</td>
                    <td>{student.roomno}</td>
                    <td>
                      <div className="d-flex gap-2 justify-content-center">
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => navigate(`/Profile/${student.id}`)}
                        >
                          View
                        </button>
                        <button
                          className="btn btn-warning btn-sm"
                          onClick={() => navigate(`/EditProfile/${student.id}`)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(student.id)}
                        >
                          Delete
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => navigate(`/Leaves/${student.id}`)}
                        >
                          Leave
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 🔔 Toast (SAME as AddStudent) */}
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

export default AllStudents;
